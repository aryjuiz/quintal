import {
  GlobeHemisphereWestIcon,
  LockIcon,
  UsersThreeIcon,
} from "@phosphor-icons/react/ssr";
import type { Audience } from "lib/audience";

const ICONS = {
  private: LockIcon,
  circle: UsersThreeIcon,
  quintal: GlobeHemisphereWestIcon,
} as const;

/** O ícone de cada plateia, o mesmo na pílula, na lista e no selo. */
export function AudienceIcon({
  audience,
  size = 18,
  weight = "regular",
}: {
  audience: Audience;
  size?: number;
  weight?: "regular" | "bold";
}) {
  const Icon = ICONS[audience];
  return <Icon size={size} weight={weight} aria-hidden="true" />;
}
