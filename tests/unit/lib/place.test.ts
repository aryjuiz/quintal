import { placeLabel, type Place } from "lib/place";

const base: Place = {
  id: "x",
  precision: "city",
  name: "Paraty",
  district: null,
  city: null,
  state: "Rio de Janeiro",
  countryCode: "BR",
};

test("a city is just its name; a district and a point carry the city", () => {
  expect(placeLabel(base)).toBe("Paraty");
  expect(
    placeLabel({
      ...base,
      precision: "district",
      name: "Lapa",
      city: "Rio de Janeiro",
    }),
  ).toBe("Lapa, Rio de Janeiro");
  expect(
    placeLabel({
      ...base,
      precision: "point",
      name: "Café Girondino",
      city: "Belo Horizonte",
    }),
  ).toBe("Café Girondino, Belo Horizonte");
});

test("without a city (or the same as the name) the label is the name", () => {
  expect(placeLabel({ ...base, precision: "point", name: "Praça" })).toBe(
    "Praça",
  );
  expect(placeLabel({ ...base, precision: "point", city: "Paraty" })).toBe(
    "Paraty",
  );
});
