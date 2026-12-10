"use client";

import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { Fragment, useState, type ReactNode } from "react";
import { agrupar } from "../agrupar";
import { Capa } from "../Capa";
import { CapaTipografica } from "../CapaTipografica";
import { Ficha } from "../Ficha";
import { spring } from "../motion";
import { byLine, nomeDoObjeto, type ShelfObject } from "../tipos";
import styles from "./biblioteca.module.css";

/** Um livro de pé: ao passar o mouse ou focar, sai um pouco da prateleira. */
function Livro({
  book,
  priority,
  onOpen,
}: {
  book: ShelfObject;
  priority: boolean;
  onOpen: (book: ShelfObject) => void;
}) {
  return (
    <li className={styles.slot}>
      <motion.button
        type="button"
        layoutId={`livro-${book.id}`}
        className={styles.book}
        aria-label={`${nomeDoObjeto(book)}. Abrir a ficha`}
        onClick={() => onOpen(book)}
        whileHover={{ y: -8, rotateY: -14 }}
        whileFocus={{ y: -8, rotateY: -14 }}
        whileTap={{ scale: 0.97 }}
        transition={spring}
      >
        {book.coverUrl ? (
          <Capa
            className={styles.cover}
            src={book.coverUrl}
            alt={`Capa de ${book.title}`}
            width={240}
            height={360}
            sizes="(max-width: 759px) 28vw, 104px"
            priority={priority}
          />
        ) : (
          <CapaTipografica title={book.title} by={byLine(book) || null} />
        )}
      </motion.button>
    </li>
  );
}

/**
 * A Biblioteca: livros de pé em prateleiras (Lidos, Lendo, Quero ler, quando
 * houver), com a lombada à esquerda. Tocar abre a ficha, e a capa vai junto.
 */
export function Biblioteca({
  books,
  entre,
}: {
  books: ShelfObject[];
  /** O que fica de pé depois do livro n da prateleira (abajur, planta). */
  entre?: (n: number, prateleira: number, total: number) => ReactNode;
}) {
  const [open, setOpen] = useState<ShelfObject | null>(null);

  return (
    <MotionConfig reducedMotion="user">
      {agrupar(books).map(([shelf, list], index) => {
        const heading = `prateleira-${index}`;
        return (
          <section
            key={shelf ?? "livros"}
            className={styles.shelfBlock}
            aria-labelledby={shelf ? heading : undefined}
            aria-label={shelf ? undefined : "Seus livros"}
          >
            {shelf ? (
              <h2 id={heading} className={styles.shelfName}>
                {shelf}
              </h2>
            ) : null}
            <ol className={styles.shelf} data-shelf="prateleira">
              {list.map((book, n) => {
                const objeto = entre?.(n, index, list.length);
                return (
                  <Fragment key={book.id}>
                    <Livro
                      book={book}
                      priority={index === 0 && n < 5}
                      onOpen={setOpen}
                    />
                    {objeto ? (
                      <li className={styles.objeto} aria-hidden="true">
                        {objeto}
                      </li>
                    ) : null}
                  </Fragment>
                );
              })}
            </ol>
          </section>
        );
      })}

      <AnimatePresence>
        {open ? (
          <Ficha
            key={open.id}
            item={open}
            onClose={() => setOpen(null)}
            art={
              <motion.span
                layoutId={`livro-${open.id}`}
                className={styles.fichaCover}
                transition={spring}
              >
                {open.coverUrl ? (
                  <Capa
                    src={open.coverUrl}
                    alt={`Capa de ${open.title}`}
                    width={240}
                    height={360}
                    sizes="104px"
                  />
                ) : (
                  <CapaTipografica
                    title={open.title}
                    by={byLine(open) || null}
                  />
                )}
              </motion.span>
            }
          />
        ) : null}
      </AnimatePresence>
    </MotionConfig>
  );
}
