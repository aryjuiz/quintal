"use client";

import { CopyIcon, PlusIcon } from "@phosphor-icons/react/ssr";
import { useState } from "react";
import { createInviteAction } from "app/(conta)/conta/invite-actions";
import form from "components/form.module.css";
import styles from "./passkeys.module.css";

/**
 * Gera um convite e mostra o link uma vez, com Copiar. Mande por onde quiser:
 * o Quintal não manda e-mail de convite (o domínio ainda não está pronto).
 */
export function NewInvite() {
  const [link, setLink] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  async function generate() {
    setBusy(true);
    setError(null);
    setCopied(false);
    try {
      const result = await createInviteAction();
      if (result.ok) {
        setLink(`${window.location.origin}/convite/${result.token}`);
      } else setError(result.message);
    } catch {
      setError("Não deu para gerar o convite. Tente de novo.");
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className={form.form}>
      {link && (
        <div className={form.field}>
          <label className={form.label} htmlFor="convite-link">
            Link do convite
          </label>
          <input
            className={form.input}
            id="convite-link"
            type="text"
            value={link}
            readOnly
            onFocus={(event) => event.currentTarget.select()}
            aria-describedby="convite-aviso"
          />
          <p className={styles.created} id="convite-aviso" role="status">
            {copied
              ? "Link copiado. Ele aparece só agora, vale por 7 dias e abre uma conta."
              : "Este link aparece só agora. Vale por 7 dias e abre uma conta."}
          </p>
          <button className={styles.create} type="button" onClick={copy}>
            <CopyIcon size={20} aria-hidden="true" />
            Copiar link
          </button>
        </div>
      )}
      {error && (
        <p className={form.error} role="alert">
          {error}
        </p>
      )}
      <button
        className={styles.create}
        type="button"
        onClick={generate}
        disabled={busy}
      >
        <PlusIcon size={20} aria-hidden="true" />
        {link ? "Gerar outro convite" : "Gerar convite"}
      </button>
    </div>
  );
}
