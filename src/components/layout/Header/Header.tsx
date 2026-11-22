import Link from "next/link";
import LogoutButton from "@/components/forms/LogoutButton/LogoutButton";
import { TIME_ZONE, getTodayIso } from "@/lib/format";
import styles from "./Header.module.css";

type HeaderProps = {
  displayName: string;
};

export default function Header({ displayName }: HeaderProps) {
  const today = new Intl.DateTimeFormat("uk-UA", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: TIME_ZONE,
  }).format(new Date());

  return (
    <header className={styles.header}>
      <div className={styles.brand}>
        <Link href="/" className={styles.logo}>
          <span className={styles.logoMark} aria-hidden="true">
            F
          </span>

          <span>
            Family <span className={styles.logoAccent}>Budget</span>
          </span>
        </Link>

        <time className={styles.date} dateTime={getTodayIso()}>
          {today}
        </time>
      </div>

      <div className={styles.user}>
        <div className={styles.userInfo}>
          <span className={styles.userAvatar} aria-hidden="true">
            {displayName.trim().charAt(0).toUpperCase()}
          </span>

          <span className={styles.userName}>{displayName}</span>
        </div>

        <LogoutButton />
      </div>
    </header>
  );
}
