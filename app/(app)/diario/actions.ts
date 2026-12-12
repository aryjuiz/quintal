"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { widens, type Audience } from "lib/audience";
import { readAudiences } from "models/audience";
import { NotFoundError, ValidationError } from "infra/errors";
import {
  createMoment,
  deleteMoment,
  restoreMoment,
  updateMoment,
} from "models/moment";
import { UUID } from "models/moment-data";
import {
  confirmedFromForm,
  momentEditFromForm,
  momentInputFromForm,
} from "models/moment-form";
import { requireConsentedViewer } from "models/session";

// Ações finas: sessão com consentimento, model e revalidação. Nada de texto,
// e-mail ou id em log; o redirect fica sempre fora do try.

export type ActionResult = { ok: true } | { ok: false; message: string };

const GONE = "Não encontramos esse momento.";

function idFrom(formData: FormData): string {
  const id = formData.get("id");
  return typeof id === "string" ? id : "";
}

const CONFIRM: ActionResult = {
  ok: false,
  message: "Confirme quem vai ler.",
};

/** Abrir para mais gente do que antes só vale depois do "Dividir". */
function needsConfirmation(
  before: Audience,
  after: unknown,
  formData: FormData,
): boolean {
  return (
    typeof after === "string" &&
    widens(before, after as Audience) &&
    !confirmedFromForm(formData)
  );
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
    const input = momentInputFromForm(formData);
    if (needsConfirmation("private", input.audience, formData)) return CONFIRM;
    await createMoment(viewer, input);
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
    const id = idFrom(formData);
    const input = momentEditFromForm(formData);
    // A plateia de antes vem do banco, nunca do formulário. Sem registro
    // dela (não é seu), o updateMoment responde 404 como sempre.
    const saved = UUID.test(id)
      ? (await readAudiences(viewer, [id])).get(id)
      : undefined;
    if (saved && needsConfirmation(saved, input.audience, formData)) {
      return CONFIRM;
    }
    await updateMoment(viewer, id, input);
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
