import { ANDROID_APP_URL } from "@/lib/site";
import styles from "./AndroidAppLink.module.css";

type AndroidAppLinkProps = {
  label: string;
  hint: string;
};

// Посилання на APK зі сторінки збірки Expo; відкривається в новій вкладці
export default function AndroidAppLink({ label, hint }: AndroidAppLinkProps) {
  return (
    <div className={styles.wrapper}>
      <a
        href={ANDROID_APP_URL}
        target="_blank"
        rel="noopener noreferrer"
        className={styles.link}
      >
        {label}
      </a>
      <p className={styles.hint}>{hint}</p>
    </div>
  );
}
