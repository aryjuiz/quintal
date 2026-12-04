import { createElement } from "react";
import { renderToString } from "react-dom/server";
import ErrorPage from "app/error";

test("the error page speaks Portuguese and leaks nothing from the error", () => {
  const error = Object.assign(new Error("falha com maria@exemplo.com"), {
    digest: "digest-12345",
  });
  const html = renderToString(
    createElement(ErrorPage, { error, retry: () => {} }),
  );
  expect(html).toContain("Algo deu errado.");
  expect(html).toContain("Tentar de novo");
  expect(html).not.toContain("maria@exemplo.com");
  expect(html).not.toContain("falha com");
  expect(html).not.toContain("digest-12345");
});
