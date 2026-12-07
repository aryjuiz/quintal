import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { CONSENT_VERSION } from "models/consent";
import styles from "../publico.module.css";

export const metadata: Metadata = { title: "Privacidade · Quintal" };

export default async function PrivacyPage() {
  await connection(); // o contato vem do ambiente, a cada pedido
  const contact = process.env.PRIVACY_CONTACT_EMAIL;

  return (
    <main className={styles.legal}>
      <article className={styles.article}>
        <p className={styles.meta}>
          <Link href="/">Quintal</Link> · Versão {CONSENT_VERSION}
        </p>
        <h1>Política de privacidade</h1>
        <p>
          O Quintal é um diário. O que você escreve aqui é seu, nasce visível só
          para você e pode dizer muito sobre a sua vida. Por isso esta página
          explica, sem juridiquês, o que fazemos com os seus dados.
        </p>

        <h2>Quem cuida dos seus dados</h2>
        <p>
          O Quintal é um projeto pessoal, mantido por uma pessoa só. Ela decide
          como os dados são tratados e é também a encarregada pela proteção de
          dados.
        </p>
        <p>
          Encarregado de dados:{" "}
          {contact ? (
            <a href={`mailto:${contact}`}>{contact}</a>
          ) : (
            "o contato ainda não foi configurado."
          )}
        </p>

        <h2>O que guardamos</h2>
        <ul>
          <li>Seu e-mail, para enviar o link de entrada.</li>
          <li>
            O nome que você escolher, e, se quiser, título do diário e bio.
          </li>
          <li>
            O que você escreve, com a data que você der e com quem decidiu
            dividir.
          </li>
          <li>
            Os consentimentos que você deu ou retirou, com data e versão, e um
            histórico de ações da conta (como exportar ou pedir exclusão), sem o
            conteúdo do que você escreveu.
          </li>
          <li>
            Dados técnicos da sessão (endereço IP e navegador), para manter você
            conectado e conter abusos.
          </li>
        </ul>

        <h2>Para que e com qual base legal</h2>
        <p>
          Usamos os dados só para o Quintal funcionar: mostrar o seu diário a
          você e a quem você escolher. Um diário pode conter dados sensíveis
          (como saúde, crenças ou vida íntima). Para eles, a base legal é o seu
          consentimento específico e destacado (Lei Geral de Proteção de Dados,
          art. 11, I), pedido separado dos Termos. Para o resto, a base é a
          execução do serviço que você pediu ao criar a conta.
        </p>
        <p>Não há anúncios e não vendemos dados.</p>

        <h2>Com quem os dados ficam</h2>
        <p>
          Para funcionar, o Quintal usa estes serviços: Vercel (hospedagem),
          Neon (banco de dados), Resend (envio de e-mails), Cloudflare (endereço
          e proteção do site) e GitHub (código). São empresas dos Estados
          Unidos; os dados do banco ficam em servidores em São Paulo. Ninguém
          além delas recebe os seus dados, e elas só os tratam para prestar
          esses serviços.
        </p>

        <h2>Por quanto tempo</h2>
        <p>
          Guardamos os dados enquanto a sua conta existir. Quando você pede a
          exclusão, apagamos tudo em até 7 dias. As cópias de segurança
          (backups) se renovam e somem em até 14 dias.
        </p>

        <h2>Seus direitos e como usá-los</h2>
        <p>
          A lei (art. 18) garante a você: saber se tratamos seus dados e
          acessá-los, corrigir o que estiver errado, levar seus dados para outro
          lugar, pedir a exclusão, saber com quem eles ficam e retirar o
          consentimento a qualquer momento.
        </p>
        <p>
          Você pode exportar tudo e excluir a conta em{" "}
          <Link href="/conta">/conta</Link>. Para qualquer outro pedido, escreva
          para o e-mail do encarregado acima.
        </p>

        <h2>Segurança e incidentes</h2>
        <p>
          A conexão é sempre cifrada, a entrada é só por link mágico de uso
          único e os registros técnicos não guardam o que você escreve. Se
          acontecer um incidente que possa trazer risco a você, avisamos você e
          a Autoridade Nacional de Proteção de Dados (ANPD) em até 3 dias úteis.
        </p>

        <h2>Mudanças nesta política</h2>
        <p>
          Se esta política mudar, avisamos dentro do Quintal. Quando a mudança
          tocar no que você autorizou, pedimos o seu consentimento de novo. Esta
          é a versão {CONSENT_VERSION}.
        </p>
      </article>
    </main>
  );
}
