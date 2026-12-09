import { tzOffset } from "@date-fns/tz";
import { strToU8, zipSync } from "fflate";
import database from "infra/database";
import { DEFAULT_TZ, dayKey, formatTime, type Precision } from "lib/dates";
import { statusLabel } from "lib/taste";
import {
  authoredMomentSql,
  visibleMomentSql,
} from "models/authorization/moments";
import {
  COLUMNS,
  toMoment,
  type Moment,
  type MomentRow,
} from "models/moment-data";
import type { Viewer } from "models/session";

// Exportação dos dados da pessoa: um ZIP com Markdown (um arquivo por momento)
// e um JSON com tudo. Só o que a própria pessoa escreveu e não apagou.

const FORMAT = "quintal-export/1";

const KIND_LABEL: Record<Moment["kind"], string> = {
  thought: "pensamento",
  idea: "ideia",
};

const PRECISION_LABEL: Record<Precision, string> = {
  minute: "minuto",
  day: "dia",
  month: "mês",
  year: "ano",
};

const pad = (n: number, size = 2) => String(n).padStart(size, "0");

/** ISO 8601 com o deslocamento do fuso do momento (ex.: 2026-12-03T07:12:00-03:00). */
function isoWithOffset(date: Date, tz: string): string {
  const minutes = tzOffset(tz, date);
  const sign = minutes < 0 ? "-" : "+";
  const abs = Math.abs(minutes);
  const local = `${dayKey(date, tz)}T${formatTime(date, tz)}:00`;
  return `${local}${sign}${pad(Math.floor(abs / 60))}:${pad(abs % 60)}`;
}

const songLabel = (moment: Moment): string | null =>
  moment.song ? `${moment.song.title} — ${moment.song.artist}` : null;

/** "Título — autor" do livro (ou do filme, com `film`), ou null. */
const workLabel = (moment: Moment, film: boolean): string | null => {
  const item = moment.taste?.item;
  if (!item || (item.kind !== "book") !== film) return null;
  return item.creator ? `${item.title} — ${item.creator}` : item.title;
};

const tasteStatus = (moment: Moment): string | null =>
  moment.taste
    ? statusLabel(moment.taste.item.kind, moment.taste.status)
    : null;

/** Front matter com valores em JSON, uma linha em branco e o texto, literal. */
export function momentToMarkdown(moment: Moment): string {
  const lines = [
    `id: ${JSON.stringify(moment.id)}`,
    `tipo: ${JSON.stringify(KIND_LABEL[moment.kind])}`,
    `quando: ${JSON.stringify(isoWithOffset(moment.occurredAt, moment.occurredTz))}`,
    `precisao: ${JSON.stringify(PRECISION_LABEL[moment.occurredPrecision])}`,
    `fuso: ${JSON.stringify(moment.occurredTz)}`,
    `musica: ${JSON.stringify(songLabel(moment))}`,
    `livro: ${JSON.stringify(workLabel(moment, false))}`,
    `filme: ${JSON.stringify(workLabel(moment, true))}`,
    `status: ${JSON.stringify(tasteStatus(moment))}`,
    `nota: ${JSON.stringify(moment.taste?.rating ?? null)}`,
  ];
  return `---\n${lines.join("\n")}\n---\n\n${moment.body}\n`;
}

/** Um momento no quintal.json, com o livro ou o filme inteiro (ou null). */
export function momentToJson(moment: Moment) {
  const taste = moment.taste;
  const book = taste?.item.kind === "book" ? taste : null;
  const film = taste && taste.item.kind !== "book" ? taste : null;
  return {
    id: moment.id,
    tipo: KIND_LABEL[moment.kind],
    texto: moment.body,
    quando: isoWithOffset(moment.occurredAt, moment.occurredTz),
    precisao: PRECISION_LABEL[moment.occurredPrecision],
    fuso: moment.occurredTz,
    musica: moment.song,
    livro: book
      ? {
          titulo: book.item.title,
          autor: book.item.creator,
          ano: book.item.year,
          fonte: book.item.provider,
          status: tasteStatus(moment),
          nota: book.rating,
        }
      : null,
    filme: film
      ? {
          tipo: film.item.kind === "series" ? "série" : "filme",
          titulo: film.item.title,
          direcao: film.item.creator,
          ano: film.item.year,
          fonte: film.item.provider,
          status: tasteStatus(moment),
          nota: film.rating,
        }
      : null,
    criado_em: moment.createdAt.toISOString(),
    atualizado_em: moment.updatedAt.toISOString(),
  };
}

/** quintal-AAAA-MM-DD.zip, com a data em São Paulo. */
export function exportFilename(now: Date): string {
  return `quintal-${dayKey(now, DEFAULT_TZ)}.zip`;
}

function momentPath(moment: Moment): string {
  const day = dayKey(moment.occurredAt, moment.occurredTz);
  const [year, month] = day.split("-");
  const time = formatTime(moment.occurredAt, moment.occurredTz).replace(
    ":",
    "",
  );
  return `momentos/${year}/${month}/${day}-${time}-${moment.id.slice(0, 8)}.md`;
}

const README = `Exportação do Quintal
=====================

Este arquivo .zip tem tudo o que você escreveu no Quintal.

quintal.json
  Todos os dados em JSON (formato "${FORMAT}"): sua conta, os consentimentos
  que você deu, suas passkeys (nome e data de criação) e cada momento, do mais
  recente ao mais antigo.

momentos/AAAA/MM/AAAA-MM-DD-HHmm-<início do id>.md
  Um arquivo Markdown por momento. No começo há um bloco entre "---" com
  id, tipo (pensamento ou ideia), quando (data e hora com o deslocamento do
  fuso em que você registrou), precisao (minuto, dia, mês ou ano), fuso e
  musica ("título — artista", ou null), livro ("título — autor", ou null),
  filme (filme ou série, "título — direção", ou null), status (quero ler,
  lendo, li, reli, quero ver, vendo, vi ou revi) e nota (de 0,5 a 5
  estrelas, ou null). Depois do bloco vem o texto, do jeito que você escreveu. Os valores
  do bloco estão em JSON.

Datas e horas ficam no fuso de cada momento. Só entram momentos seus que não
foram excluídos.
`;

/** O ZIP com tudo o que o viewer escreveu e ainda não excluiu. */
export async function buildExport(
  viewer: Viewer,
  now: Date = new Date(),
): Promise<{ filename: string; bytes: Uint8Array }> {
  const [moments, account, consents, passkeys] = await Promise.all([
    database.query<MomentRow>({
      text: `SELECT ${COLUMNS} FROM moments m
             WHERE ${visibleMomentSql("m", "$1")}
               AND ${authoredMomentSql("m", "$1")}
             ORDER BY m.occurred_at DESC, m.id DESC`,
      values: [viewer.id],
    }),
    database.query<{ email: string; name: string; created_at: Date }>({
      text: "SELECT email, name, created_at FROM users WHERE id = $1",
      values: [viewer.id],
    }),
    database.query<{
      kind: string;
      version: string;
      granted_at: Date;
      revoked_at: Date | null;
    }>({
      text: `SELECT kind, version, granted_at, revoked_at FROM consents
             WHERE user_id = $1 ORDER BY granted_at, kind`,
      values: [viewer.id],
    }),
    // Só nome e data: a chave pública e a credencial não servem fora daqui.
    database.query<{ name: string | null; created_at: Date }>({
      text: `SELECT name, created_at FROM passkeys
             WHERE user_id = $1 ORDER BY created_at, id`,
      values: [viewer.id],
    }),
  ]);
  const list = moments.rows.map(toMoment);
  const user = account.rows[0];

  const json = {
    formato: FORMAT,
    exportado_em: now.toISOString(),
    conta: {
      email: user?.email ?? viewer.email,
      nome: user?.name ?? viewer.name,
      criada_em: user?.created_at.toISOString() ?? null,
    },
    consentimentos: consents.rows.map((row) => ({
      tipo: row.kind,
      versao: row.version,
      dado_em: row.granted_at.toISOString(),
      retirado_em: row.revoked_at?.toISOString() ?? null,
    })),
    passkeys: passkeys.rows.map((row) => ({
      nome: row.name,
      criada_em: row.created_at.toISOString(),
    })),
    momentos: list.map(momentToJson),
  };

  const files: Record<string, Uint8Array> = {
    "LEIA-ME.txt": strToU8(README),
    "quintal.json": strToU8(JSON.stringify(json, null, 2)),
  };
  for (const moment of list) {
    files[momentPath(moment)] = strToU8(momentToMarkdown(moment));
  }
  return { filename: exportFilename(now), bytes: zipSync(files) };
}
