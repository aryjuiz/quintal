import { CaretRightIcon } from "@phosphor-icons/react/ssr";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { DiaryStyleForm } from "components/profile/DiaryStyleForm";
import { Perfil } from "components/profile/Perfil";
import { ProfileForm } from "components/profile/ProfileForm";
import { SignOutButton } from "components/profile/SignOutButton";
import { ThemePicker } from "components/profile/ThemePicker";
import perfil from "components/profile/perfil.module.css";
import styles from "components/profile/profile.module.css";
import { parseTheme, THEME_COOKIE } from "lib/theme";
import { findAgora } from "models/agora";
import { findDiaryStyle } from "models/diary-style";
import { findProfile } from "models/profile";
import { requireConsentedViewer } from "models/session";

export const metadata: Metadata = { title: "Eu · Quintal" };

export default async function ProfilePage() {
  const viewer = await requireConsentedViewer();
  const [profile, style, agora] = await Promise.all([
    findProfile(viewer),
    findDiaryStyle(viewer, viewer.id),
    findAgora(viewer),
  ]);
  const theme = parseTheme((await cookies()).get(THEME_COOKIE)?.value);

  return (
    <main>
      <Perfil
        pessoa={{ id: viewer.id, ...profile }}
        estilo={style}
        agora={agora}
        editar
      >
        <nav aria-label="Seus caminhos">
          <ul className={perfil.caminhos}>
            <li>
              <Link href="/diario">Seu diário</Link>
            </li>
            <li>
              <Link href="/circulo">Círculo</Link>
            </li>
          </ul>
        </nav>

        <section
          className={perfil.secao}
          id="editar"
          aria-labelledby="editar-perfil"
        >
          <h2 className={perfil.secaoTitulo} id="editar-perfil">
            Editar perfil
          </h2>
          <ProfileForm profile={profile} />
        </section>

        <section className={perfil.secao} aria-labelledby="seu-diario">
          <h2 className={perfil.secaoTitulo} id="seu-diario">
            Seu diário
          </h2>
          <DiaryStyleForm estilo={style} />
        </section>

        <section className={perfil.secao} aria-labelledby="modo">
          <h2 className={perfil.secaoTitulo} id="modo">
            Modo
          </h2>
          <ThemePicker current={theme} />
        </section>

        <section className={perfil.secao} aria-labelledby="conta">
          <h2 className={perfil.secaoTitulo} id="conta">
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
      </Perfil>
    </main>
  );
}
