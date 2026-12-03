"use client";

import { useActionState } from "react";
import { updateProfileAction, type ProfileState } from "app/(app)/eu/actions";
import form from "components/form.module.css";
import type { Profile } from "models/profile";
import styles from "./profile.module.css";

const initial: ProfileState = { ok: true };

export function ProfileForm({ profile }: { profile: Profile }) {
  const [state, formAction, pending] = useActionState(
    updateProfileAction,
    initial,
  );
  const values = state.ok
    ? {
        name: profile.name,
        diaryTitle: profile.diaryTitle ?? "",
        bio: profile.bio ?? "",
      }
    : state.values;

  return (
    <form className={form.form} action={formAction}>
      <div className={form.field}>
        <label className={form.label} htmlFor="name">
          Nome
        </label>
        <input
          className={form.input}
          id="name"
          name="name"
          type="text"
          autoComplete="nickname"
          maxLength={60}
          defaultValue={values.name}
          required
        />
      </div>
      <div className={form.field}>
        <label className={form.label} htmlFor="diary_title">
          Título do diário
        </label>
        <input
          className={form.input}
          id="diary_title"
          name="diary_title"
          type="text"
          maxLength={60}
          placeholder="Meu diário"
          defaultValue={values.diaryTitle}
        />
      </div>
      <div className={form.field}>
        <label className={form.label} htmlFor="bio">
          Bio
        </label>
        <textarea
          className={`${form.input} ${styles.bio}`}
          id="bio"
          name="bio"
          maxLength={160}
          rows={3}
          defaultValue={values.bio}
        />
      </div>
      {!state.ok && (
        <p className={form.error} role="alert">
          {state.message}
        </p>
      )}
      {state.ok && state.saved && (
        <p className={styles.saved} role="status">
          Perfil guardado.
        </p>
      )}
      <button className={form.button} type="submit" disabled={pending}>
        Guardar
      </button>
    </form>
  );
}
