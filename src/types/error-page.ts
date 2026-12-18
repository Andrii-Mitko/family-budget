// Пропси error.tsx і global-error.tsx у Next.js 16
export type ErrorPageProps = {
  error: unknown;
  retry: () => void;
};
