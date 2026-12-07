"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  cancelDeletion,
  isDeletionConfirmed,
  requestDeletion,
} from "models/account-deletion";
import { requireViewer } from "models/session";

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
