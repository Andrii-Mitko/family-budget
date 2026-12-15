import type { ReactNode } from "react";
import styles from "./RowList.module.css";

type RowListProps = {
  children: ReactNode;
};

// Список рядків у картці з тонкими лініями між ними
export default function RowList({ children }: RowListProps) {
  return <ul className={styles.list}>{children}</ul>;
}
