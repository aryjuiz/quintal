import { CaretRightIcon } from "@phosphor-icons/react/ssr";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { DiaryStyleForm } from "components/profile/DiaryStyleForm";
import { Avatar } from "components/profile/Avatar";
import { ProfileForm } from "components/profile/ProfileForm";
import { SignOutButton } from "components/profile/SignOutButton";
import { ThemePicker } from "components/profile/ThemePicker";
import styles from "components/profile/profile.module.css";
import { parseTheme, THEME_COOKIE } from "lib/theme";
import { findDiaryStyle } from "models/diary-style";
import { findProfile } from "models/profile";
import { requireConsentedViewer } from "models/session";

export const metadata: Metadata = { title: "Eu · Quintal" };

export default async function ProfilePage() {
  const viewer = await requireConsentedViewer();
  const profile = await findProfile(viewer);
  const style = await findDiaryStyle(viewer, viewer.id);
  const theme = parseTheme((await cookies()).get(THEME_COOKIE)?.value);

  return (
    <main className={styles.page}>
      <section className={styles.head} aria-labelledby="perfil-nome">
        <Avatar id={viewer.id} name={profile.name} size="lg" />
        <h1 className={styles.name} id="perfil-nome">
          {profile.name}
        </h1>
        <p className={styles.diaryTitle}>
          {profile.diaryTitle ?? "Meu diário"}
        </p>
        {profile.bio && <p className={styles.bioText}>{profile.bio}</p>}
      </section>

      <section className={styles.section} aria-labelledby="editar-perfil">
        <h2 className={styles.sectionTitle} id="editar-perfil">
          Editar perfil
        </h2>
        <div className={styles.card}>
          <ProfileForm profile={profile} />
        </div>
      </section>

      <section className={styles.section} aria-labelledby="seu-diario">
        <h2 className={styles.sectionTitle} id="seu-diario">
          Seu diário
        </h2>
        <div className={styles.card}>
          <DiaryStyleForm estilo={style} />
        </div>
      </section>

      <section className={styles.section} aria-labelledby="modo">
        <h2 className={styles.sectionTitle} id="modo">
          Modo
        </h2>
        <ThemePicker current={theme} />
      </section>

      <section className={styles.section} aria-labelledby="conta">
        <h2 className={styles.sectionTitle} id="conta">
          Conta
        </h2>
        <ul className={styles.links}>
          <li>
            <Link href="/conta">
              Exportar meus dados
              <CaretRightIcon size={18} aria-hidden="true" />
            </Link>
          </li>
          <li>
            <Link href="/conta#excluir">
              Excluir minha conta
              <CaretRightIcon size={18} aria-hidden="true" />
            </Link>
          </li>
          <li>
            <SignOutButton />
          </li>
        </ul>
      </section>
    </main>
  );
}
