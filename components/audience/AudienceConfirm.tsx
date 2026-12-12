"use client";

import { useRef } from "react";
import { useDialog } from "components/comodos/useDialog";
import { Avatar } from "components/profile/Avatar";
import { audienceSentence, type Audience } from "lib/audience";
import type { Person } from "models/circle";
import styles from "./audience.module.css";

/**
 * Pergunta antes de abrir um momento para mais gente: a frase, quem vai ler
 * e dois botões. Sem timer; Esc e "Voltar" desistem e o foco volta a quem
 * abriu (o Guardar).
 */
export function AudienceConfirm({
  audience,
  members,
  onConfirm,
  onCancel,
}: {
  audience: Audience;
  members: Person[];
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useDialog(ref, onCancel);
  return (
    <>
      <div className={styles.scrim} onClick={onCancel} aria-hidden="true" />
      <div
        ref={ref}
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="plateia-confirma"
      >
        <p className={styles.dialogTitle} id="plateia-confirma">
          {audienceSentence(audience, members)}
        </p>
        {audience === "quintal" ? (
          <p className={styles.everyone}>Todo mundo com conta no Quintal</p>
        ) : (
          members.length > 0 && (
            <ul className={styles.faces}>
              {members.map((person) => (
                <li key={person.id}>
                  <Avatar id={person.id} name={person.name} />
                  {person.name}
                </li>
              ))}
            </ul>
          )
        )}
        <div className={styles.actions}>
          <button
            className={styles.back}
            type="button"
            onClick={onCancel}
            data-autofocus
          >
            Voltar
          </button>
          <button className={styles.share} type="button" onClick={onConfirm}>
            Dividir
          </button>
        </div>
      </div>
    </>
  );
}
