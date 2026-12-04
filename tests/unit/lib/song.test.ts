import { manualSong } from "lib/song";
import { parseSongSnapshot } from "models/music";

test("a song written by hand keeps title, artist and an optional link", () => {
  const result = manualSong({
    title: " Trem das Cores ",
    artist: "Caetano Veloso",
    link: "",
  });
  expect(result).toEqual({
    song: {
      provider: "manual",
      providerId: null,
      title: "Trem das Cores",
      artist: "Caetano Veloso",
      album: null,
      artworkUrl: null,
      url: null,
    },
  });
  const linked = manualSong({
    title: "Trem das Cores",
    artist: "Caetano Veloso",
    link: " https://open.spotify.com/track/1 ",
  });
  expect("song" in linked && linked.song.url).toBe(
    "https://open.spotify.com/track/1",
  );
});

test("what the picker accepts, the server accepts too", () => {
  const result = manualSong({
    title: "Águas de Março",
    artist: "Elis & Tom",
    link: "https://youtu.be/x",
  });
  if (!("song" in result)) throw new Error(result.error);
  expect(parseSongSnapshot(result.song)).toEqual(result.song);
});

test("explains what is missing or refused, in Portuguese", () => {
  expect(manualSong({ title: " ", artist: "x", link: "" })).toEqual({
    error: "Escreva o nome da música.",
  });
  expect(manualSong({ title: "x", artist: "", link: "" })).toEqual({
    error: "Escreva quem canta.",
  });
  expect(manualSong({ title: "x".repeat(201), artist: "x", link: "" })).toEqual(
    { error: "Use até 200 caracteres no nome e em quem canta." },
  );
  expect(
    manualSong({ title: "x", artist: "x", link: "https://evil.example/x" }),
  ).toEqual({
    error:
      "Esse link não é de um serviço de música conhecido. Cole um do Apple Music, Deezer, Spotify ou YouTube, ou deixe em branco.",
  });
});
