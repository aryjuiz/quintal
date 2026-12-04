// Prancha das estantes do Quintal: dados fictícios e interações de exemplo.
// No app, tudo isso vem dos momentos de gosto da pessoa (taste_items + moments).

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

const books = [
  {
    id: "b1",
    title: "Torto Arado",
    author: "Itamar Vieira Junior",
    colors: ["#c8662c", "#3b2216"],
    ink: "#fbe9cf",
    rating: 5,
    date: "2 de dezembro de 2026",
    text: "Bibiana e Belonísia não saem da minha cabeça. Terminei de madrugada, com o café já frio.",
    song: "Trem das Cores — Caetano Veloso",
    place: "Casa · só o nome",
    audience: "Meu círculo",
  },
  {
    id: "b2",
    title: "Vidas Secas",
    author: "Graciliano Ramos",
    colors: ["#e9c46a", "#b5651d"],
    ink: "#3a1f0d",
    rating: 4.5,
    date: "novembro de 2026",
    text: "Baleia me quebrou de novo.",
    song: null,
    place: null,
    audience: "Só eu",
  },
  {
    id: "b3",
    title: "A Hora da Estrela",
    author: "Clarice Lispector",
    colors: ["#f3d9e6", "#c95f8a"],
    ink: "#3d1027",
    rating: 5,
    date: "outubro de 2026",
    text: "Macabéa é de uma delicadeza que dói.",
    song: "Construção — Chico Buarque",
    place: null,
    audience: "Meu círculo",
  },
  {
    id: "b4",
    title: "Capitães da Areia",
    author: "Jorge Amado",
    colors: ["#2a9d8f", "#264653"],
    ink: "#f1faee",
    rating: 4,
    date: "2024",
    text: "Releitura da adolescência.",
    song: null,
    place: "Salvador · só a cidade",
    audience: "Meu círculo",
  },
  {
    id: "b5",
    title: "Dom Casmurro",
    author: "Machado de Assis",
    colors: ["#1d3557", "#0b1a2e"],
    ink: "#f1dca7",
    rating: 4.5,
    date: "2019",
    text: "Capitu traiu? Sigo sem saber.",
    song: null,
    place: null,
    audience: "Só eu",
  },
  {
    id: "b6",
    title: "O Avesso da Pele",
    author: "Jeferson Tenório",
    colors: ["#e63946", "#6d1a22"],
    ink: "#fff1e6",
    rating: 5,
    date: "agosto de 2026",
    text: "Livro que precisa ser lido em voz alta.",
    song: null,
    place: null,
    audience: "Meu círculo",
  },
  {
    id: "b7",
    title: "Grande Sertão: Veredas",
    author: "Guimarães Rosa",
    colors: ["#a3b18a", "#3a5a40"],
    ink: "#fefae0",
    rating: 5,
    date: "2021",
    text: "Nonada.",
    song: null,
    place: null,
    audience: "Só eu",
  },
  {
    id: "b8",
    title: "Ensaio sobre a Cegueira",
    author: "José Saramago",
    colors: ["#f8f9fa", "#adb5bd"],
    ink: "#212529",
    rating: 4,
    date: "2020",
    text: "Li durante a pandemia. Má ideia, ótimo livro.",
    song: null,
    place: null,
    audience: "Só eu",
  },
  {
    id: "b9",
    title: "Cem Anos de Solidão",
    author: "Gabriel García Márquez",
    colors: ["#f4a261", "#9c2c13"],
    ink: "#fff3e0",
    rating: 5,
    date: "2018",
    text: "Precisei de uma árvore genealógica no caderno.",
    song: null,
    place: null,
    audience: "Meu círculo",
  },
];

const films = [
  {
    id: "f1",
    title: "Central do Brasil",
    year: 1998,
    colors: ["#f2b84b", "#a8402a"],
    rating: 4.5,
    date: "2 de dezembro de 2026",
    text: "Chorei de novo na cena da carta.",
    tag: "DRAMA",
  },
  {
    id: "f2",
    title: "Cidade de Deus",
    year: 2002,
    colors: ["#f4a300", "#3b1f0e"],
    rating: 5,
    date: "setembro de 2026",
    text: "Montagem perfeita do começo ao fim.",
    tag: "AÇÃO",
  },
  {
    id: "f3",
    title: "Bacurau",
    year: 2019,
    colors: ["#e76f51", "#2b2d42"],
    rating: 4.5,
    date: "2019",
    text: "Cinema na rua, todo mundo gritando junto.",
    tag: "FICÇÃO",
  },
  {
    id: "f4",
    title: "Aquarius",
    year: 2016,
    colors: ["#83c5be", "#006d77"],
    rating: 4,
    date: "2017",
    text: "Sônia Braga é a cidade.",
    tag: "DRAMA",
  },
  {
    id: "f5",
    title: "O Auto da Compadecida",
    year: 2000,
    colors: ["#ffd166", "#ef476f"],
    rating: 5,
    date: "2015",
    text: "Não sei, só sei que foi assim.",
    tag: "COMÉDIA",
  },
  {
    id: "f6",
    title: "Ainda Estou Aqui",
    year: 2024,
    colors: ["#d4c5a9", "#5c4a3d"],
    rating: 5,
    date: "janeiro de 2025",
    text: "Saí do cinema em silêncio.",
    tag: "DRAMA",
  },
];

const albums = [
  {
    id: "a1",
    title: "Clube da Esquina",
    artist: "Milton Nascimento & Lô Borges",
    year: 1972,
    art: "linear-gradient(135deg,#3c6e71,#284b63)",
    accent: "#f0c987",
    date: "28 de novembro de 2026",
    text: "Fim de tarde na Pampulha.",
    place: "Belo Horizonte · só a cidade",
  },
  {
    id: "a2",
    title: "Elis & Tom",
    artist: "Elis Regina & Tom Jobim",
    year: 1974,
    art: "linear-gradient(160deg,#e9b44c,#d1495b)",
    accent: "#fdf6e3",
    date: "domingo passado",
    text: "Pão de fermentação natural e Águas de Março.",
    place: "Casa · só o nome",
  },
  {
    id: "a3",
    title: "Acabou Chorare",
    artist: "Novos Baianos",
    year: 1972,
    art: "radial-gradient(circle at 30% 40%,#ffbe0b 0 22%,transparent 23%),linear-gradient(135deg,#fb5607,#8338ec)",
    accent: "#ffbe0b",
    date: "2025",
    text: "Disco de domingo.",
    place: null,
  },
  {
    id: "a4",
    title: "Transa",
    artist: "Caetano Veloso",
    year: 1972,
    art: "linear-gradient(90deg,#111 0 30%,#e5e5e5 30% 34%,#111 34%)",
    accent: "#e5e5e5",
    date: "2024",
    text: "Londres, saudade e reggae.",
    place: null,
  },
  {
    id: "a5",
    title: "Cartola",
    artist: "Cartola",
    year: 1976,
    art: "linear-gradient(180deg,#2d6a4f,#081c15)",
    accent: "#d8f3dc",
    date: "2023",
    text: "As rosas não falam.",
    place: null,
  },
  {
    id: "a6",
    title: "Da Lama ao Caos",
    artist: "Chico Science & Nação Zumbi",
    year: 1994,
    art: "repeating-linear-gradient(45deg,#6a994e 0 8px,#386641 8px 16px)",
    accent: "#f2e8cf",
    date: "2022",
    text: "Manguebeat no último volume.",
    place: null,
  },
];

const photos = [
  {
    id: "p1",
    caption: "Pampulha, fim de tarde",
    date: "nov 2026",
    sky: ["#f6bd60", "#f28482"],
    ground: "#84a59d",
    tilt: -4,
    text: "Prometemos voltar todo mês.",
    place: "Belo Horizonte · só a cidade",
  },
  {
    id: "p2",
    caption: "Paraty · café da praça",
    date: "dez 2026",
    sky: ["#bde0fe", "#a2d2ff"],
    ground: "#c9a27e",
    tilt: 3,
    text: "A luz da manhã ali é outra coisa.",
    place: "Paraty · só a cidade",
  },
  {
    id: "p3",
    caption: "Aniversário da Bia",
    date: "set 2026",
    sky: ["#cdb4db", "#ffafcc"],
    ground: "#ffc8dd",
    tilt: -2,
    text: "Bolo de cenoura e muita risada.",
    place: null,
  },
  {
    id: "p4",
    caption: "Ouro Preto na chuva",
    date: "jul 2026",
    sky: ["#adb5bd", "#6c757d"],
    ground: "#8d6e63",
    tilt: 5,
    text: "Ladeira molhada, café quente.",
    place: "Ouro Preto · só a cidade",
  },
  {
    id: "p5",
    caption: "Primeiro pão",
    date: "dez 2026",
    sky: ["#ffe8d6", "#ddbea9"],
    ground: "#cb997e",
    tilt: -5,
    text: "Torto e perfeito.",
    place: "Casa · só o nome",
  },
  {
    id: "p6",
    caption: "Mar de Itacaré",
    date: "jan 2026",
    sky: ["#90e0ef", "#00b4d8"],
    ground: "#ffd166",
    tilt: 2,
    text: "Água morna e livro na sombra.",
    place: "Itacaré · só a cidade",
  },
];

const searchResults = [
  {
    id: "s1",
    title: "Vidas Secas",
    author: "Graciliano Ramos",
    year: 1938,
    colors: ["#e9c46a", "#b5651d"],
    checked: true,
  },
  {
    id: "s2",
    title: "São Bernardo",
    author: "Graciliano Ramos",
    year: 1934,
    colors: ["#bc6c25", "#283618"],
    checked: true,
  },
  {
    id: "s3",
    title: "Angústia",
    author: "Graciliano Ramos",
    year: 1936,
    colors: ["#6c757d", "#212529"],
    checked: false,
  },
  {
    id: "s4",
    title: "Memórias do Cárcere",
    author: "Graciliano Ramos",
    year: 1953,
    colors: ["#9d0208", "#370617"],
    checked: true,
  },
  {
    id: "s5",
    title: "Infância",
    author: "Graciliano Ramos",
    year: 1945,
    colors: ["#ffb703", "#fb8500"],
    checked: false,
  },
];

const stars = (rating) =>
  "★".repeat(Math.floor(rating)) + (rating % 1 ? "½" : "");
const ratingLabel = (rating) =>
  `Nota: ${String(rating).replace(".", ",")} de 5`;

/* ---------- Biblioteca ---------- */

function bookCover(book, mode) {
  const style = `--c1:${book.colors[0]};--c2:${book.colors[1]};--ink:${book.ink}`;
  if (mode === "list") {
    return `<span class="book-thumb" style="${style}" aria-hidden="true"></span>
      <span class="book-line"><span class="book-line-title">${book.title}</span><span class="book-line-meta">${book.author} · ${book.date}</span></span>
      <span class="stars" role="img" aria-label="${ratingLabel(book.rating)}">${stars(book.rating)}</span>`;
  }
  if (mode === "spines") {
    return `<span class="spine" style="${style}"><span class="spine-title">${book.title}</span></span>`;
  }
  return `<span class="cover-book-art" style="${style}"><span class="cover-title">${book.title}</span><span class="cover-author">${book.author}</span></span>`;
}

function setupBookcase(container, { interactive }) {
  const state = {
    mode: "covers",
    arrange: false,
    order: books.map((book) => book.id),
  };
  const screen = container.closest(".screen");

  function rowsFor(mode) {
    if (mode === "list") return [state.order];
    const perRow = mode === "spines" ? 8 : 3;
    const rows = [];
    for (let i = 0; i < state.order.length; i += perRow)
      rows.push(state.order.slice(i, i + perRow));
    return rows;
  }

  function render() {
    container.dataset.mode = state.mode;
    container.classList.toggle("is-arranging", state.arrange);
    const rows = rowsFor(state.mode);
    container.innerHTML = rows
      .map((row, rowIndex) => {
        const decor =
          state.mode === "covers" && rowIndex === 0
            ? `<svg class="decor decor-plant" aria-hidden="true"><use href="#plant"/></svg>`
            : state.mode === "covers" && rowIndex === 2
              ? `<svg class="decor decor-cat" aria-hidden="true"><use href="#cat"/></svg>`
              : "";
        const items = row
          .map((id) => {
            const book = books.find((item) => item.id === id);
            const arrows = state.arrange
              ? `<span class="arrange-arrows"><button type="button" data-move="-1" aria-label="Mover ${book.title} para trás">‹</button><button type="button" data-move="1" aria-label="Mover ${book.title} para a frente">›</button></span>`
              : "";
            return `<li class="shelf-item" data-id="${id}"><button type="button" class="book" aria-label="${book.title}, de ${book.author}">${bookCover(book, state.mode)}</button>${arrows}</li>`;
          })
          .join("");
        return `<div class="shelf-row"><span class="fairy-lights" aria-hidden="true"></span><ol class="shelf-items">${decor ? `<li class="decor-slot">${decor}</li>` : ""}${items}</ol></div>`;
      })
      .join("");
  }

  render();
  if (!interactive) return state;

  const tools = screen.querySelector(".shelf-tools");
  tools.querySelectorAll("[data-view]").forEach((button) =>
    button.addEventListener("click", () => {
      state.mode = button.dataset.view;
      tools
        .querySelectorAll("[data-view]")
        .forEach((other) =>
          other.setAttribute("aria-pressed", String(other === button)),
        );
      render();
    }),
  );
  const arrangeButton = tools.querySelector("[data-arrange]");
  arrangeButton.addEventListener("click", () => {
    state.arrange = !state.arrange;
    arrangeButton.setAttribute("aria-pressed", String(state.arrange));
    screen.querySelector(".arrange-hint").hidden = !state.arrange;
    render();
  });

  container.addEventListener("click", (event) => {
    const move = event.target.closest("[data-move]");
    if (move) {
      const id = move.closest(".shelf-item").dataset.id;
      const from = state.order.indexOf(id);
      const to = Math.min(
        state.order.length - 1,
        Math.max(0, from + Number(move.dataset.move)),
      );
      state.order.splice(to, 0, state.order.splice(from, 1)[0]);
      render();
      container
        .querySelector(`[data-id="${id}"] [data-move="${move.dataset.move}"]`)
        ?.focus();
      return;
    }
    const bookButton = event.target.closest(".book");
    if (bookButton && !state.arrange) {
      const id = bookButton.closest(".shelf-item").dataset.id;
      bookButton.classList.add("is-pulled");
      setTimeout(
        () =>
          openDetail(
            screen,
            books.find((book) => book.id === id),
            "book",
          ),
        reducedMotion ? 0 : 180,
      );
      setTimeout(() => bookButton.classList.remove("is-pulled"), 600);
    }
  });

  // Arrastar para reordenar (só em "Organizar"): segue o dedo e troca de lugar.
  let dragging = null;
  container.addEventListener("pointerdown", (event) => {
    if (!state.arrange || event.target.closest("[data-move]")) return;
    const item = event.target.closest(".shelf-item");
    if (!item) return;
    dragging = { id: item.dataset.id, pointerId: event.pointerId };
    item.classList.add("is-dragging");
    container.setPointerCapture(event.pointerId);
    navigator.vibrate?.(10);
  });
  container.addEventListener("pointermove", (event) => {
    if (!dragging) return;
    const target = document
      .elementFromPoint(event.clientX, event.clientY)
      ?.closest(".shelf-item");
    if (!target || target.dataset.id === dragging.id) return;
    const from = state.order.indexOf(dragging.id);
    const to = state.order.indexOf(target.dataset.id);
    state.order.splice(to, 0, state.order.splice(from, 1)[0]);
    render();
    container
      .querySelector(`[data-id="${dragging.id}"]`)
      ?.classList.add("is-dragging");
  });
  const stop = () => {
    if (!dragging) return;
    container
      .querySelector(`[data-id="${dragging.id}"]`)
      ?.classList.remove("is-dragging");
    dragging = null;
  };
  container.addEventListener("pointerup", stop);
  container.addEventListener("pointercancel", stop);
  return state;
}

/* ---------- Ficha (livro, filme, disco, foto) ---------- */

function detailMarkup(item, kind, titleId) {
  const art =
    kind === "book"
      ? `<span class="detail-art book-art" style="--c1:${item.colors[0]};--c2:${item.colors[1]};--ink:${item.ink}"><span class="cover-title">${item.title}</span></span>`
      : kind === "film"
        ? `<span class="detail-art film-art" style="--c1:${item.colors[0]};--c2:${item.colors[1]}"><span class="vhs-title">${item.title}</span></span>`
        : kind === "album"
          ? `<span class="detail-art album-art" style="background:${item.art}"></span>`
          : `<span class="detail-art photo-art" style="--sky1:${item.sky[0]};--sky2:${item.sky[1]};--ground:${item.ground}"></span>`;
  const subtitle =
    kind === "book"
      ? item.author
      : kind === "film"
        ? `Filme · ${item.year}`
        : kind === "album"
          ? `${item.artist} · ${item.year}`
          : item.date;
  const verb =
    kind === "book"
      ? "Li"
      : kind === "film"
        ? "Vi"
        : kind === "album"
          ? "Ouvi"
          : "Guardei";
  const rows = [
    `<li><svg class="icon" aria-hidden="true"><use href="#i-calendar"/></svg>${verb} em ${item.date}</li>`,
    item.song
      ? `<li><svg class="icon" aria-hidden="true"><use href="#i-music"/></svg>${item.song}</li>`
      : "",
    item.place
      ? `<li><svg class="icon" aria-hidden="true"><use href="#i-pin"/></svg>${item.place}</li>`
      : "",
  ].join("");
  return `
    <div class="handle" aria-hidden="true"></div>
    <button class="icon-btn detail-close" type="button" data-close aria-label="Fechar"><svg class="icon" aria-hidden="true"><use href="#i-close"/></svg></button>
    <div class="detail-head">
      ${art}
      <div class="detail-id">
        <h2 id="${titleId}">${item.title ?? item.caption}</h2>
        <p class="detail-sub">${subtitle}</p>
        ${item.rating ? `<p class="stars" role="img" aria-label="${ratingLabel(item.rating)}">${stars(item.rating)}</p>` : ""}
      </div>
    </div>
    <blockquote class="detail-text">${item.text}</blockquote>
    <ul class="detail-rows">${rows}</ul>
    <div class="detail-actions">
      <span class="badge ${item.audience === "Só eu" ? "aud-private" : "aud-circle"}"><svg class="icon" aria-hidden="true"><use href="#${item.audience === "Só eu" ? "i-lock" : "i-leaf"}"/></svg>${item.audience ?? "Só eu"}</span>
      <a class="text-link" href="#">Abrir no diário</a>
    </div>`;
}

function openDetail(screen, item, kind) {
  closeDetail(screen);
  const scrim = document.createElement("div");
  scrim.className = "scrim detail-scrim";
  const sheet = document.createElement("section");
  const titleId = `detail-${item.id}`;
  sheet.className = "sheet detail-sheet is-entering";
  sheet.setAttribute("role", "dialog");
  sheet.setAttribute("aria-modal", "true");
  sheet.setAttribute("aria-labelledby", titleId);
  sheet.innerHTML = detailMarkup(item, kind, titleId);
  screen.append(scrim, sheet);
  requestAnimationFrame(() => sheet.classList.remove("is-entering"));
  sheet.querySelector("[data-close]").focus();
  const close = () => closeDetail(screen);
  scrim.addEventListener("click", close);
  sheet.querySelector("[data-close]").addEventListener("click", close);
  sheet.addEventListener(
    "keydown",
    (event) => event.key === "Escape" && close(),
  );
}

function closeDetail(screen) {
  screen
    .querySelectorAll(".detail-scrim, .detail-sheet:not([data-static-detail])")
    .forEach((node) => node.remove());
}

/* ---------- Locadora ---------- */

function setupFilms(container) {
  container.innerHTML = `<ol class="vhs-row">${films
    .map(
      (
        film,
      ) => `<li><button type="button" class="vhs" aria-pressed="false" aria-label="${film.title} (${film.year}). Virar a fita">
        <span class="vhs-inner">
          <span class="vhs-front" style="--c1:${film.colors[0]};--c2:${film.colors[1]}">
            <span class="vhs-label">${film.tag}</span>
            <span class="vhs-title">${film.title}</span>
            <span class="vhs-year">${film.year}</span>
            <span class="vhs-sticker">Seja gentil, rebobine</span>
          </span>
          <span class="vhs-back">
            <span class="stars" role="img" aria-label="${ratingLabel(film.rating)}">${stars(film.rating)}</span>
            <span class="vhs-date">Vi em ${film.date}</span>
            <span class="vhs-text">“${film.text}”</span>
            <span class="vhs-more" data-film="${film.id}">Ver ficha</span>
          </span>
        </span>
      </button></li>`,
    )
    .join("")}</ol>`;
  const screen = container.closest(".screen");
  container.addEventListener("click", (event) => {
    const more = event.target.closest("[data-film]");
    if (more) {
      event.stopPropagation();
      openDetail(
        screen,
        {
          ...films.find((film) => film.id === more.dataset.film),
          audience: "Meu círculo",
        },
        "film",
      );
      return;
    }
    const tape = event.target.closest(".vhs");
    if (!tape) return;
    const flipped = tape.getAttribute("aria-pressed") !== "true";
    tape.setAttribute("aria-pressed", String(flipped));
  });
}

/* ---------- Discoteca ---------- */

function setupAlbums(container) {
  container.innerHTML = `<ol class="crate-grid">${albums
    .map(
      (
        album,
      ) => `<li><button type="button" class="record" aria-pressed="false" aria-label="${album.title}, ${album.artist}. Tirar da capa">
        <span class="vinyl" style="--label:${album.accent}" aria-hidden="true"></span>
        <span class="sleeve" style="background:${album.art}" aria-hidden="true"></span>
      </button><span class="record-caption"><span class="record-title">${album.title}</span><span class="record-artist">${album.artist}</span></span></li>`,
    )
    .join("")}</ol>`;
  const screen = container.closest(".screen");
  const bar = screen.querySelector("[data-now-playing]");
  let current = null;
  container.addEventListener("click", (event) => {
    const record = event.target.closest(".record");
    if (!record) return;
    const playing = record.getAttribute("aria-pressed") !== "true";
    container
      .querySelectorAll(".record")
      .forEach((other) => other.setAttribute("aria-pressed", "false"));
    record.setAttribute("aria-pressed", String(playing));
    const index = [...container.querySelectorAll(".record")].indexOf(record);
    current = playing ? albums[index] : null;
    bar.hidden = !current;
    if (current) {
      bar.querySelector(".np-title").textContent =
        `${current.title} — ${current.artist}`;
      bar
        .querySelector(".np-disc")
        .style.setProperty("--label", current.accent);
      navigator.vibrate?.(8);
    }
  });
  bar.querySelector("[data-np-detail]").addEventListener("click", () => {
    if (current) openDetail(screen, { ...current, audience: "Só eu" }, "album");
  });
}

/* ---------- Varal ---------- */

function setupPhotos(container) {
  const lines = [photos.slice(0, 3), photos.slice(3, 6)];
  container.innerHTML = lines
    .map(
      (line) =>
        `<div class="line"><svg class="rope" viewBox="0 0 340 40" preserveAspectRatio="none" aria-hidden="true"><path d="M0 6 Q170 40 340 6"/></svg><ol class="line-items">${line
          .map(
            (
              photo,
            ) => `<li style="--tilt:${photo.tilt}deg"><span class="peg" aria-hidden="true"></span><button type="button" class="polaroid" aria-label="${photo.caption}, ${photo.date}">
            <span class="photo" style="--sky1:${photo.sky[0]};--sky2:${photo.sky[1]};--ground:${photo.ground}" aria-hidden="true"></span>
            <span class="polaroid-caption">${photo.caption}<span class="polaroid-date">${photo.date}</span></span>
          </button></li>`,
          )
          .join("")}</ol></div>`,
    )
    .join("");
  const screen = container.closest(".screen");
  container.addEventListener("click", (event) => {
    const polaroid = event.target.closest(".polaroid");
    if (!polaroid) return;
    const index = [...container.querySelectorAll(".polaroid")].indexOf(
      polaroid,
    );
    openDetail(
      screen,
      { ...photos[index], title: photos[index].caption, audience: "Só eu" },
      "photo",
    );
  });
}

/* ---------- Adicionar em lote ---------- */

function setupBatch(list) {
  const screen = list.closest(".screen");
  const button = screen.querySelector("[data-batch-btn]");
  list.innerHTML = searchResults
    .map(
      (book) => `<li><label class="batch-item">
        <span class="book-thumb" style="--c1:${book.colors[0]};--c2:${book.colors[1]}" aria-hidden="true"></span>
        <span class="book-line"><span class="book-line-title">${book.title}</span><span class="book-line-meta">${book.author} · ${book.year}</span></span>
        <input type="checkbox" name="ja-li" value="${book.id}" ${book.checked ? "checked" : ""}>
        <span class="check" aria-hidden="true"><svg class="icon"><use href="#i-check"/></svg></span>
        <span class="sr-only">Já li</span>
      </label></li>`,
    )
    .join("");
  const update = () => {
    const count = list.querySelectorAll("input:checked").length;
    button.textContent = `Adicionar ${count} ${count === 1 ? "livro" : "livros"}`;
    button.disabled = count === 0;
  };
  list.addEventListener("change", update);
  update();
}

/* ---------- Montagem ---------- */

setupBookcase(document.querySelector('[data-shelf="books"]'), {
  interactive: true,
});
setupBookcase(document.querySelector('[data-shelf="books-static"]'), {
  interactive: false,
});
const staticSheet = document.querySelector("[data-static-detail]");
staticSheet.innerHTML = detailMarkup(books[0], "book", "detail-static-title");
setupFilms(document.querySelector('[data-shelf="films"]'));
setupAlbums(document.querySelector('[data-shelf="albums"]'));
setupPhotos(document.querySelector('[data-shelf="photos"]'));
setupBatch(document.querySelector("[data-batch]"));

// Modo Café (claro) e Vinho (escuro)
const raiz = document.documentElement;
const botoesModo = document.querySelectorAll("[data-mode]");
const mostrarModo = () =>
  botoesModo.forEach((botao) =>
    botao.setAttribute(
      "aria-pressed",
      String(botao.dataset.mode === raiz.dataset.theme),
    ),
  );
botoesModo.forEach((botao) =>
  botao.addEventListener("click", () => {
    raiz.dataset.theme = botao.dataset.mode;
    mostrarModo();
  }),
);
mostrarModo();
