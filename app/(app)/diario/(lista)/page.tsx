import type { Metadata } from "next";
import Link from "next/link";
import { DiaryHeader } from "components/diary/DiaryHeader";
import { EmptyState } from "components/diary/EmptyState";
import { Invitation } from "components/diary/Invitation";
import { JumpToDay } from "components/diary/JumpToDay";
import { SavedNotice } from "components/diary/SavedNotice";
import { Timeline } from "components/diary/Timeline";
import { UndoNotice } from "components/diary/UndoNotice";
import styles from "components/diary/diary.module.css";
import { ValidationError } from "infra/errors";
import { dayKey, DEFAULT_TZ, longDayLabel, zonedInputToDate } from "lib/dates";
import {
  dayFromParam,
  monthFromParam,
  monthParam,
  type MonthKey,
} from "lib/diary-params";
import { listDiary, listMomentDays, type DiaryPage } from "models/moment";
import { UUID } from "models/moment-data";
import { findProfile } from "models/profile";
import { requireConsentedViewer, type Viewer } from "models/session";

export const metadata: Metadata = { title: "Meu diário · Quintal" };

type Params = Record<string, string | string[] | undefined>;
const one = (value: string | string[] | undefined) =>
  typeof value === "string" ? value : undefined;

/** Uma página do diário; endereço fora de forma volta ao começo. */
async function loadPage(
  viewer: Viewer,
  options: { day?: string; cursor?: string; tz: string },
): Promise<{ page: DiaryPage; fellBack: boolean }> {
  try {
    return { page: await listDiary(viewer, options), fellBack: false };
  } catch (error) {
    if (!(error instanceof ValidationError)) throw error;
    return { page: await listDiary(viewer, {}), fellBack: true };
  }
}

function monthRange({ year, month }: MonthKey, tz: string) {
  const next =
    month === 12 ? { year: year + 1, month: 1 } : { year, month: month + 1 };
  return {
    from: zonedInputToDate(`${monthParam({ year, month })}-01T00:00`, tz),
    to: zonedInputToDate(`${monthParam(next)}-01T00:00`, tz),
    tz,
  };
}

function dayLabel(day: string, todayKey: string): string {
  const [year, month, date] = day.split("-").map(Number);
  return longDayLabel(
    year,
    month,
    date,
    day.slice(0, 4) !== todayKey.slice(0, 4),
  );
}

export default async function DiaryPage({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const viewer = await requireConsentedViewer();
  const params = await searchParams;
  const tz = DEFAULT_TZ; // na M1, o fuso de quem lê é o padrão
  const now = new Date();
  const todayKey = dayKey(now, tz);
  const current = {
    year: Number(todayKey.slice(0, 4)),
    month: Number(todayKey.slice(5, 7)),
  };

  const day = dayFromParam(one(params.dia), todayKey) ?? undefined;
  const cursor = one(params.cursor);
  const month = monthFromParam(one(params.mes), current);
  const undoId = one(params.desfazer);
  const saved = one(params.salvo) === "1";

  const { page, fellBack } = await loadPage(viewer, { day, cursor, tz });
  const shown =
    month ??
    (day && !fellBack
      ? { year: Number(day.slice(0, 4)), month: Number(day.slice(5, 7)) }
      : current);
  const [daysWithMoments, profile] = await Promise.all([
    listMomentDays(viewer, monthRange(shown, tz)),
    findProfile(viewer),
  ]);

  const browsing = !fellBack && (day !== undefined || Boolean(cursor));
  const todayLabel = new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: tz,
  }).format(now);

  return (
    <main className={styles.main}>
      <DiaryHeader
        viewerId={viewer.id}
        name={profile.name}
        jump={
          <JumpToDay
            key={`${one(params.mes)}|${day}|${cursor}`}
            shown={shown}
            current={current}
            daysWithMoments={daysWithMoments}
            todayKey={todayKey}
            open={month !== null}
          />
        }
      />
      <div className={styles.greeting}>
        <h1 className={styles.diaryName}>
          {profile.diaryTitle ?? "Meu diário"}
        </h1>
        <p className={styles.today}>
          <time dateTime={todayKey}>{todayLabel}</time>
        </p>
      </div>

      {saved && !undoId && <SavedNotice />}
      {undoId && UUID.test(undoId) && <UndoNotice key={undoId} id={undoId} />}

      {page.items.length === 0 && !browsing ? (
        <EmptyState />
      ) : (
        <>
          {!browsing && <Invitation />}
          {browsing && (
            <p className={styles.jumpNote}>
              <span>
                {day ? `Desde ${dayLabel(day, todayKey)}` : "Mais antigos"}
              </span>
              <Link href="/diario">Ir para hoje</Link>
            </p>
          )}
          <Timeline moments={page.items} todayKey={todayKey} />
          {page.items.length === 0 && (
            <p className={styles.jumpNote}>Não há momentos antes disso.</p>
          )}
          {page.nextCursor && (
            <nav className={styles.more} aria-label="Páginas do diário">
              <Link
                className={styles.secondary}
                href={`/diario?cursor=${page.nextCursor}`}
              >
                Ver mais antigos
              </Link>
            </nav>
          )}
        </>
      )}
    </main>
  );
}
