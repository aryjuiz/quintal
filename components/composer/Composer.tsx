"use client";

import { LightbulbIcon } from "@phosphor-icons/react/ssr";
import { useActionState, useRef, useState, useSyncExternalStore } from "react";
import {
  createMomentAction,
  updateMomentAction,
  type ActionResult,
} from "app/(app)/diario/actions";
import { AudiencePicker } from "components/audience/AudiencePicker";
import { DEFAULT_TZ, type Precision } from "lib/dates";
import type { Place } from "lib/place";
import type { Audience } from "lib/audience";
import { detectShortcut } from "lib/shortcuts";
import type { Person } from "models/circle";
import type {
  MomentKind,
  MomentMedia,
  MomentTaste,
  SongSnapshot,
} from "models/moment-data";
import { DateChip, useDateChoice } from "./DateChip";
import { ComposerTools } from "./ComposerTools";
import { MusicPicker } from "./MusicPicker";
import { PlacePicker } from "./PlacePicker";
import {
  PhotoPicker,
  photosFromMedia,
  type PhotoPickerHandle,
} from "./PhotoPicker";
import {
  choiceFromTaste,
  tasteFieldValue,
  type TasteChoice,
} from "./taste-choice";
import { TastePicker } from "./TastePicker";
import styles from "./composer.module.css";

export type ComposerMoment = {
  id: string;
  body: string;
  kind: MomentKind;
  local: string;
  precision: Precision;
  tz: string;
  song: SongSnapshot | null;
  taste: MomentTaste | null;
  place: Place | null;
  media: MomentMedia[];
};

const initialState: ActionResult = { ok: true };
const noSubscribe = () => () => {};
const browserTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

/**
 * Escrever ou editar um momento. Os campos são controlados: depois de um erro,
 * o React limpa o formulário, e o texto da pessoa não pode sumir.
 */
export function Composer({
  moment,
  audience = "private",
  members = [],
  autoFocus = false,
}: {
  moment?: ComposerMoment;
  /** A plateia já gravada do momento (novo: "Só eu"). */
  audience?: Audience;
  /** Quem está no círculo, para dizer quem vai ler. */
  members?: Person[];
  /** Foco no campo ao abrir; a página de escrever pede, a lista não. */
  autoFocus?: boolean;
}) {
  const [state, formAction, pending] = useActionState(
    moment ? updateMomentAction : createMomentAction,
    initialState,
  );
  const [body, setBody] = useState(moment?.body ?? "");
  const [kind, setKind] = useState<MomentKind>(moment?.kind ?? "thought");
  const [song, setSong] = useState<SongSnapshot | null>(moment?.song ?? null);
  const [musicOpen, setMusicOpen] = useState(false);
  const [taste, setTaste] = useState<TasteChoice | null>(
    choiceFromTaste(moment?.taste ?? null),
  );
  const [tasteOpen, setTasteOpen] = useState<"book" | "film" | null>(null);
  const [place, setPlace] = useState<Place | null>(moment?.place ?? null);
  const [placeOpen, setPlaceOpen] = useState(false);
  const discButton = useRef<HTMLButtonElement>(null);
  const bookButton = useRef<HTMLButtonElement>(null);
  const filmButton = useRef<HTMLButtonElement>(null);
  const [photos, setPhotos] = useState(() => photosFromMedia(moment?.media));
  const photoButton = useRef<HTMLButtonElement>(null);
  const photoPicker = useRef<PhotoPickerHandle>(null);
  // Guardar espera as fotos que ainda sobem.
  const busy = pending || photos.some((photo) => photo.status === "uploading");
  // Novo momento: o fuso do aparelho. Editar: o fuso em que ele foi escrito.
  const deviceTz = useSyncExternalStore(
    noSubscribe,
    browserTimeZone,
    () => DEFAULT_TZ,
  );
  const tz = moment?.tz ?? deviceTz;
  const date = useDateChoice(tz, {
    local: moment?.local,
    precision: moment?.precision,
    editing: moment !== undefined,
  });

  const changeBody = (text: string) => {
    const found = detectShortcut(text);
    if (found?.shortcut === "data") {
      setBody(found.text);
      date.openPanel();
      return;
    }
    if (found?.shortcut === "musica") {
      setBody(found.text);
      setMusicOpen(true);
      return;
    }
    setBody(text);
  };

  return (
    <form
      className={styles.form}
      action={formAction}
      onKeyDown={(event) => {
        // Ctrl ou Cmd + Enter guarda, de qualquer campo.
        if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
          event.preventDefault();
          if (!busy) event.currentTarget.requestSubmit();
        }
      }}
    >
      {moment && <input type="hidden" name="id" value={moment.id} />}
      <label className={styles.srOnly} htmlFor="corpo">
        {moment ? "Editar o texto deste momento" : "O que ficou de hoje?"}
      </label>
      <textarea
        id="corpo"
        className={styles.body}
        name="body"
        placeholder={moment ? undefined : "O que ficou de hoje?"}
        aria-describedby="corpo-dica"
        value={body}
        onChange={(event) => changeBody(event.target.value)}
        rows={6}
        autoFocus={autoFocus}
        required
      />

      <p className={styles.hint} id="corpo-dica">
        Digite /data para escolher outro dia ou /música para pôr uma música.
        Ctrl ou Cmd + Enter guarda.
      </p>

      <PhotoPicker
        photos={photos}
        onChange={setPhotos}
        trigger={photoButton}
        handle={photoPicker}
      />

      <div className={styles.tools}>
        <ComposerTools
          available={["livro", "filme", "disco", "foto"]}
          refs={{
            livro: bookButton,
            filme: filmButton,
            disco: discButton,
            foto: photoButton,
          }}
          expanded={
            musicOpen
              ? "disco"
              : tasteOpen === "book"
                ? "livro"
                : tasteOpen === "film"
                  ? "filme"
                  : null
          }
          onChoose={(comodo) => {
            if (comodo === "foto") photoPicker.current?.pick();
            if (comodo === "disco") setMusicOpen(!musicOpen);
            const group = comodo === "livro" ? "book" : "film";
            if (comodo === "livro" || comodo === "filme") {
              setTasteOpen(tasteOpen === group ? null : group);
            }
          }}
        />
        <PlacePicker
          place={place}
          onChange={setPlace}
          open={placeOpen}
          onOpenChange={setPlaceOpen}
        />
        <label className={styles.idea}>
          <input
            type="checkbox"
            checked={kind === "idea"}
            onChange={(event) =>
              setKind(event.target.checked ? "idea" : "thought")
            }
          />
          <LightbulbIcon size={22} aria-hidden="true" />
          <span className={styles.srOnly}>Ideia</span>
        </label>
        <input type="hidden" name="kind" value={kind} />
        <DateChip choice={date} tz={tz} />
        <MusicPicker
          song={song}
          onChange={setSong}
          open={musicOpen}
          onOpenChange={setMusicOpen}
          trigger={discButton}
        />
        {(["book", "film"] as const).map((group) => (
          <TastePicker
            key={group}
            group={group}
            choice={taste}
            onChange={setTaste}
            open={tasteOpen === group}
            onOpenChange={(open) =>
              setTasteOpen((current) =>
                open ? group : current === group ? null : current,
              )
            }
            trigger={group === "book" ? bookButton : filmButton}
          />
        ))}
        {/* Um momento tem uma obra só: livro, filme ou série. */}
        <input type="hidden" name="taste" value={tasteFieldValue(taste)} />
        <AudiencePicker saved={audience} members={members} />
        <button className={styles.save} type="submit" disabled={busy}>
          Guardar
        </button>
      </div>

      {!state.ok && (
        <p className={styles.error} role="alert">
          {state.message}
        </p>
      )}
    </form>
  );
}
