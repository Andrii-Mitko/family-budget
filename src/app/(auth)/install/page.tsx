import type { Metadata } from "next";
import Link from "next/link";
import InstallButton from "@/components/install/InstallButton/InstallButton";
import styles from "@/app/layout.module.css";

export const metadata: Metadata = { title: "Встановлення — Family Budget" };

export default function InstallPage() {
  return (
    <>
      <h1 className={styles.title}>Встановити застосунок</h1>

      <p className={styles.text}>
        Іконка з’явиться на головному екрані, а застосунок відкриватиметься на
        весь екран.
      </p>

      <InstallButton />

      <ol className={styles.steps}>
        <li>
          <strong>Android (Chrome):</strong> меню ⋮ → «Встановити застосунок».
        </li>
        <li>
          <strong>iPhone (Safari):</strong> «Поділитися» → «На початковий екран»
          → «Додати».
        </li>
        <li>
          Не відкривайте посилання з Telegram чи Viber: спершу оберіть «Відкрити
          в браузері».
        </li>
      </ol>

      <p className={styles.footer}>
        <Link href="/login" className={styles.link}>
          Перейти до входу
        </Link>
      </p>
    </>
  );
}
