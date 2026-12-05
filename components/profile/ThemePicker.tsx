import { DesktopIcon, MoonIcon, SunIcon } from "@phosphor-icons/react/ssr";
import { setThemeAction } from "app/(app)/eu/actions";
import type { ThemeChoice } from "lib/theme";
import styles from "./profile.module.css";

const OPTIONS: {
  value: ThemeChoice;
  label: string;
  Icon: typeof SunIcon;
}[] = [
  { value: "light", label: "Claro", Icon: SunIcon },
  { value: "dark", label: "Escuro", Icon: MoonIcon },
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
