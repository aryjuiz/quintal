import { detectShortcut } from "lib/shortcuts";

test("recognizes a shortcut on the last line only", () => {
  expect(detectShortcut("Hoje fiz pão\n/música")).toEqual({
    shortcut: "musica",
    text: "Hoje fiz pão",
  });
  expect(detectShortcut("/musica")).toEqual({ shortcut: "musica", text: "" });
  expect(detectShortcut("Ontem\n/data")).toEqual({
    shortcut: "data",
    text: "Ontem",
  });
  expect(detectShortcut("falei /música no meio")).toBeNull();
  expect(detectShortcut("/filme")).toBeNull();
});
