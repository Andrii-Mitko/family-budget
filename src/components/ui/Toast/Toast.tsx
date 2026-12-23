import styles from "./Toast.module.css";

type ToastProps = {
  message: string | null;
};

// Область role="status" є завжди, щоб читачі екрана озвучили нове повідомлення
export default function Toast({ message }: ToastProps) {
  return (
    <div className={styles.region} role="status" aria-live="polite">
      {message && <p className={styles.toast}>{message}</p>}
    </div>
  );
}
