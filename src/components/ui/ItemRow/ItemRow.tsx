import type { ReactNode } from "react";
import styles from "./ItemRow.module.css";

type ItemRowProps = {
  title: string;
  meta?: string;
  muted?: boolean;
  children?: ReactNode;
};

export default function ItemRow({
  title,
  meta,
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
      </div>

      {children && <div className={styles.actions}>{children}</div>}
    </li>
  );
}
