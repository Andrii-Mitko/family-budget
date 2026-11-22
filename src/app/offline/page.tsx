import Link from "next/link";
import styles from "./page.module.css";

export default function OfflinePage() {
  return (
    <main className={styles.main}>
      <div className={styles.card}>
        <span className={styles.icon} aria-hidden="true">
          <svg
            width="48"
            height="48"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M3 9a15 15 0 0 1 18 0" />
            <path d="M6 12a10 10 0 0 1 12 0" />
            <path d="M9.5 15.5a5 5 0 0 1 5 0" />
            <path d="M12 20h.01" />
            <path d="m3 3 18 18" />
          </svg>
        </span>

        <h1>Немає підключення</h1>

        <p>
          Перевірте підключення до інтернету та спробуйте відкрити Family Budget
          ще раз.
        </p>

        <Link href="/" className={styles.button}>
          Спробувати ще раз
        </Link>
      </div>
    </main>
  );
}
