"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  cancelDeletion,
  isDeletionConfirmed,
  requestDeletion,
} from "models/account-deletion";
import { ValidationError } from "infra/errors";
import { requireViewer } from "models/session";
import { setUsername } from "models/username";

export type DeletionState = { ok: true } | { ok: false; message: string };

/**
 * Basta a sessão (não os consentimentos): excluir os próprios dados é um
 * direito. A palavra é conferida aqui, no servidor; errada, nada muda.
 */
export async function requestDeletionAction(
  _previous: DeletionState,
  formData: FormData,
): Promise<DeletionState> {
  const viewer = await requireViewer();
  if (!isDeletionConfirmed(formData.get("confirmacao"))) {
    return { ok: false, message: "Para confirmar, digite excluir." };
  }
  await requestDeletion(viewer);
  // As sessões acabaram de ser apagadas: a pessoa sai e lê o aviso.
  redirect("/entrar?aviso=exclusao-agendada");
}

/** O botão do aviso. Entrar de novo não cancela; só este botão. */
export async function cancelDeletionAction(): Promise<void> {
  const viewer = await requireViewer();
  await cancelDeletion(viewer);
  revalidatePath("/", "layout");
}

export type UsernameChangeState = {
  ok: boolean;
  message?: string;
  username?: string;
};

/** Troca o @. Basta a sessão: é dado da própria conta, como a exclusão. */
export async function changeUsernameAction(
  _previous: UsernameChangeState,
  formData: FormData,
): Promise<UsernameChangeState> {
  const viewer = await requireViewer();
  const raw = formData.get("username");
  const input = typeof raw === "string" ? raw : "";
  try {
    const username = await setUsername(viewer, input);
    revalidatePath("/conta");
    return { ok: true, message: "Nome de usuário guardado.", username };
  } catch (error) {
    if (error instanceof ValidationError) {
      return { ok: false, message: error.message, username: input };
    }
    throw error;
  }
}
