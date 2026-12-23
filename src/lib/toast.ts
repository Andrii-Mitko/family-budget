// Одне коротке повідомлення на всю сторінку («Додано», «Збережено»).
// Сховище поза React: показати можна звідки завгодно, навіть з компонента,
// який зараз зникне (наприклад, рядок витрати після зміни дати)
type Listener = () => void;

const listeners = new Set<Listener>();
let current: string | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;

const notify = (): void => {
  listeners.forEach((listener) => listener());
};

export function showToast(message: string, duration = 3000): void {
  current = message;
  notify();

  clearTimeout(timer);
  timer = setTimeout(() => {
    current = null;
    notify();
  }, duration);
}

export function subscribeToast(listener: Listener): () => void {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

export const getToast = (): string | null => current;
