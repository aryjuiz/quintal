"use server";

import { revalidatePath } from "next/cache";
import { RateLimitError, ValidationError } from "infra/errors";
import { addMember, leaveCircle, removeMember } from "models/circle";
import { consumeRateLimit } from "models/rate-limit";
import { requireConsentedViewer } from "models/session";
import { findPersonByUsername } from "models/username";

// Ações finas: sessão com consentimento, model e revalidação. Cada formulário
// leva só o id da outra pessoa; o resto vem da sessão. Nada de @, nome ou id
// em log.

export type AddState = { ok: true } | { ok: false; message: string };
export type AddResult = AddState & { username: string };

/** Uma só mensagem para @ que não existe, mal escrito ou o seu próprio. */
const NOT_FOUND = "Não achamos ninguém com esse nome.";
/** Um id que não é UUID é o mesmo que ninguém: nada a fazer. */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ADD_LIMIT = { windowSeconds: 3600, max: 30 };

function textFrom(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export async function addByUsernameAction(
  _previous: AddState,
  formData: FormData,
): Promise<AddResult> {
  const viewer = await requireConsentedViewer();
  const typed = textFrom(formData, "username");
  const fail = (message: string): AddResult => ({
    ok: false,
    message,
    username: typed,
  });
  try {
    // Antes de procurar, para tentar @ no escuro também custar.
    await consumeRateLimit(`circle-add:${viewer.id}`, ADD_LIMIT);
    const person = await findPersonByUsername(typed);
    if (!person || person.id === viewer.id) return fail(NOT_FOUND);
    await addMember(viewer, person.id);
  } catch (error) {
    if (error instanceof RateLimitError) {
      return fail(`${error.message} ${error.action}`);
    }
    if (error instanceof ValidationError) {
      return fail(
        error.message === "Não achamos essa pessoa."
          ? NOT_FOUND
          : error.message,
      );
    }
    throw error;
  }
  revalidatePath("/circulo");
  return { ok: true, username: "" };
}

/** Silenciosa: quem não estava no círculo não é erro. */
export async function removeMemberAction(formData: FormData): Promise<void> {
  const viewer = await requireConsentedViewer();
  const id = textFrom(formData, "id");
  if (UUID.test(id)) await removeMember(viewer, id);
  revalidatePath("/circulo");
}

export async function leaveCircleAction(formData: FormData): Promise<void> {
  const viewer = await requireConsentedViewer();
  const id = textFrom(formData, "id");
  if (UUID.test(id)) await leaveCircle(viewer, id);
  revalidatePath("/circulo");
}
