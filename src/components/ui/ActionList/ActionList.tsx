import type { ReactNode } from "react";
import styles from "./ActionList.module.css";

type ActionListProps = {
  label?: string;
  children: ReactNode;
};

// Картка-список рядків ActionRow, як у застосунку на головній і в меню
export default function ActionList({ label, children }: ActionListProps) {
  return (
    <ul className={styles.list} aria-label={label}>
      {children}
    </ul>
  );
}
