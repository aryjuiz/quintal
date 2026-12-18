import { PencilSimpleIcon } from "@phosphor-icons/react/ssr";
import type { ReactNode } from "react";
import { estiloDoDiario, type EstiloDiario } from "lib/diario";
import type { AgoraItem } from "models/agora";
import { AgoraMesa } from "./AgoraMesa";
import { Avatar } from "./Avatar";
import capa from "./capa.module.css";
import styles from "./perfil.module.css";

export type PessoaDoPerfil = {
  id: string;
  name: string;
  username: string | null;
  diaryTitle: string | null;
  bio: string | null;
};

/**
 * O perfil como a capa do caderno: a capa com o padrão e a tinta do diário
 * e a etiqueta do título, o rosto em cima da linha da margem, o nome e a bio
 * e, à esquerda da margem, onde o diário põe o dia, a palavra "agora". O que
 * vier em `children` continua na mesma folha, ao longo da mesma margem.
 */
export function Perfil({
  pessoa,
  estilo,
  agora,
  editar,
  children,
}: {
  pessoa: PessoaDoPerfil;
  estilo: EstiloDiario;
  agora: AgoraItem[];
  editar: boolean;
  children?: ReactNode;
}) {
  return (
    <div className={styles.perfil} style={estiloDoDiario(estilo)}>
      <header className={styles.topo}>
        <div className={`${capa.capa} ${styles.capa}`} data-capa={estilo.capa}>
          <p className={styles.etiqueta}>{pessoa.diaryTitle ?? "Meu diário"}</p>
        </div>

        <span className={styles.rosto}>
          <Avatar id={pessoa.id} name={pessoa.name} size="lg" />
        </span>

        <div className={styles.quem}>
          <h1 className={styles.nome}>{pessoa.name}</h1>
          {pessoa.username ? (
            <p className={styles.usuario}>{`@${pessoa.username}`}</p>
          ) : null}
          {editar ? (
            <a href="#editar" className={styles.editar}>
              <PencilSimpleIcon size={16} aria-hidden="true" />
              Editar perfil
            </a>
          ) : null}
          {pessoa.bio ? <p className={styles.bio}>{pessoa.bio}</p> : null}
        </div>
      </header>

      <AgoraMesa agora={agora} />

      {children}
    </div>
  );
}
