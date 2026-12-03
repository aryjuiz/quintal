"use client";

import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  rectSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  ArrowsOutCardinal,
  Books,
  CalendarBlank,
  CaretLeft,
  Leaf,
  ListBullets,
  Lock,
  MapPin,
  MusicNotes,
  Plus,
  SquaresFour,
  X,
} from "@phosphor-icons/react";
import {
  AnimatePresence,
  motion,
  MotionConfig,
  type PanInfo,
} from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  books as initialBooks,
  coverUrl,
  type ShelfBook,
  type ShelfStatus,
} from "./data";
import styles from "./biblioteca.module.css";

type ViewMode = "covers" | "spines" | "list";

const STATUS_LABEL: Record<ShelfStatus, string> = {
  li: "Li",
  lendo: "Lendo",
  quero: "Quero ler",
};
const spring = {
  type: "spring",
  stiffness: 420,
  damping: 34,
  mass: 0.9,
} as const;

function Stars({ rating }: { rating: number }) {
  const full = Math.floor(rating);
  return (
    <span
      className={styles.stars}
      role="img"
      aria-label={`Nota: ${String(rating).replace(".", ",")} de 5`}
    >
      {"★".repeat(full)}
      {rating % 1 ? "½" : ""}
    </span>
  );
}

function Cover({ book, size = "L" }: { book: ShelfBook; size?: "M" | "L" }) {
  // eslint-disable-next-line @next/next/no-img-element -- protótipo: capas direto do Open Library
  return (
    <img
      className={styles.coverImg}
      src={coverUrl(book.coverId, size)}
      alt=""
      width={180}
      height={270}
      draggable={false}
    />
  );
}

function BookFace({ book, view }: { book: ShelfBook; view: ViewMode }) {
  if (view === "spines") {
    return (
      <span
        className={styles.spine}
        style={{ background: book.spine, color: book.spineInk }}
      >
        <span className={styles.spineTitle}>{book.title}</span>
        <span className={styles.spineAuthor}>
          {book.author.split(" ").at(-1)}
        </span>
      </span>
    );
  }
  if (view === "list") {
    return (
      <>
        <span className={styles.listCover}>
          <Cover book={book} size="M" />
        </span>
        <span className={styles.listText}>
          <span className={styles.listTitle}>{book.title}</span>
          <span className={styles.listMeta}>
            {book.author} · {book.readOn}
          </span>
        </span>
        {book.rating ? (
          <Stars rating={book.rating} />
        ) : (
          <span className={styles.listStatus}>{STATUS_LABEL[book.status]}</span>
        )}
      </>
    );
  }
  return (
    <span className={styles.coverFrame}>
      <Cover book={book} />
    </span>
  );
}

function ShelfButton({
  book,
  view,
  onOpen,
}: {
  book: ShelfBook;
  view: ViewMode;
  onOpen: (book: ShelfBook, el: HTMLElement) => void;
}) {
  return (
    <motion.button
      type="button"
      layoutId={view === "covers" ? `cover-${book.id}` : undefined}
      className={`${styles.book} ${styles[view]}`}
      aria-label={`${book.title}, de ${book.author}. Abrir a ficha`}
      onClick={(event) => onOpen(book, event.currentTarget)}
      whileHover={{ y: view === "list" ? 0 : -6 }}
      whileTap={{ scale: 0.96, y: view === "list" ? 0 : -10 }}
      transition={spring}
    >
      <BookFace book={book} view={view} />
    </motion.button>
  );
}

function SortableBook({ book, view }: { book: ShelfBook; view: ViewMode }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: book.id });
  return (
    <div
      ref={setNodeRef}
      className={`${styles.book} ${styles[view]} ${styles.sortable} ${isDragging ? styles.dragging : ""}`}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      aria-label={`${book.title}. Arraste ou use as setas do teclado para mudar de lugar`}
      {...attributes}
      {...listeners}
    >
      <BookFace book={book} view={view} />
    </div>
  );
}

function DetailSheet({
  book,
  onClose,
}: {
  book: ShelfBook;
  onClose: () => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 110 || info.velocity.y > 600) onClose();
  };

  return (
    <>
      <motion.div
        className={styles.scrim}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      />
      <motion.section
        className={styles.sheet}
        role="dialog"
        aria-modal="true"
        aria-labelledby="ficha-titulo"
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={spring}
        drag="y"
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.6 }}
        onDragEnd={onDragEnd}
      >
        <span className={styles.handle} aria-hidden="true" />
        <button
          ref={closeRef}
          type="button"
          className={styles.close}
          onClick={onClose}
          aria-label="Fechar a ficha"
        >
          <X size={20} weight="bold" />
        </button>
        <div className={styles.sheetHead}>
          <motion.span
            layoutId={`cover-${book.id}`}
            className={styles.sheetCover}
            transition={spring}
          >
            <Cover book={book} />
          </motion.span>
          <div>
            <p className={styles.sheetStatus}>{STATUS_LABEL[book.status]}</p>
            <h2 id="ficha-titulo" className={styles.sheetTitle}>
              {book.title}
            </h2>
            <p className={styles.sheetAuthor}>{book.author}</p>
            {book.rating ? <Stars rating={book.rating} /> : null}
          </div>
        </div>
        {book.note ? (
          <blockquote className={styles.note}>{book.note}</blockquote>
        ) : null}
        <ul className={styles.facts}>
          <li>
            <CalendarBlank size={18} aria-hidden="true" />
            {book.status === "li" ? `Li em ${book.readOn}` : book.readOn}
          </li>
          {book.song ? (
            <li>
              <MusicNotes size={18} aria-hidden="true" />
              {book.song}
            </li>
          ) : null}
          {book.place ? (
            <li>
              <MapPin size={18} aria-hidden="true" />
              {book.place}
            </li>
          ) : null}
        </ul>
        <div className={styles.sheetFoot}>
          <span
            className={`${styles.badge} ${book.audience === "Só eu" ? styles.private : styles.circle}`}
          >
            {book.audience === "Só eu" ? (
              <Lock size={14} weight="bold" aria-hidden="true" />
            ) : (
              <Leaf size={14} weight="bold" aria-hidden="true" />
            )}
            {book.audience}
          </span>
          <a className={styles.link} href="#">
            Abrir no diário
          </a>
        </div>
      </motion.section>
    </>
  );
}

export default function Biblioteca() {
  const [order, setOrder] = useState(() => initialBooks.map((book) => book.id));
  const [view, setView] = useState<ViewMode>("covers");
  const [status, setStatus] = useState<ShelfStatus>("li");
  const [arranging, setArranging] = useState(false);
  const [open, setOpen] = useState<ShelfBook | null>(null);
  const [theme, setTheme] = useState<"light" | "dark" | null>(null);
  const opener = useRef<HTMLElement | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { delay: 180, tolerance: 6 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const visible = useMemo(
    () =>
      order
        .map((id) => initialBooks.find((book) => book.id === id)!)
        .filter((book) => book.status === status),
    [order, status],
  );

  useEffect(() => {
    if (theme) document.documentElement.dataset.theme = theme;
  }, [theme]);

  const openBook = (book: ShelfBook, el: HTMLElement) => {
    opener.current = el;
    setOpen(book);
  };
  const closeBook = () => {
    setOpen(null);
    requestAnimationFrame(() => opener.current?.focus());
  };

  const onDragStart = () => navigator.vibrate?.(12);
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    setOrder((current) =>
      arrayMove(
        current,
        current.indexOf(String(active.id)),
        current.indexOf(String(over.id)),
      ),
    );
  };

  const viewButtons: { id: ViewMode; label: string; icon: React.ReactNode }[] =
    [
      { id: "covers", label: "Capas", icon: <SquaresFour size={20} /> },
      { id: "spines", label: "Lombadas", icon: <Books size={20} /> },
      { id: "list", label: "Lista", icon: <ListBullets size={20} /> },
    ];

  return (
    <MotionConfig reducedMotion="user">
      <div className={styles.room}>
        <header className={styles.bar}>
          <a
            className={styles.iconBtn}
            href="/prototipos/comodos"
            aria-label="Voltar aos cômodos"
          >
            <CaretLeft size={22} weight="bold" />
          </a>
          <div className={styles.titleBlock}>
            <p className={styles.kicker}>Cômodos da Ana</p>
            <h1 className={styles.title}>Biblioteca</h1>
          </div>
          <button
            type="button"
            className={styles.iconBtn}
            aria-label="Adicionar livros"
          >
            <Plus size={22} weight="bold" />
          </button>
        </header>

        <div className={styles.tools}>
          <div className={styles.chips} role="group" aria-label="Mostrar">
            {(Object.keys(STATUS_LABEL) as ShelfStatus[]).map((key) => (
              <button
                key={key}
                type="button"
                className={styles.chip}
                aria-pressed={status === key}
                onClick={() => setStatus(key)}
              >
                {STATUS_LABEL[key]}
              </button>
            ))}
          </div>
          <div className={styles.segment} role="group" aria-label="Modo de ver">
            {viewButtons.map((button) => (
              <button
                key={button.id}
                type="button"
                aria-pressed={view === button.id}
                aria-label={button.label}
                title={button.label}
                onClick={() => setView(button.id)}
              >
                {view === button.id ? (
                  <motion.span
                    layoutId="segment-pill"
                    className={styles.segmentPill}
                    transition={spring}
                  />
                ) : null}
                <span className={styles.segmentIcon}>{button.icon}</span>
              </button>
            ))}
            <button
              type="button"
              aria-pressed={arranging}
              aria-label="Organizar"
              title="Organizar"
              onClick={() => setArranging((value) => !value)}
            >
              {arranging ? (
                <motion.span
                  layoutId="arrange-pill"
                  className={styles.segmentPill}
                  transition={spring}
                />
              ) : null}
              <span className={styles.segmentIcon}>
                <ArrowsOutCardinal size={20} />
              </span>
            </button>
          </div>
        </div>

        <AnimatePresence initial={false}>
          {arranging ? (
            <motion.p
              className={styles.hint}
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
            >
              Segure um livro e arraste para outro lugar. No teclado: espaço
              para pegar, setas para mover.
            </motion.p>
          ) : null}
        </AnimatePresence>

        <main
          className={`${styles.shelf} ${styles[`shelf_${view}`]} ${arranging ? styles.arranging : ""}`}
        >
          {visible.length === 0 ? (
            <p className={styles.empty}>
              Nada aqui ainda. Toque em + para trazer os livros que você já leu.
            </p>
          ) : arranging ? (
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragStart={onDragStart}
              onDragEnd={onDragEnd}
            >
              <SortableContext
                items={visible.map((book) => book.id)}
                strategy={rectSortingStrategy}
              >
                {visible.map((book) => (
                  <SortableBook key={book.id} book={book} view={view} />
                ))}
              </SortableContext>
            </DndContext>
          ) : (
            visible.map((book) => (
              <ShelfButton
                key={book.id}
                book={book}
                view={view}
                onOpen={openBook}
              />
            ))
          )}
        </main>

        <footer className={styles.foot}>
          <span>Capas: Open Library.</span>
          <span className={styles.modes} role="group" aria-label="Modo">
            <button
              type="button"
              aria-pressed={theme === "light"}
              onClick={() => setTheme("light")}
            >
              Café
            </button>
            <button
              type="button"
              aria-pressed={theme === "dark"}
              onClick={() => setTheme("dark")}
            >
              Vinho
            </button>
          </span>
        </footer>

        <AnimatePresence>
          {open ? (
            <DetailSheet key={open.id} book={open} onClose={closeBook} />
          ) : null}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
