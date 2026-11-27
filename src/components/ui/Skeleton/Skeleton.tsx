import styles from "./Skeleton.module.css";

type SkeletonProps = {
  height?: string;
  width?: string;
};

export function Skeleton({ height = "1rem", width = "100%" }: SkeletonProps) {
  return (
    <div
      className={styles.skeleton}
      style={{ height, width }}
      aria-hidden="true"
    />
  );
}
