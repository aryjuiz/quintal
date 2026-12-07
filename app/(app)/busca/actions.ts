"use server";

import { ValidationError } from "infra/errors";
import type { Precision } from "lib/dates";
import type { MomentKind } from "models/moment-data";
import { searchMoments } from "models/search";
import { requireConsentedViewer } from "models/session";

export type SearchResult = {
  id: string;
  kind: MomentKind;
  body: string;
  occurredAt: string;
  occurredPrecision: Precision;
  occurredTz: string;
};

export type SearchState =
  { ok: true; results: SearchResult[] } | { ok: false; message: string };

/**
 * A busca é um POST: o termo vem do formulário e nunca entra na URL, em
 * redirecionamento ou em log.
 */
export async function searchAction(
  _previous: SearchState | null,
  formData: FormData,
): Promise<SearchState> {
  const viewer = await requireConsentedViewer();
  const q = formData.get("q");
  try {
    const moments = await searchMoments(viewer, typeof q === "string" ? q : "");
    return {
      ok: true,
      results: moments.map((moment) => ({
        id: moment.id,
        kind: moment.kind,
        body: moment.body,
        occurredAt: moment.occurredAt.toISOString(),
        occurredPrecision: moment.occurredPrecision,
        occurredTz: moment.occurredTz,
      })),
    };
  } catch (error) {
    if (!(error instanceof ValidationError)) throw error;
    return { ok: false, message: error.message };
  }
}
