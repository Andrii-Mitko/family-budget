import Link from "next/link";
import { Settings } from "lucide-react";
import LogoutButton from "@/components/forms/LogoutButton/LogoutButton";
import { TIME_ZONE, getTodayIso } from "@/lib/format";
import styles from "./Header.module.css";

type HeaderProps = {
  displayName: string;
  // Нові заявки на вступ, показуємо бейдж на шестерні
  pendingCount?: number;
};

export default function Header({ displayName, pendingCount = 0 }: HeaderProps) {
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

      <Link
        href="/settings"
        className={styles.settings}
        aria-label={
          pendingCount > 0
            ? `Налаштування, нових заявок: ${pendingCount}`
            : "Налаштування"
        }
      >
        <Settings
          className={styles.settingsIcon}
          size={22}
          aria-hidden="true"
        />

        {pendingCount > 0 && (
          <span className={styles.badge} aria-hidden="true">
            {pendingCount}
          </span>
        )}
      </Link>
    </header>
  );
}
