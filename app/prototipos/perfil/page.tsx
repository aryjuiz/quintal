import type { Metadata } from "next";
import { ComodoPagina } from "components/prototipos/compartilhado/ComodoPagina";
import { discos, filmes, livros } from "components/prototipos/estantes";
import { LETRAS_DO_DIARIO } from "lib/letras";
import { Perfil, type Agora } from "components/prototipos/perfil/Perfil";
import {
  CAPAS,
  CORES,
  ESTILO_PADRAO,
  LETRAS,
  type CapaDiario,
  type CorDiario,
  type LetraDiario,
} from "lib/diario";

export const metadata: Metadata = {
  title: "Perfil (protótipo) · Quintal",
  robots: { index: false, follow: false },
};

const PESSOA = {
  id: "00000000-0000-4000-8000-000000000001",
  name: "Ary",
  diaryTitle: "Um caderno de coisas boas",
  bio: "Leio de madrugada, ouço disco inteiro e anoto o que não quero esquecer.",
};

const AGORA: Agora[] = [
  { comodo: "disco", verbo: "Ouvindo", item: discos[0] },
  {
    comodo: "livro",
    verbo: "Lendo",
    item: livros.find((livro) => livro.status === "Lendo") ?? livros[0],
  },
  {
    comodo: "filme",
    verbo: "Vi por último",
    item: filmes.find((filme) => filme.coverUrl) ?? filmes[0],
  },
];

type Search = Promise<Record<string, string | undefined>>;

const escolha = <T extends string>(
  valor: string | undefined,
  opcoes: Record<T, unknown>,
  padrao: T,
): T => (valor && valor in opcoes ? (valor as T) : padrao);

/** O perfil de /eu redesenhado, com dados fixos. ?cor=, ?capa= e ?letra= mudam o começo. */
export default async function PerfilPrototipo({
  searchParams,
}: {
  searchParams: Search;
}) {
  const busca = await searchParams;
  const inicial = {
    cor: escolha<CorDiario>(busca.cor, CORES, ESTILO_PADRAO.cor),
    capa: escolha<CapaDiario>(busca.capa, CAPAS, ESTILO_PADRAO.capa),
    letra: escolha<LetraDiario>(busca.letra, LETRAS, ESTILO_PADRAO.letra),
  };
  return (
    <ComodoPagina>
      <main className={LETRAS_DO_DIARIO}>
        <Perfil
          pessoa={PESSOA}
          agora={AGORA}
          inicial={inicial}
          editar={busca.visita === undefined}
          forma={busca.agora === "lista" ? "lista" : "mesa"}
        />
      </main>
    </ComodoPagina>
  );
}
