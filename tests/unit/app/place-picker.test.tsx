import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { PlacePicker } from "components/composer/PlacePicker";
import type { Place } from "lib/place";

const place: Place = {
  id: "5b0d2c1e-8a41-4f7e-9c33-2f1d6a8b7e90",
  precision: "point",
  name: "Café Girondino",
  district: "Centro",
  city: "Belo Horizonte",
  state: "Minas Gerais",
  countryCode: "BR",
};

const render = (props: Partial<Parameters<typeof PlacePicker>[0]> = {}) =>
  renderToString(
    createElement(PlacePicker, {
      place: null,
      onChange: () => {},
      open: false,
      onOpenChange: () => {},
      ...props,
    }),
  );

test("without a place: the button, an empty hidden field and a closed panel", () => {
  const html = render();
  expect(html).toContain('aria-label="Lugar"');
  expect(html).toMatch(/name="place"[^>]*value=""|value=""[^>]*name="place"/);
  expect(html).not.toContain("Tirar o lugar");
  expect(html).toMatch(/aria-label="Lugar do momento" hidden/);
});

test("with a place: the chip says the label and the field carries only the id", () => {
  const html = render({ place });
  expect(html).toContain("Café Girondino, Belo Horizonte");
  expect(html).toContain('aria-label="Tirar o lugar"');
  expect(html).toContain("{&quot;placeId&quot;:&quot;" + place.id + "&quot;}");
  expect(html).not.toContain("lat");
});

test("the panel: three precisions with a real legend, City checked by default, a live region and the credit", () => {
  const html = render({ open: true });
  expect(html).toContain("<legend");
  for (const label of ["Cidade", "Bairro", "Ponto"]) {
    expect(html).toContain(label);
  }
  expect(html.match(/type="radio"/g)).toHaveLength(3);
  expect(html).toMatch(/value="city" checked|checked=""[^>]*value="city"/);
  expect(html).toContain('role="status"');
  expect(html).toContain("Buscar lugar");
  expect(html).toContain("Dados ©");
  expect(html).toContain('href="https://www.openstreetmap.org/copyright"');
  expect(html).toContain("colaboradores do OpenStreetMap");
});

test("editing a moment with a district place opens on that precision", () => {
  const html = render({ place: { ...place, precision: "district" } });
  expect(html).toMatch(
    /value="district" checked|checked=""[^>]*value="district"/,
  );
});

test("nothing asks for the device location", () => {
  expect(render({ open: true })).not.toMatch(/minha localização|geolocation/i);
});
