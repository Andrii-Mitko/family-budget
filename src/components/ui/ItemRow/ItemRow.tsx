import type { ReactNode } from "react";
import { MessageSquare } from "lucide-react";
import styles from "./ItemRow.module.css";

type ItemRowProps = {
  title: string;
  meta?: string;
  // Необов’язковий коментар другим рядком
  comment?: string | null;
  muted?: boolean;
  children?: ReactNode;
};

export default function ItemRow({
  title,
  meta,
  comment,
  muted = false,
  children,
}: ItemRowProps) {
  return (
    <li className={styles.row}>
      <div className={styles.info}>
        <span
          className={muted ? `${styles.title} ${styles.muted}` : styles.title}
        >
          {title}
        </span>
        {meta && <span className={styles.meta}>{meta}</span>}
        {comment && (
          <span className={styles.comment} title={comment}>
            <MessageSquare
              size={14}
              className={styles.commentIcon}
              aria-hidden="true"
            />
            <span className={styles.commentText}>{comment}</span>
          </span>
        )}
      </div>

      {children && <div className={styles.actions}>{children}</div>}
    </li>
  );
}
