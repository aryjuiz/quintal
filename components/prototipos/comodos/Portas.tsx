// A arte de cada porta, feita com o conteúdo real do cômodo (miniaturas).

import {
  commonsThumbUrl,
  itunesArtworkUrl,
  wikipediaPtFileUrl,
} from "components/comodos/formato";
import { books, coverUrl } from "../biblioteca/data";
import Foto from "../compartilhado/Foto";
import { albums } from "../discoteca/data";
import { films } from "../locadora/data";
import { photos } from "../varal/data";
import styles from "./comodos.module.css";

export function ArteBiblioteca() {
  return (
    <span className={`${styles.art} ${styles.artBooks}`} aria-hidden="true">
      {books.slice(0, 4).map((book) => (
        <span key={book.id} className={styles.miniBook}>
          <Foto
            src={coverUrl(book.coverId, "M")}
            width={60}
            height={90}
            eager
          />
        </span>
      ))}
    </span>
  );
}

export function ArteLocadora() {
  return (
    <span className={`${styles.art} ${styles.artFilms}`} aria-hidden="true">
      {films.slice(0, 3).map((film) => (
        <span key={film.id} className={styles.miniTape}>
          <Foto
            src={wikipediaPtFileUrl(film.poster)}
            width={60}
            height={96}
            eager
          />
        </span>
      ))}
    </span>
  );
}

export function ArteDiscoteca() {
  const album = albums[0];
  return (
    <span className={`${styles.art} ${styles.artMusic}`} aria-hidden="true">
      <span className={styles.miniVinyl} />
      <span className={styles.miniSleeve}>
        <Foto
          src={itunesArtworkUrl(album.artwork, 200)}
          width={200}
          height={200}
          eager
        />
      </span>
    </span>
  );
}

export function ArteVaral() {
  return (
    <span className={`${styles.art} ${styles.artLine}`} aria-hidden="true">
      {photos.slice(0, 3).map((photo) => (
        <span
          key={photo.id}
          className={styles.miniPolaroid}
          style={{ rotate: `${photo.tilt}deg` }}
        >
          <Foto
            src={commonsThumbUrl(photo.file, 120)}
            width={120}
            height={120}
            eager
          />
        </span>
      ))}
    </span>
  );
}

/** Retrospectiva em capas: uma por mês, de todos os cômodos, na forma do objeto. */
export const anoEmCapas = [
  { month: "jul", src: commonsThumbUrl(photos[2].file, 120), square: false },
  { month: "ago", src: coverUrl(books[2].coverId, "M"), square: false },
  { month: "set", src: wikipediaPtFileUrl(films[1].poster), square: false },
  { month: "out", src: itunesArtworkUrl(albums[5].artwork, 120), square: true },
  { month: "nov", src: itunesArtworkUrl(albums[0].artwork, 120), square: true },
  { month: "dez", src: coverUrl(books[0].coverId, "M"), square: false },
];
