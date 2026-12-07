import {
  CalendarBlankIcon,
  CaretLeftIcon,
  CaretRightIcon,
} from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { DismissableDetails } from "components/ui/DismissableDetails";
import { buildMonthCalendar } from "lib/calendar";
import { formatGroupLabel } from "lib/dates";
import { monthParam, type MonthKey } from "lib/diary-params";
import styles from "./jump.module.css";

/** Abaixo disso o painel vira folha inferior (ver jump.module.css). */
const SHEET_QUERY = "(max-width: 639.98px)";

const WEEK = ["D", "S", "T", "Q", "Q", "S", "S"];

function shift({ year, month }: MonthKey, by: number): MonthKey {
  const index = year * 12 + (month - 1) + by;
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}

/**
 * "Voltar a um dia": navegação, não meta. Dias com momentos são links; os
 * outros, texto comum, sem marca de falta. Fica aberto quando a URL traz
 * `?mes=`, para as setas trocarem de mês sem script.
 */
export function JumpToDay({
  shown,
  current,
  daysWithMoments,
  todayKey,
  open,
}: {
  shown: MonthKey;
  current: MonthKey;
  daysWithMoments: ReadonlySet<string>;
  todayKey: string;
  open: boolean;
}) {
  const cells = buildMonthCalendar({ ...shown, daysWithMoments, todayKey });
  const previous = shift(shown, -1);
  const next = shift(shown, 1);
  const canGoBack = previous.year >= 1900;
  const canGoForward = monthParam(next) <= monthParam(current);
  const monthName = formatGroupLabel(monthParam(shown), todayKey);

  return (
    <DismissableDetails
      className={styles.jump}
      open={open}
      modalQuery={SHEET_QUERY}
    >
      <summary className={styles.trigger} aria-label="Voltar a um dia">
        <CalendarBlankIcon size={22} aria-hidden="true" />
      </summary>
      <section
        className={styles.sheet}
        role="dialog"
        aria-labelledby="voltar-titulo"
      >
        <h2 className={styles.title} id="voltar-titulo">
          Voltar a um dia
        </h2>
        <div className={styles.monthNav}>
          {canGoBack ? (
            <Link
              className={styles.arrow}
              href={`/diario?mes=${monthParam(previous)}`}
              aria-label="Mês anterior"
            >
              <CaretLeftIcon size={20} aria-hidden="true" />
            </Link>
          ) : (
            <span className={styles.spacer} aria-hidden="true" />
          )}
          <p className={styles.monthName} aria-live="polite">
            {monthName}
          </p>
          {canGoForward ? (
            <Link
              className={styles.arrow}
              href={`/diario?mes=${monthParam(next)}`}
              aria-label="Próximo mês"
            >
              <CaretRightIcon size={20} aria-hidden="true" />
            </Link>
          ) : (
            <span className={styles.spacer} aria-hidden="true" />
          )}
        </div>
        <ol className={styles.week} aria-hidden="true">
          {WEEK.map((day, index) => (
            <li key={index}>{day}</li>
          ))}
        </ol>
        <ol className={styles.grid} aria-label={`Dias de ${monthName}`}>
          {cells.map((cell, index) =>
            cell === null ? (
              <li key={`vazio-${index}`} aria-hidden="true" />
            ) : (
              <li key={cell.key} className={styles.day}>
                {cell.hasMoment ? (
                  <Link
                    className={styles.dayLink}
                    href={`/diario?dia=${cell.key}`}
                    aria-label={cell.label}
                    aria-current={cell.isToday ? "date" : undefined}
                  >
                    {cell.day}
                  </Link>
                ) : (
                  <span className={cell.isFuture ? styles.future : undefined}>
                    {cell.day}
                  </span>
                )}
              </li>
            ),
          )}
        </ol>
        <p className={styles.note}>
          Toque num dia marcado para ir direto até ele.
        </p>
        <Link className={styles.today} href="/diario">
          Ir para hoje
        </Link>
      </section>
    </DismissableDetails>
  );
}
