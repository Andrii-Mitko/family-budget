import type { ReactNode } from "react";
import styles from "./Disclosure.module.css";

type DisclosureProps = {
  summary: ReactNode;
  children: ReactNode;
  defaultOpen?: boolean;
};

export default function Disclosure({
  summary,
  children,
  defaultOpen = false,
}: DisclosureProps) {
  return (
    <details className={styles.disclosure} open={defaultOpen}>
      <summary className={styles.summary}>{summary}</summary>

      <div className={styles.content}>{children}</div>
    </details>
  );
}
