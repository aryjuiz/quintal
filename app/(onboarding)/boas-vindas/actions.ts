"use server";

import { redirect } from "next/navigation";
import { ValidationError } from "infra/errors";
import {
  grantConsents,
  REQUIRED_CONSENTS,
  type ConsentKind,
} from "models/consent";
import { updateProfile } from "models/profile";
import { requireViewer } from "models/session";

/** O que a pessoa enviou volta junto, para o formulário não se apagar. */
export type WelcomeState = {
  ok: boolean;
  message?: string;
  name?: string;
  checked?: ConsentKind[];
};

/**
 * Valida tudo no servidor: as três caixas, uma a uma, e o nome. Só então
 * guarda os consentimentos e abre o diário.
 */
export async function acceptConsentsAction(
  _previous: WelcomeState,
  formData: FormData,
): Promise<WelcomeState> {
  const viewer = await requireViewer();
  const rawName = formData.get("name");
  const name = typeof rawName === "string" ? rawName : "";
  const checked = REQUIRED_CONSENTS.filter(
    (kind) => formData.get(kind) === "on",
  );
  if (checked.length !== REQUIRED_CONSENTS.length) {
    return {
      ok: false,
      message: "Para usar o Quintal, marque as três caixas.",
      name,
      checked,
    };
  }
  try {
    await updateProfile(viewer, { name });
  } catch (error) {
    if (error instanceof ValidationError) {
      return { ok: false, message: error.message, name, checked };
    }
    throw error;
  }
  await grantConsents(viewer.id, [...REQUIRED_CONSENTS]);
  redirect("/diario");
}
