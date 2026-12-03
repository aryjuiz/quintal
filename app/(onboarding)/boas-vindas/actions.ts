"use server";

import { redirect } from "next/navigation";
import { ValidationError } from "infra/errors";
import { grantConsents, REQUIRED_CONSENTS } from "models/consent";
import { updateProfile } from "models/profile";
import { requireViewer } from "models/session";

export type WelcomeState = { ok: boolean; message?: string };

/**
 * Valida tudo no servidor: as três caixas, uma a uma, e o nome. Só então
 * guarda os consentimentos e abre o diário.
 */
export async function acceptConsentsAction(
  _previous: WelcomeState,
  formData: FormData,
): Promise<WelcomeState> {
  const viewer = await requireViewer();
  if (!REQUIRED_CONSENTS.every((kind) => formData.get(kind) === "on")) {
    return {
      ok: false,
      message: "Para usar o Quintal, marque as três caixas.",
    };
  }
  const name = formData.get("name");
  try {
    await updateProfile(viewer, { name: typeof name === "string" ? name : "" });
  } catch (error) {
    if (error instanceof ValidationError) {
      return { ok: false, message: error.message };
    }
    throw error;
  }
  await grantConsents(viewer.id, [...REQUIRED_CONSENTS]);
  redirect("/diario");
}
