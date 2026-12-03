import type { Metadata } from "next";
import Link from "next/link";
import { CONSENT_VERSION } from "models/consent";
import styles from "../publico.module.css";

export const metadata: Metadata = { title: "Termos de uso · Quintal" };

export default function TermsPage() {
  return (
    <main className={styles.legal}>
      <article className={styles.article}>
        <p className={styles.meta}>
          <Link href="/">Quintal</Link> · Versão {CONSENT_VERSION}
        </p>
        <h1>Termos de uso</h1>
        <p>
          Estes são os combinados para usar o Quintal. São poucos e diretos.
        </p>

        <h2>Quem pode usar</h2>
        <p>O Quintal é só para quem tem 18 anos ou mais.</p>

        <h2>Tudo é privado por padrão</h2>
        <p>
          Tudo o que você escreve nasce visível só para você. Só você decide
          dividir uma página, e com quem. O que você publica e com quem divide é
          responsabilidade sua.
        </p>

        <h2>Sem anúncios, sem venda de dados</h2>
        <p>
          O Quintal não mostra anúncios e não vende nem empresta os seus dados.
          Os detalhes estão na{" "}
          <Link href="/privacidade">Política de privacidade</Link>.
        </p>

        <h2>Seus dados são seus</h2>
        <p>
          Você pode exportar tudo o que escreveu e excluir a sua conta a
          qualquer momento.
        </p>

        <h2>Um projeto pessoal</h2>
        <p>
          O Quintal é feito e mantido por uma pessoa, sem fins comerciais. Ele é
          cuidado com carinho, mas não há garantia de que fique sempre no ar nem
          de que exista para sempre.
        </p>
      </article>
    </main>
  );
}
