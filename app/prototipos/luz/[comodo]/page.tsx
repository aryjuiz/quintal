import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { Cabecalho } from "components/comodos/Cabecalho";
import {
  BibliotecaViva,
  DiscotecaViva,
  LocadoraViva,
} from "components/comodos/luz/Estantes";
import {
  cookieDaLuz,
  lerCookieDaLuz,
  luzValida,
  type ComodoComLuz,
} from "components/comodos/luz/luzes";
import { RoomFoot } from "components/prototipos/compartilhado/Chrome";
import { ComodoPagina } from "components/prototipos/compartilhado/ComodoPagina";
import { discos, filmes, livros } from "components/prototipos/estantes";
import { COMODOS, comodoFromSlug } from "lib/comodo";

export const metadata: Metadata = {
  title: "Estantes com luz (protótipo) · Quintal",
  robots: { index: false, follow: false },
};

const FRASES: Record<ComodoComLuz, string> = {
  livro: "Os livros dos seus registros, de pé na prateleira.",
  filme: "Os filmes dos seus registros, por corredor.",
  disco: "Os discos dos seus registros. Toque num para pôr na vitrola.",
};

type Props = {
  params: Promise<{ comodo: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
};

/** As estantes com luz, com dados fixos. ?luz= e ?nivel= mudam o começo. */
export default async function EstanteComLuz({ params, searchParams }: Props) {
  const comodo = comodoFromSlug((await params).comodo);
  if (!comodo || comodo === "foto") notFound();
  const busca = await searchParams;
  const salvo = lerCookieDaLuz(
    comodo,
    (await cookies()).get(cookieDaLuz(comodo))?.value,
  );
  const inicio = busca.luz
    ? {
        luzInicial: luzValida(comodo, busca.luz),
        nivelInicial: Number(busca.nivel),
      }
    : (salvo ?? {});

  return (
    <ComodoPagina comodo={comodo}>
      <main>
        <Cabecalho title={COMODOS[comodo].room} phrase={FRASES[comodo]} />
        {comodo === "livro" ? (
          <BibliotecaViva books={livros} {...inicio} />
        ) : comodo === "filme" ? (
          <LocadoraViva films={filmes} {...inicio} />
        ) : (
          <DiscotecaViva discs={discos} {...inicio} />
        )}
        <RoomFoot
          end="Fim da estante."
          credit={
            comodo === "livro"
              ? "Capas: Open Library."
              : comodo === "filme"
                ? "Pôsteres: Wikipédia, uso restrito a este protótipo."
                : "Capas: iTunes Search API (Apple)."
          }
        />
      </main>
    </ComodoPagina>
  );
}
