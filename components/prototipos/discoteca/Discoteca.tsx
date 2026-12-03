"use client";

import { Plus } from "@phosphor-icons/react";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { useState } from "react";
import { formatWhen, itunesArtworkUrl } from "lib/comodos";
import { IconButton, RoomBar, RoomFoot } from "../compartilhado/Chrome";
import Ficha, { type FichaFato } from "../compartilhado/Ficha";
import Foto from "../compartilhado/Foto";
import { spring } from "../compartilhado/motion";
import { albums, type Album } from "./data";
import Disco from "./Disco";
import NaVitrola from "./NaVitrola";
import styles from "./discoteca.module.css";

function AlbumFicha({ album, onClose }: { album: Album; onClose: () => void }) {
  const facts: FichaFato[] = [
    { icon: "date", text: `Ouvi em ${formatWhen(album.listened)}` },
    { icon: "song", text: `Faixa do dia: ${album.track}` },
  ];
  if (album.place) facts.push({ icon: "place", text: album.place });
  return (
    <Ficha
      onClose={onClose}
      art={
        <motion.span
          layoutId={`capa-${album.id}`}
          className={styles.fichaCover}
          transition={spring}
        >
          <Foto
            src={itunesArtworkUrl(album.artwork, 600)}
            width={600}
            height={600}
            eager
          />
        </motion.span>
      }
      kicker={`Disco · ${album.year}`}
      title={album.title}
      subtitle={album.artist}
      note={album.note}
      facts={facts}
      audience={album.audience}
      credit={
        <>
          Capa:{" "}
          <a
            href={`https://music.apple.com/br/album/${album.itunesId}`}
            target="_blank"
            rel="noreferrer"
          >
            Apple Music
          </a>
          .
        </>
      }
    />
  );
}

export default function Discoteca() {
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [paused, setPaused] = useState(false);
  const [open, setOpen] = useState(false);
  const playing = albums.find((album) => album.id === playingId) ?? null;

  const toggle = (id: string) => {
    setPaused(false);
    setPlayingId((current) => (current === id ? null : id));
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className={styles.room}>
        <span className={styles.lamp} aria-hidden="true" />
        <RoomBar
          title="Discoteca"
          action={
            <IconButton label="Adicionar discos">
              <Plus size={22} weight="bold" />
            </IconButton>
          }
        />
        <p className={styles.hint}>
          Toque num disco para tirar da capa e pôr na vitrola.
        </p>

        <main id="conteudo">
          <ol className={styles.crate} aria-label="Discos que você ouviu">
            {albums.map((album, index) => (
              <Disco
                key={album.id}
                album={album}
                eager={index < 4}
                playing={album.id === playingId}
                paused={paused}
                onToggle={toggle}
              />
            ))}
          </ol>
          <p className={styles.end}>Fim da estante. Escolha outro lado.</p>
        </main>

        <RoomFoot
          credit={
            <>
              Capas:{" "}
              <a
                href="https://performance-partners.apple.com/search-api"
                target="_blank"
                rel="noreferrer"
              >
                iTunes Search API
              </a>{" "}
              (Apple).
            </>
          }
        />

        <AnimatePresence>
          {playing ? (
            <NaVitrola
              key="vitrola"
              album={playing}
              paused={paused}
              onPause={() => setPaused((value) => !value)}
              onOpen={() => setOpen(true)}
            />
          ) : null}
        </AnimatePresence>

        <AnimatePresence>
          {playing && open ? (
            <AlbumFicha
              key={playing.id}
              album={playing}
              onClose={() => setOpen(false)}
            />
          ) : null}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
