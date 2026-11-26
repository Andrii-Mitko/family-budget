import Link from "next/link";
import Image from "next/image";
import { Settings } from "lucide-react";
import { TIME_ZONE, getTodayIso } from "@/lib/format";
import styles from "./Header.module.css";
import Avatar from "@/components/ui/Avatar/Avatar";
import { getCurrentUser } from "@/lib/session";

type HeaderProps = {
  avatarUrl?: string | null;
  displayName: string;
  // Нові заявки на вступ, показуємо бейдж на шестерні
  pendingCount?: number;
};

export default async function Header({
  displayName,
  pendingCount = 0,
}: HeaderProps) {
  const user = await getCurrentUser();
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
          <Image
            className={styles.logoImage}
            src="/favicon.svg"
            alt=""
            width={32}
            height={32}
            priority
          />

          <span>
            Family <span className={styles.logoAccent}>Budget</span>
          </span>
        </Link>

        <time className={styles.date} dateTime={getTodayIso()}>
          {today}
        </time>
      </div>

      <Link href="/profile" className={styles.profile} aria-label="Профіль">
        <Avatar name={displayName} src={user?.avatar} />
        <span className={styles.userName}>{displayName}</span>
      </Link>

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
