"use client";

import { useActionState, useState, useSyncExternalStore } from "react";
import {
  createMomentAction,
  updateMomentAction,
  type ActionResult,
} from "app/(app)/diario/actions";
import { AudienceBadge } from "components/badge/AudienceBadge";
import { DEFAULT_TZ, type Precision } from "lib/dates";
import { detectShortcut } from "lib/shortcuts";
import type { MomentKind, SongSnapshot } from "models/moment-data";
import { DateChip, useDateChoice } from "./DateChip";
import { MusicPicker } from "./MusicPicker";
import styles from "./composer.module.css";

export type ComposerMoment = {
  id: string;
  body: string;
  kind: MomentKind;
  local: string;
  precision: Precision;
  tz: string;
  song: SongSnapshot | null;
};

const initialState: ActionResult = { ok: true };
const noSubscribe = () => () => {};
const browserTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

/**
 * Escrever ou editar um momento. Os campos são controlados: depois de um erro,
 * o React limpa o formulário, e o texto da pessoa não pode sumir.
 */
export function Composer({ moment }: { moment?: ComposerMoment }) {
  const [state, formAction, pending] = useActionState(
    moment ? updateMomentAction : createMomentAction,
    initialState,
  );
  const [body, setBody] = useState(moment?.body ?? "");
  const [kind, setKind] = useState<MomentKind>(moment?.kind ?? "thought");
  const [song, setSong] = useState<SongSnapshot | null>(moment?.song ?? null);
  const [musicOpen, setMusicOpen] = useState(false);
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
          if (!pending) event.currentTarget.requestSubmit();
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
        autoFocus={!moment}
        required
      />

      <p className={styles.hint} id="corpo-dica">
        Digite /data para escolher outro dia ou /música para pôr uma música.
        Ctrl ou Cmd + Enter guarda.
      </p>

      <div className={styles.chips}>
        <fieldset className={styles.kinds}>
          <legend className={styles.srOnly}>Tipo</legend>
          {(["thought", "idea"] as const).map((value) => (
            <label key={value} className={styles.kind}>
              <input
                type="radio"
                name="kind"
                value={value}
                checked={kind === value}
                onChange={() => setKind(value)}
              />
              {value === "thought" ? "Pensamento" : "Ideia"}
            </label>
          ))}
        </fieldset>
        <DateChip choice={date} tz={tz} />
        <MusicPicker
          song={song}
          onChange={setSong}
          open={musicOpen}
          onOpenChange={setMusicOpen}
        />
      </div>

      {!state.ok && (
        <p className={styles.error} role="alert">
          {state.message}
        </p>
      )}

      <div className={styles.footer}>
        <AudienceBadge />
        <button className={styles.save} type="submit" disabled={pending}>
          Guardar
        </button>
      </div>
    </form>
  );
}
