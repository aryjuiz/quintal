"use server";

import { redirect } from "next/navigation";
import { ValidationError } from "infra/errors";
import { requireConsentedViewerWithoutUsername } from "models/session";
import { setUsername } from "models/username";

/** O que a pessoa digitou volta junto, para o campo não se apagar. */
export type UsernameState = {
  ok: boolean;
  message?: string;
  username?: string;
};

/** Escolhe o @ na primeira entrada. Precisa de sessão e consentimentos. */
export async function chooseUsernameAction(
  _previous: UsernameState,
  formData: FormData,
): Promise<UsernameState> {
  const viewer = await requireConsentedViewerWithoutUsername();
  const raw = formData.get("username");
  const username = typeof raw === "string" ? raw : "";
  try {
    await setUsername(viewer, username);
  } catch (error) {
    if (error instanceof ValidationError) {
      return { ok: false, message: error.message, username };
    }
    throw error;
  }
  redirect("/diario");
}
