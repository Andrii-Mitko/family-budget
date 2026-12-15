import type { ReactNode } from "react";
import styles from "./Card.module.css";

type CardProps = {
  title?: string;
  description?: string;
  children: ReactNode;
};

// Картка з заголовком і підказкою, як секції на екранах застосунку
export default function Card({ title, description, children }: CardProps) {
  return (
    <section className={styles.card}>
      {(title || description) && (
        <div className={styles.head}>
          {title && <h2 className={styles.title}>{title}</h2>}
          {description && <p className={styles.description}>{description}</p>}
        </div>
      )}

      {children}
    </section>
  );
}
