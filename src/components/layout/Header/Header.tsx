import Link from "next/link";
import styles from "./Header.module.css";

const TIME_ZONE = "Europe/Kyiv";

export default function Header() {
  const now = new Date();

  const today = new Intl.DateTimeFormat("uk-UA", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: TIME_ZONE,
  }).format(now);

  // en-CA повертає формат YYYY-MM-DD для атрибута dateTime
  const isoDate = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
  }).format(now);

  return (
    <header className={styles.header}>
      <Link href="/" className={styles.logo}>
        Family Budget
      </Link>

      <time className={styles.date} dateTime={isoDate}>
        {today}
      </time>
    </header>
  );
}
