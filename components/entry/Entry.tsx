import type { CSSProperties, ReactNode } from "react";
import { SongLine } from "components/moment/SongLine";
import type { Audience } from "lib/audience";
import { COMODOS, comodoHref, type Comodo } from "lib/comodo";
import { formatTime } from "lib/dates";
import { placeLabel } from "lib/place";
import { mediaPath } from "lib/media";
import { shelfName, tasteComodo } from "lib/taste";
import type { Moment, SongSnapshot } from "models/moment-data";
import { EntryActions } from "./EntryActions";
import { AuthorMark, EntryMeta } from "./EntryMeta";
import { PhotoStrip } from "./PhotoStrip";
import { Thread } from "./Thread";
import { Destination, WorkAttachment } from "./WorkAttachment";
import styles from "./entry.module.css";

export type Work = {
  comodo: Exclude<Comodo, "foto">;
  title: string;
  /** Autor ou artista; um livro escrito à mão pode não ter. */
  by?: string;
  year?: number;
  coverUrl: string | null;
  rating?: number;
  shelf?: string;
  href?: string;
};

export type Photo = {
  src: string;
  alt: string;
  /** Tamanho e prévia borrada (`data:`) das fotos de verdade; os protótipos não têm. */
  width?: number;
  height?: number;
  placeholder?: string;
};

export type Reply = {
  name: string;
  avatarUrl: string | null;
  text: string;
  isViewer?: boolean;
};

export type EntryAuthor =
  | { kind: "own" }
  | { kind: "friend"; name: string; avatarUrl: string | null }
  | {
      kind: "group";
      name: string;
      mark: string;
      color: Comodo;
      byline: string;
    };

export type EntryAction = "reply" | "save" | "want";

export type EntryData = {
  id: string;
  author: EntryAuthor;
  time: { iso: string; text: string } | null;
  audience: "private" | "circle" | "group";
  /**
   * A plateia real de um momento próprio: vira o selo no lugar da etiqueta.
   * `null` é plateia desconhecida: sem selo, nunca um "Só eu" por engano.
   */
  ownAudience?: Audience | null;
  idea?: boolean;
  place?: string;
  body: string;
  work?: Work;
  photos?: Photo[];
  photosMore?: number;
  destination?: string;
  /** Música sem capa: vai na linha do SongLine, não vira objeto. */
  song?: SongSnapshot;
  replies?: Reply[];
  actions?: EntryAction[];
  /** A cor da margem quando não há objeto ligado. */
  comodoHint?: Comodo;
};

/** O cômodo que pinta a margem: o objeto, a dica, as fotos, ou nenhum. */
function marginComodo(entry: EntryData): Comodo | null {
  if (entry.work) return entry.work.comodo;
  if (entry.comodoHint) return entry.comodoHint;
  if (entry.photos && entry.photos.length > 0) return "foto";
  return null;
}

/**
 * Um registro do caderno, sem cartão, à direita da margem. O que é seu começa
 * direto no texto; o que vem dos outros chega com rosto e fundo de bilhete.
 * O texto vai como texto (o React escapa); as quebras de linha vêm do CSS.
 */
export function Entry({ entry, menu }: { entry: EntryData; menu?: ReactNode }) {
  const comodo = marginComodo(entry);
  const style = comodo
    ? ({ "--cor": COMODOS[comodo].color } as CSSProperties)
    : undefined;
  const fromOthers = entry.author.kind !== "own";
  const destination =
    entry.destination ??
    (entry.work
      ? COMODOS[entry.work.comodo].destination(entry.work.shelf)
      : undefined);

  return (
    <article
      className={
        fromOthers ? `${styles.entry} ${styles.bilhete}` : styles.entry
      }
      style={style}
    >
      <AuthorMark author={entry.author} />
      <EntryMeta entry={entry} menu={menu} />
      <p className={styles.body}>{entry.body}</p>
      {entry.song && <SongLine song={entry.song} />}
      {entry.work && (
        <WorkAttachment work={entry.work} destination={destination} />
      )}
      {entry.photos && entry.photos.length > 0 && (
        <PhotoStrip photos={entry.photos} more={entry.photosMore} />
      )}
      {!entry.work && destination && <Destination text={destination} />}
      {entry.replies && entry.replies.length > 0 && (
        <Thread replies={entry.replies} />
      )}
      {entry.actions && entry.actions.length > 0 && (
        <EntryActions actions={entry.actions} comodo={entry.work?.comodo} />
      )}
    </article>
  );
}

/**
 * Um momento do diário como registro. Na M1 todo momento é "Só eu". O livro
 * ligado é o objeto do registro (com ou sem capa), e a música vai para a
 * linha da música. Sem livro, a música com capa vira disco ligado; sem capa,
 * fica na linha da música, mas a margem fica anil do mesmo jeito. As fotos
 * vão pela rota estável (a permissão é conferida a cada carregamento); sem
 * descrição, o leitor de tela ouve "Foto".
 */
export function entryFromMoment(
  moment: Moment,
  audience?: Audience | null,
): EntryData {
  const entry: EntryData = {
    id: moment.id,
    author: { kind: "own" },
    time:
      moment.occurredPrecision === "minute"
        ? {
            iso: moment.occurredAt.toISOString(),
            text: formatTime(moment.occurredAt, moment.occurredTz),
          }
        : null,
    audience: "private",
    ownAudience: audience,
    idea: moment.kind === "idea",
    body: moment.body,
  };
  if (moment.place) entry.place = placeLabel(moment.place);
  if (moment.media.length > 0) {
    // Sem otimizador não há srcset: na grade (180 px de altura), a sm basta;
    // uma foto sozinha aparece grande e leva a md.
    const variant = moment.media.length > 1 ? "sm" : "md";
    entry.photos = moment.media.map((photo) => ({
      src: mediaPath(photo.id, variant),
      alt: photo.alt ?? "Foto",
      width: photo.width,
      height: photo.height,
      placeholder: photo.placeholder,
    }));
  }
  const song = moment.song;
  const taste = moment.taste;
  if (taste) {
    const comodo = tasteComodo(taste.item.kind);
    entry.work = {
      comodo,
      title: taste.item.title,
      by: taste.item.creator ?? undefined,
      year: taste.item.year ?? undefined,
      coverUrl: taste.item.coverUrl,
      rating: taste.rating ?? undefined,
      shelf: shelfName(taste.item.kind, taste.status),
      href: comodoHref(comodo),
    };
    if (song) entry.song = song;
  } else if (song?.artworkUrl) {
    entry.work = {
      comodo: "disco",
      title: song.title,
      by: song.artist,
      coverUrl: song.artworkUrl,
      href: comodoHref("disco"),
    };
    entry.destination = COMODOS.disco.destination();
  } else if (song) {
    entry.song = song;
    entry.comodoHint = "disco";
  }
  return entry;
}
