import { CoffeeIcon, DesktopIcon, WineIcon } from "@phosphor-icons/react/ssr";
import { setThemeAction } from "app/(app)/eu/actions";
import type { ThemeChoice } from "lib/theme";
import styles from "./profile.module.css";

const OPTIONS: {
  value: ThemeChoice;
  label: string;
  Icon: typeof CoffeeIcon;
}[] = [
  { value: "light", label: "Café", Icon: CoffeeIcon },
  { value: "dark", label: "Vinho", Icon: WineIcon },
  { value: "system", label: "Automático", Icon: DesktopIcon },
];

/** Um botão por modo; funciona sem script e o escolhido fica marcado. */
export function ThemePicker({ current }: { current: ThemeChoice }) {
  return (
    <form className={styles.modes} action={setThemeAction}>
      {OPTIONS.map(({ value, label, Icon }) => (
        <button
          key={value}
          className={styles.mode}
          type="submit"
          name="tema"
          value={value}
          aria-pressed={current === value}
        >
          <Icon size={20} aria-hidden="true" />
          {label}
        </button>
      ))}
    </form>
  );
}
