"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { NotFoundError, ValidationError } from "infra/errors";
import {
  createMoment,
  deleteMoment,
  restoreMoment,
  updateMoment,
} from "models/moment";
import { momentEditFromForm, momentInputFromForm } from "models/moment-form";
import { requireConsentedViewer } from "models/session";

// Ações finas: sessão com consentimento, model e revalidação. Nada de texto,
// e-mail ou id em log; o redirect fica sempre fora do try.

export type ActionResult = { ok: true } | { ok: false; message: string };

const GONE = "Não encontramos esse momento.";

function idFrom(formData: FormData): string {
  const id = formData.get("id");
  return typeof id === "string" ? id : "";
}

/** Erros que a pessoa pode corrigir viram mensagem; o resto sobe. */
function toResult(error: unknown): ActionResult {
  if (error instanceof ValidationError) {
    return { ok: false, message: error.message };
  }
  if (error instanceof NotFoundError) return { ok: false, message: GONE };
  throw error;
}

export async function createMomentAction(
  _previous: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const viewer = await requireConsentedViewer();
  try {
    await createMoment(viewer, momentInputFromForm(formData));
  } catch (error) {
    return toResult(error);
  }
  revalidatePath("/diario");
  redirect("/diario?salvo=1");
}

export async function updateMomentAction(
  _previous: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const viewer = await requireConsentedViewer();
  try {
    await updateMoment(viewer, idFrom(formData), momentEditFromForm(formData));
  } catch (error) {
    return toResult(error);
  }
  revalidatePath("/diario");
  redirect("/diario?salvo=1");
}

export async function deleteMomentAction(
  _previous: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const viewer = await requireConsentedViewer();
  const id = idFrom(formData);
  try {
    await deleteMoment(viewer, id);
  } catch (error) {
    return toResult(error);
  }
  revalidatePath("/diario");
  redirect(`/diario?desfazer=${encodeURIComponent(id)}`);
}

export async function restoreMomentAction(
  _previous: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const viewer = await requireConsentedViewer();
  try {
    await restoreMoment(viewer, idFrom(formData));
  } catch (error) {
    if (error instanceof NotFoundError) {
      return { ok: false, message: "Não deu para desfazer." };
    }
    return toResult(error);
  }
  revalidatePath("/diario");
  redirect("/diario");
}
