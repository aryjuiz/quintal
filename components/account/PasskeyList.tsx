"use client";

import { TrashIcon } from "@phosphor-icons/react/ssr";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "lib/auth-client";
import form from "components/form.module.css";
import styles from "./passkeys.module.css";

export type PasskeyItem = { id: string; name: string; created: string };

/**
 * As passkeys da pessoa, com nome e data. Apagar pede confirmação na própria
 * linha; o e-mail continua sendo o caminho de volta.
 */
export function PasskeyList({ passkeys }: { passkeys: PasskeyItem[] }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function remove(id: string) {
    setBusy(true);
    setFailed(false);
    try {
      const { error } = await authClient.passkey.deletePasskey({ id });
      if (error) setFailed(true);
      else {
        setConfirming(null);
        router.refresh();
      }
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  if (passkeys.length === 0) {
    return <p className={styles.empty}>Nenhuma passkey ainda.</p>;
  }

  return (
    <>
      <ul className={styles.list}>
        {passkeys.map((passkey) => (
          <li className={styles.item} key={passkey.id}>
            <div className={styles.about}>
              <p className={styles.name}>{passkey.name}</p>
              <p className={styles.date}>{`Criada em ${passkey.created}`}</p>
            </div>
            {confirming === passkey.id ? (
              <div className={styles.confirm} role="group">
                <p className={styles.question}>
                  Apagar esta passkey? Você ainda entra pelo link do e-mail.
                </p>
                <button
                  className={styles.remove}
                  type="button"
                  disabled={busy}
                  onClick={() => remove(passkey.id)}
                >
                  Apagar
                </button>
                <button
                  className={form.textButton}
                  type="button"
                  onClick={() => setConfirming(null)}
                >
                  Manter
                </button>
              </div>
            ) : (
              <button
                className={styles.icon}
                type="button"
                aria-label={`Apagar a passkey ${passkey.name}`}
                onClick={() => {
                  setFailed(false);
                  setConfirming(passkey.id);
                }}
              >
                <TrashIcon size={20} aria-hidden="true" />
              </button>
            )}
          </li>
        ))}
      </ul>
      {failed && (
        <p className={form.error} role="alert">
          Não deu para apagar a passkey. Tente de novo.
        </p>
      )}
    </>
  );
}
