import { PlusIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import type { Comodo } from "lib/comodo";
import styles from "./comodos.module.css";

const CONVITE: Record<Comodo, { phrase: string; action: string }> = {
  livro: {
    phrase: "Seus livros aparecem aqui quando você escrever sobre um.",
    action: "Escrever sobre um livro",
  },
  filme: {
    phrase: "Seus filmes aparecem aqui quando você escrever sobre um.",
    action: "Escrever sobre um filme",
  },
  disco: {
    phrase:
      "Seus discos aparecem aqui quando você ligar uma música a um registro.",
    action: "Escrever com uma música",
  },
  foto: {
    phrase: "Suas fotos aparecem aqui quando você guardar uma.",
    action: "Escrever com uma foto",
  },
};

/** A forma vazia do objeto: lombada de pé, fita, disco ou foto. */
const FORMA: Record<Comodo, string> = {
  livro: styles.ghostBook,
  filme: styles.ghostFilm,
  disco: styles.ghostDisc,
  foto: styles.ghostPhoto,
};

/**
 * O Cômodo vazio: uma prateleira com os lugares desenhados de leve, a frase
 * de convite e o botão de escrever. Nada de número nem de meta.
 */
export function Convite({ comodo }: { comodo: Comodo }) {
  const { phrase, action } = CONVITE[comodo];
  return (
    <section className={styles.invite}>
      <div className={styles.ghostShelf} aria-hidden="true">
        {[0, 1, 2, 3].map((n) => (
          <span key={n} className={`${styles.ghost} ${FORMA[comodo]}`} />
        ))}
      </div>
      <p className={styles.invitePhrase}>{phrase}</p>
      <Link className={styles.write} href="/diario/novo">
        <PlusIcon size={18} weight="bold" aria-hidden="true" />
        {action}
      </Link>
    </section>
  );
}
