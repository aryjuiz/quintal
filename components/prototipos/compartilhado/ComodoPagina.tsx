import type { CSSProperties, ReactNode } from "react";
import { FEED_PERSON, feedShelf } from "components/prototipos/feed/fixtures";
import { AppShell } from "components/shell/AppShell";
import { ShelfRail } from "components/shell/ShelfRail";
import { COMODOS, type Comodo } from "lib/comodo";

/** Uma data fixa: no protótipo do Cômodo nenhuma capa "acabou de entrar". */
const SHELF_DAY = new Date("2026-12-04T22:00:00.000Z");

/**
 * Um Cômodo dentro da casca do caderno: o menu com o Cômodo atual, a folha
 * com a estante dele e a estante da direita. A cor do cômodo vai em `--cor`.
 * Sem `comodo`, a página é a entrada dos Cômodos.
 */
export function ComodoPagina({
  comodo,
  children,
}: {
  comodo?: Comodo;
  children: ReactNode;
}) {
  return (
    <AppShell
      current={comodo ?? null}
      person={FEED_PERSON}
      rail={<ShelfRail discs={feedShelf(SHELF_DAY)} />}
    >
      <div
        id="conteudo"
        style={
          comodo
            ? ({ "--cor": COMODOS[comodo].color } as CSSProperties)
            : undefined
        }
      >
        {children}
      </div>
    </AppShell>
  );
}
