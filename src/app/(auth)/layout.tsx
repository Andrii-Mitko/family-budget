import styles from "@/app/layout.module.css";

export default function AuthLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <main className={styles.main}>
      <div className={styles.card}>{children}</div>
    </main>
  );
}
