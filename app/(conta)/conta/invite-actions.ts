"use server";

import { revalidatePath } from "next/cache";
import { NotFoundError, RateLimitError } from "infra/errors";
import { cancelInvite, canInvite, createInvite } from "models/invite";
import { requireViewer } from "models/session";

export type CreateInviteResult =
  { ok: true; token: string } | { ok: false; message: string };

/**
 * Gera um convite. O token volta uma vez só, para a página montar o link;
 * depois disso nem o Quintal consegue mostrá-lo de novo.
 */
export async function createInviteAction(): Promise<CreateInviteResult> {
  const viewer = await requireViewer();
  if (!canInvite(viewer)) {
    return { ok: false, message: "Os convites ainda não estão abertos." };
  }
  try {
    const { token } = await createInvite(viewer);
    revalidatePath("/conta");
    return { ok: true, token };
  } catch (error) {
    if (error instanceof RateLimitError) {
      return {
        ok: false,
        message: "Muitos convites em pouco tempo. Espere um pouco.",
      };
    }
    throw error;
  }
}

/** Cancela um convite pendente. De outra pessoa ou já usado: nada muda. */
export async function cancelInviteAction(formData: FormData): Promise<void> {
  const viewer = await requireViewer();
  const id = formData.get("id");
  try {
    await cancelInvite(viewer, typeof id === "string" ? id : "");
  } catch (error) {
    if (!(error instanceof NotFoundError)) throw error;
    return;
  }
  revalidatePath("/conta");
}
