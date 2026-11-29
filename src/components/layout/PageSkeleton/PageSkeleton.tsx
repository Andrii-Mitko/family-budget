import { getTranslations } from "next-intl/server";
import Skeleton from "@/components/ui/Skeleton/Skeleton";
import styles from "./PageSkeleton.module.css";

type PageSkeletonProps = {
  blocks?: number;
};

export default async function PageSkeleton({ blocks = 4 }: PageSkeletonProps) {
  const t = await getTranslations("common");

  return (
    <main
      className={styles.main}
      role="status"
      aria-busy="true"
      aria-label={t("loading")}
    >
      <div className="container">
        <div className={styles.header}>
          <Skeleton className={styles.logo} />
          <Skeleton className={styles.round} />
        </div>

        <Skeleton className={styles.title} />

        <div className={styles.grid}>
          {Array.from({ length: blocks }, (_, index) => (
            <Skeleton key={index} className={styles.block} />
          ))}
        </div>
      </div>
    </main>
  );
}
