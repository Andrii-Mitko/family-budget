import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import type { ReactNode } from "react";
import styles from "./PageHeader.module.css";

type PageHeaderProps = {
  title: string;
  // Посилання назад, як стрілка в шапці застосунку
  back?: { href: string; label: string };
  // Елемент праворуч від заголовка, наприклад аватар
  aside?: ReactNode;
};

// Шапка сторінки як у мобільному застосунку: великий заголовок, за потреби — «назад»
export default function PageHeader({ title, back, aside }: PageHeaderProps) {
  return (
    <header className={styles.header}>
      {back && (
        <Link href={back.href} className={styles.back}>
          <ChevronLeft size={20} aria-hidden="true" />
          {back.label}
        </Link>
      )}

      <div className={styles.row}>
        <h1 className={styles.title}>{title}</h1>
        {aside}
      </div>
    </header>
  );
}
