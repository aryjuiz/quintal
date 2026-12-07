import Image from "next/image";
import { avatarTone, initials } from "lib/avatar";
import type { Reply } from "./Entry";
import styles from "./entry.module.css";

const TONE = { a: styles.toneA, b: styles.toneB, c: styles.toneC };

function ReplyFace({ reply }: { reply: Reply }) {
  if (reply.avatarUrl) {
    return (
      <Image
        className={styles.replyFace}
        src={reply.avatarUrl}
        alt=""
        width={28}
        height={28}
        sizes="28px"
      />
    );
  }
  const tone = reply.isViewer ? styles.viewer : TONE[avatarTone(reply.name)];
  return (
    <span
      className={`${styles.replyFace} ${styles.initials} ${tone}`}
      aria-hidden="true"
    >
      {initials(reply.name)}
    </span>
  );
}

/** As respostas penduradas numa linha fina à esquerda. Sem contagem. */
export function Thread({ replies }: { replies: Reply[] }) {
  return (
    <ul className={styles.thread} aria-label="Conversa">
      {replies.map((reply, index) => (
        <li key={index} className={styles.reply}>
          <ReplyFace reply={reply} />
          <p className={styles.replyText}>
            <span className={styles.replyName}>
              {reply.isViewer ? "Você" : reply.name}
            </span>{" "}
            {reply.text}
          </p>
        </li>
      ))}
    </ul>
  );
}
