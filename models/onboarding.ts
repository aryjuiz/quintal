import { ValidationError } from "infra/errors";
import {
  grantConsents,
  REQUIRED_CONSENTS,
  type ConsentKind,
} from "models/consent";
import { updateProfile } from "models/profile";
import type { Viewer } from "models/session";

export type WelcomeInput = {
  name: string;
  boxes: Record<ConsentKind, boolean>;
};

export type WelcomeResult = { ok: true } | { ok: false; message: string };

/**
 * Boas-vindas: as três caixas, uma a uma, depois o nome; só então os
 * consentimentos. Se algo falta, nada é concedido.
 */
export async function acceptWelcome(
  viewer: Viewer,
  input: WelcomeInput,
): Promise<WelcomeResult> {
  if (!REQUIRED_CONSENTS.every((kind) => input.boxes[kind] === true)) {
    return {
      ok: false,
      message: "Para usar o Quintal, marque as três caixas.",
    };
  }
  try {
    await updateProfile(viewer, { name: input.name });
  } catch (error) {
    if (error instanceof ValidationError) {
      return { ok: false, message: error.message };
    }
    throw error;
  }
  await grantConsents(viewer.id, [...REQUIRED_CONSENTS]);
  return { ok: true };
}
