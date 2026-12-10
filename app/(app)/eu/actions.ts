"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { ValidationError } from "infra/errors";
import { parseTheme, THEME_COOKIE } from "lib/theme";
import { updateDiaryStyle } from "models/diary-style";
import { updateProfile, type ProfileInput } from "models/profile";
import { requireConsentedViewer } from "models/session";

/** O que a pessoa enviou volta junto, para o formulário não se apagar. */
export type ProfileState =
  | { ok: true; saved?: boolean }
  | { ok: false; message: string; values: Required<ProfileInput> };

const text = (formData: FormData, name: string) => {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
};

export async function updateProfileAction(
  _previous: ProfileState,
  formData: FormData,
): Promise<ProfileState> {
  const viewer = await requireConsentedViewer();
  const values = {
    name: text(formData, "name"),
    diaryTitle: text(formData, "diary_title"),
    bio: text(formData, "bio"),
  };
  try {
    await updateProfile(viewer, values);
  } catch (error) {
    if (!(error instanceof ValidationError)) throw error;
    return { ok: false, message: error.message, values };
  }
  revalidatePath("/", "layout");
  return { ok: true, saved: true };
}

export type DiaryStyleState =
  { ok: true; saved?: boolean } | { ok: false; message: string };

/** Cor, capa e letra do diário; o que não está nas listas volta como erro. */
export async function updateDiaryStyleAction(
  _previous: DiaryStyleState,
  formData: FormData,
): Promise<DiaryStyleState> {
  const viewer = await requireConsentedViewer();
  try {
    await updateDiaryStyle(viewer, {
      cor: text(formData, "cor"),
      capa: text(formData, "capa"),
      letra: text(formData, "letra"),
    });
  } catch (error) {
    if (!(error instanceof ValidationError)) throw error;
    return { ok: false, message: error.message };
  }
  revalidatePath("/", "layout");
  return { ok: true, saved: true };
}

/** Claro, escuro ou o do aparelho, num cookie que só o servidor lê. */
export async function setThemeAction(formData: FormData): Promise<void> {
  await requireConsentedViewer();
  const theme = parseTheme(text(formData, "tema"));
  const store = await cookies();
  if (theme === "system") {
    store.delete(THEME_COOKIE);
  } else {
    store.set(THEME_COOKIE, theme, {
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
      sameSite: "lax",
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
    });
  }
  revalidatePath("/", "layout");
}
