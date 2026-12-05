import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SignInForm } from "components/auth/SignInForm";
import { getViewer } from "models/session";
import formStyles from "components/form.module.css";
import styles from "../publico.module.css";

export const metadata: Metadata = { title: "Entrar · Quintal" };

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{
    erro?: string | string[];
    aviso?: string | string[];
  }>;
}) {
  if (await getViewer()) redirect("/diario");
  const { erro, aviso } = await searchParams;

  return (
    <main className={styles.main}>
      <section className={styles.card} aria-labelledby="entrar-titulo">
        <p className={styles.wordmark} translate="no">
          Quintal
        </p>
        <h1 className={styles.title} id="entrar-titulo">
          Entrar no Quintal
        </h1>
        {erro === "link-invalido" && (
          <p className={formStyles.error} role="alert">
            Esse link expirou ou já foi usado. Peça um novo.
          </p>
        )}
        {aviso === "exclusao-agendada" && (
          <p className={styles.notice} role="status">
            Pedido recebido. Sua conta será excluída em 7 dias, e mandamos um
            e-mail com a data. Se mudar de ideia, é só entrar de novo e tocar em
            Cancelar exclusão.
          </p>
        )}
        <SignInForm />
        <p className={styles.footer}>
          <Link href="/privacidade">Privacidade</Link>
          <Link href="/termos">Termos de uso</Link>
        </p>
      </section>
    </main>
  );
}
