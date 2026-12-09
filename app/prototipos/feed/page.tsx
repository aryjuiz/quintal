import type { Metadata } from "next";
import { Composer } from "components/composer/Composer";
import diary from "components/diary/diary.module.css";
import { Entry } from "components/entry/Entry";
import { DayMark } from "components/notebook/DayMark";
import { Notebook } from "components/notebook/Notebook";
import {
  FeedHeader,
  feedFilterFrom,
  showsAuthor,
} from "components/prototipos/feed/FeedHeader";
import {
  FEED_FIXTURES,
  FEED_PERSON,
  FEED_TODAY,
  feedShelf,
} from "components/prototipos/feed/fixtures";
import { AppShell } from "components/shell/AppShell";
import { ShelfRail } from "components/shell/ShelfRail";
import { formatGroupLabel } from "lib/dates";
import {
  CORES,
  LETRAS,
  estiloDoDiario,
  type CorDiario,
  type LetraDiario,
} from "lib/diario";
import { LETRAS_DO_DIARIO } from "lib/letras";

export const metadata: Metadata = {
  title: "Feed · protótipo · Quintal",
  robots: { index: false, follow: false },
};

const PATH = "/prototipos/feed";

type Params = Record<string, string | string[] | undefined>;

/**
 * O feed completo com dados fixos, fora do grupo (app) e sem sessão: o seu
 * caderno com os bilhetes de amigos e grupos, livros, filmes, discos e fotos.
 * Com `?salvo=1`, a capa mais nova entra na estante como depois de guardar.
 */
export default async function FeedPrototype({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const params = await searchParams;
  const filter = feedFilterFrom(
    typeof params.mostrar === "string" ? params.mostrar : undefined,
  );
  // ?cor= e ?letra=: os seus registros com a sua tinta e a sua letra.
  const estilo =
    typeof params.cor === "string" &&
    params.cor in CORES &&
    typeof params.letra === "string" &&
    params.letra in LETRAS
      ? estiloDoDiario({
          cor: params.cor as CorDiario,
          letra: params.letra as LetraDiario,
          capa: "lisa",
        })
      : undefined;
  const days = FEED_FIXTURES.days
    .map((day) => ({
      ...day,
      entries: day.entries.filter((e) => showsAuthor(filter, e.author)),
    }))
    .filter((day) => day.entries.length > 0);

  return (
    <AppShell
      current="inicio"
      person={FEED_PERSON}
      rail={<ShelfRail discs={feedShelf(new Date())} />}
    >
      <main className={`${diary.main} ${LETRAS_DO_DIARIO}`}>
        <FeedHeader path={PATH} filter={filter} />
        <Notebook>
          <Composer />
          {days.map((day) => (
            <section
              key={day.key}
              className={diary.day}
              aria-label={formatGroupLabel(day.key, FEED_TODAY)}
            >
              <div className={diary.dayMark}>
                <DayMark groupKey={day.key} todayKey={FEED_TODAY} />
              </div>
              {day.entries.map((entry) =>
                estilo && entry.author.kind === "own" ? (
                  <div key={entry.id} style={estilo}>
                    <Entry entry={entry} />
                  </div>
                ) : (
                  <Entry key={entry.id} entry={entry} />
                ),
              )}
            </section>
          ))}
          <p className={diary.end}>Você está em dia.</p>
        </Notebook>
      </main>
    </AppShell>
  );
}
