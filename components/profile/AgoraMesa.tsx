import Link from "next/link";
import type { CSSProperties } from "react";
import { Capa } from "components/comodos/Capa";
import { CapaTipografica } from "components/comodos/CapaTipografica";
import { COMODOS, comodoHref } from "lib/comodo";
import type { AgoraItem } from "models/agora";
import styles from "./agora.module.css";

/** Um objeto de pé na mesa: a capa na proporção dele, o verbo e o nome da obra. */
function NaMesa({ agora }: { agora: AgoraItem }) {
  const { item } = agora;
  const quadrado = agora.comodo === "disco";
  return (
    <li
      className={styles.linha}
      style={{ "--cor": COMODOS[agora.comodo].color } as CSSProperties}
    >
      <Link href={comodoHref(agora.comodo)} className={styles.link}>
        <span className={`${styles.objeto} ${quadrado ? styles.quadrado : ""}`}>
          {item.coverUrl ? (
            <Capa
              src={item.coverUrl}
              alt=""
              width={quadrado ? 240 : 160}
              height={240}
              sizes="128px"
            />
          ) : (
            <CapaTipografica title={item.title} by={null} />
          )}
        </span>
        <span className={styles.texto}>
          <span className={styles.verbo}>{agora.verbo}</span>
          <span className={styles.obra}>{item.title}</span>
          {item.by ? <span className={styles.autoria}>{item.by}</span> : null}
        </span>
      </Link>
    </li>
  );
}

/**
 * O "agora" do perfil em forma de mesa: o disco, o livro e o filme de pé,
 * lado a lado. À esquerda da margem, no lugar do dia, a palavra "agora".
 * Sem nada, a seção não existe (nem título, nem buraco).
 */
export function AgoraMesa({ agora }: { agora: AgoraItem[] }) {
  if (agora.length === 0) return null;
  return (
    <section className={styles.agora} aria-labelledby="agora">
      <h2 id="agora" className={styles.marca}>
        agora
      </h2>
      <ul className={styles.mesa}>
        {agora.map((linha) => (
          <NaMesa key={linha.comodo} agora={linha} />
        ))}
      </ul>
    </section>
  );
}
