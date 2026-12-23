// O lugar de um momento: quanto ele revela é escolha da pessoa. Cidade, bairro
// ou um ponto com nome (nunca um endereço com número).

export const PLACE_PRECISIONS = ["city", "district", "point"] as const;
export type PlacePrecision = (typeof PLACE_PRECISIONS)[number];

export const PRECISION_LABELS: Record<PlacePrecision, string> = {
  city: "Cidade",
  district: "Bairro",
  point: "Ponto",
};

export const DEFAULT_PLACE_PRECISION: PlacePrecision = "city";

export type Place = {
  id: string;
  precision: PlacePrecision;
  name: string;
  district: string | null;
  city: string | null;
  state: string | null;
  countryCode: string | null;
};

export function isPlacePrecision(value: unknown): value is PlacePrecision {
  return (PLACE_PRECISIONS as readonly unknown[]).includes(value);
}

/**
 * O nome que aparece: "Paraty"; "Lapa, Rio de Janeiro"; "Café Girondino,
 * Belo Horizonte". Uma cidade é só o nome (o estado é detalhe de busca); bairro
 * e ponto levam a cidade quando ela existe.
 */
export function placeLabel(place: Place): string {
  if (place.precision === "city" || !place.city || place.city === place.name) {
    return place.name;
  }
  return `${place.name}, ${place.city}`;
}

/**
 * A segunda linha de um resultado de busca: o que o nome sozinho não diz.
 * Nome e detalhe juntos são o que a pessoa lê para distinguir dois lugares.
 */
export function placeDetail(
  place: Pick<Place, "precision" | "name" | "district" | "city" | "state">,
): string {
  const parts =
    place.precision === "point"
      ? [place.district, place.city, place.state]
      : [place.precision === "district" ? place.city : null, place.state];
  return parts
    .filter(
      (part, i) => part && part !== place.name && parts.indexOf(part) === i,
    )
    .join(", ");
}
