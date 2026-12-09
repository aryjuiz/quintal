"use client";

import {
  DiscoBallIcon,
  FireIcon,
  FilmStripIcon,
  LampIcon,
  RainbowIcon,
  SpeakerHighIcon,
  SpeakerSlashIcon,
  SunIcon,
  LightbulbIcon,
  type Icon,
} from "@phosphor-icons/react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { COMODOS } from "lib/comodo";
import {
  gravarCookieDaLuz,
  LUZES,
  NIVEL_MAX,
  NIVEL_MIN,
  luzValida,
  nivelValido,
  type ComodoComLuz,
  type Luz,
} from "./luzes";
import { criarVitrola } from "./som";
import styles from "./cena.module.css";

const ICONES: Record<Luz, Icon> = {
  dia: SunIcon,
  abajur: LampIcon,
  vela: FireIcon,
  neon: FilmStripIcon,
  rgb: RainbowIcon,
  palco: LightbulbIcon,
  globo: DiscoBallIcon,
};

type Estado = { luz: Luz; girando: boolean };
const LuzAtual = createContext<Estado>({ luz: "dia", girando: false });

/** A luz da cena, para os objetos acenderem junto (abajur, vela, globo). */
export const useLuz = () => useContext(LuzAtual);

/**
 * A estante com luz: os controles (luz, luminosidade e, na Discoteca, som)
 * e a sala onde a estante fica. O som começa desligado e só liga por
 * escolha da pessoa; sob movimento reduzido, nenhuma luz se mexe.
 */
export function Cena({
  comodo,
  luzInicial,
  nivelInicial,
  decoracao,
  children,
}: {
  comodo: ComodoComLuz;
  luzInicial?: Luz;
  nivelInicial?: number;
  /** O que fica pendurado na sala, fora da estante (letreiro, globo). */
  decoracao?: ReactNode;
  children: (aoTocar: (girando: boolean) => void) => ReactNode;
}) {
  const [luz, setLuz] = useState<Luz>(luzValida(comodo, luzInicial));
  const [nivel, setNivel] = useState(nivelValido(nivelInicial));
  const [som, setSom] = useState(false);
  const [girando, setGirando] = useState(false);
  const [vitrola, setVitrola] = useState<ReturnType<typeof criarVitrola>>(null);
  const id = useId();
  const temSom = comodo === "disco";
  const nome = COMODOS[comodo].room;

  const guardar = (proxima: { luz: Luz; nivel: number }) =>
    gravarCookieDaLuz(comodo, proxima);

  const aoTocar = useCallback(
    (agora: boolean) => {
      setGirando(agora);
      if (!som || !vitrola) return;
      // A agulha só desce quando o disco começa a girar, não a cada aviso.
      if (agora && !girando) vitrola.agulha();
      vitrola.chiar(agora);
    },
    [som, vitrola, girando],
  );

  const alternarSom = () => {
    const ligado = !som;
    setSom(ligado);
    if (ligado) {
      // O contexto de áudio nasce no clique: o navegador só deixa tocar assim.
      const nova = vitrola ?? criarVitrola();
      setVitrola(nova);
      if (girando) nova?.chiar(true);
    } else {
      vitrola?.chiar(false);
    }
  };

  useEffect(() => () => vitrola?.fechar(), [vitrola]);

  return (
    <LuzAtual.Provider value={{ luz, girando }}>
      <div className={styles.controles}>
        <fieldset className={styles.luzes}>
          <legend className={styles.oculto}>Luz da {nome}</legend>
          {LUZES[comodo].map((opcao) => {
            const Icone = ICONES[opcao.luz];
            return (
              <label key={opcao.luz} className={styles.luz}>
                <input
                  type="radio"
                  name={`${id}-luz`}
                  checked={luz === opcao.luz}
                  onChange={() => {
                    setLuz(opcao.luz);
                    guardar({ luz: opcao.luz, nivel });
                  }}
                />
                <Icone size={20} aria-hidden="true" />
                {opcao.nome}
              </label>
            );
          })}
        </fieldset>

        <label className={styles.nivel}>
          <span>Luminosidade</span>
          <input
            type="range"
            min={NIVEL_MIN}
            max={NIVEL_MAX}
            step={5}
            value={nivel}
            disabled={luz === "dia"}
            aria-valuetext={`${nivel} por cento`}
            onChange={(event) => {
              const proximo = nivelValido(event.target.value);
              setNivel(proximo);
              guardar({ luz, nivel: proximo });
            }}
          />
        </label>

        {temSom ? (
          <button
            type="button"
            className={styles.som}
            aria-pressed={som}
            onClick={alternarSom}
          >
            {som ? (
              <SpeakerHighIcon size={20} aria-hidden="true" />
            ) : (
              <SpeakerSlashIcon size={20} aria-hidden="true" />
            )}
            Som
          </button>
        ) : null}
      </div>

      <div
        className={styles.cena}
        data-comodo={comodo}
        data-luz={luz}
        data-girando={girando || undefined}
        style={{ "--nivel": nivel / 100 } as CSSProperties}
      >
        {luz === "dia" ? null : decoracao}
        {children(aoTocar)}
      </div>
    </LuzAtual.Provider>
  );
}
