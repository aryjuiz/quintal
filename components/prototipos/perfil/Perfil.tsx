"use client";

import {
  CameraIcon,
  ImageSquareIcon,
  PencilSimpleIcon,
} from "@phosphor-icons/react";
import Link from "next/link";
import { useState, type CSSProperties } from "react";
import { Capa } from "components/comodos/Capa";
import { CapaTipografica } from "components/comodos/CapaTipografica";
import type { ShelfObject } from "components/comodos/tipos";
import { Avatar } from "components/profile/Avatar";
import { ESTILO_PADRAO, estiloDoDiario, type EstiloDiario } from "lib/diario";
import { COMODOS, comodoHref, type Comodo } from "lib/comodo";
import { Personalizar } from "./Personalizar";
import styles from "./perfil.module.css";

export type Agora = {
  comodo: Exclude<Comodo, "foto">;
  /** "Ouvindo", "Lendo", "Vi por último" */
  verbo: string;
  item: ShelfObject;
};

type Pessoa = {
  id: string;
  name: string;
  diaryTitle: string;
  bio: string;
};

/** Uma linha do "Agora": o objeto de pé, o verbo e o nome da obra. */
function LinhaAgora({ agora, mesa }: { agora: Agora; mesa: boolean }) {
  const { item } = agora;
  const quadrado = agora.comodo === "disco";
  return (
    <li
      className={styles.agoraLinha}
      style={{ "--cor": COMODOS[agora.comodo].color } as CSSProperties}
    >
      <Link href={comodoHref(agora.comodo)} className={styles.agoraLink}>
        <span
          className={`${styles.agoraObjeto} ${quadrado ? styles.quadrado : ""}`}
        >
          {item.coverUrl ? (
            <Capa
              src={item.coverUrl}
              alt=""
              width={quadrado ? 240 : 160}
              height={240}
              sizes={mesa ? "120px" : "56px"}
            />
          ) : (
            <CapaTipografica title={item.title} by={null} />
          )}
        </span>
        <span className={styles.agoraTexto}>
          <span className={styles.verbo}>{agora.verbo}</span>
          <span className={styles.obra}>{item.title}</span>
          {item.by ? <span className={styles.autoria}>{item.by}</span> : null}
        </span>
      </Link>
    </li>
  );
}

/**
 * O perfil como a capa do caderno: a capa (padrão do diário ou foto) com a
 * etiqueta do título, o rosto em cima da linha da margem e, à esquerda da
 * margem, onde o diário põe o dia, a palavra "agora".
 */
export function Perfil({
  pessoa,
  agora,
  inicial = ESTILO_PADRAO,
  editar = true,
  forma = "mesa",
}: {
  pessoa: Pessoa;
  agora: Agora[];
  inicial?: EstiloDiario;
  editar?: boolean;
  /** "mesa": os três objetos de pé, lado a lado; "lista": como registros. */
  forma?: "mesa" | "lista";
}) {
  const [estilo, setEstilo] = useState<EstiloDiario>(inicial);
  const [titulo, setTitulo] = useState(pessoa.diaryTitle);

  return (
    <div className={styles.perfil} style={estiloDoDiario(estilo)}>
      <header className={styles.topo}>
        <div className={styles.capa} data-capa={estilo.capa}>
          <p className={styles.etiqueta}>{titulo || "Meu diário"}</p>
          {editar ? (
            <button type="button" className={styles.trocarCapa}>
              <ImageSquareIcon size={18} aria-hidden="true" />
              <span className={styles.rotuloCapa}>Trocar capa</span>
            </button>
          ) : null}
        </div>

        <div className={styles.rostoLugar}>
          <span className={styles.rosto}>
            <Avatar id={pessoa.id} name={pessoa.name} size="lg" />
          </span>
          {editar ? (
            <button
              type="button"
              className={styles.trocarFoto}
              aria-label="Trocar foto"
            >
              <CameraIcon size={18} aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <div className={styles.quem}>
          <h1 className={styles.nome}>{pessoa.name}</h1>
          {editar ? (
            <a href="#editar" className={styles.editar}>
              <PencilSimpleIcon size={16} aria-hidden="true" />
              Editar perfil
            </a>
          ) : null}
          <p className={styles.bio}>{pessoa.bio}</p>
        </div>
      </header>

      {agora.length > 0 ? (
        <section className={styles.agora} aria-labelledby="agora">
          <h2 id="agora" className={styles.agoraMarca}>
            agora
          </h2>
          <ul
            className={forma === "mesa" ? styles.agoraMesa : styles.agoraLista}
          >
            {agora.map((linha) => (
              <LinhaAgora
                key={linha.comodo}
                agora={linha}
                mesa={forma === "mesa"}
              />
            ))}
          </ul>
        </section>
      ) : null}

      {editar ? (
        <Personalizar
          estilo={estilo}
          titulo={titulo}
          onEstilo={setEstilo}
          onTitulo={setTitulo}
        />
      ) : null}
    </div>
  );
}
