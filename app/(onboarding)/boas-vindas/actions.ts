"use server";

import { redirect } from "next/navigation";
import { REQUIRED_CONSENTS, type ConsentKind } from "models/consent";
import { acceptWelcome } from "models/onboarding";
import { requireViewer } from "models/session";

/** O que a pessoa enviou volta junto, para o formulário não se apagar. */
export type WelcomeState = {
  ok: boolean;
  message?: string;
  name?: string;
  checked?: ConsentKind[];
};

/** Lê o formulário e entrega a decisão a acceptWelcome, no servidor. */
export async function acceptConsentsAction(
  _previous: WelcomeState,
  formData: FormData,
): Promise<WelcomeState> {
  const viewer = await requireViewer();
  const rawName = formData.get("name");
  const name = typeof rawName === "string" ? rawName : "";
  const boxes = {
    age_18: formData.get("age_18") === "on",
    terms: formData.get("terms") === "on",
    sensitive_data: formData.get("sensitive_data") === "on",
  };
  const result = await acceptWelcome(viewer, { name, boxes });
  if (!result.ok) {
    const checked = REQUIRED_CONSENTS.filter((kind) => boxes[kind]);
    return { ok: false, message: result.message, name, checked };
  }
  redirect("/diario");
}
