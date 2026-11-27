import { Skeleton } from "@/components/ui/Skeleton/Skeleton";
import styles from "./PageSkeleton.module.css";

export function PageSkeleton() {
  return (
    <div className={styles.wrapper} role="status" aria-label="Завантаження">
      <Skeleton height="6rem" />
      <Skeleton height="3.5rem" />
      <Skeleton height="3.5rem" />
      <Skeleton height="3.5rem" />
    </div>
  );
}
