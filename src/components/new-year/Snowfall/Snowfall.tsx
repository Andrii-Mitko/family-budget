import type { CSSProperties } from "react";
import styles from "./Snowfall.module.css";

const FLAKE_COUNT = 48;

// Псевдовипадкове число 0–1 за номером: сніжинки розкидані, але однакові щоразу
const scatter = (index: number, step: number): number => (index * step) % 1;

const FLAKES = Array.from({ length: FLAKE_COUNT }, (_, index) => {
  // Ближча сніжинка більша, яскравіша й падає швидше
  const depth = scatter(index + 1, 0.7548777);
  const duration = 20 - depth * 10;

  return {
    "--x": `${(scatter(index + 1, 0.618034) * 100).toFixed(1)}%`,
    "--size": `${(5 + depth * 7).toFixed(1)}px`,
    "--opacity": (0.35 + depth * 0.45).toFixed(2),
    "--fall": `${duration.toFixed(1)}s`,
    // Від'ємна затримка: сніг уже йде, коли сторінка відкрилася
    "--delay": `${(-duration * scatter(index + 1, 0.5698403)).toFixed(1)}s`,
    "--sway": `${(3 + scatter(index + 1, 0.381966) * 3).toFixed(1)}s`,
  } as CSSProperties;
});

// Сніг поверх сторінки. Лише CSS: без скриптів і без перемальовування сторінки
export default function Snowfall() {
  return (
    <div className={styles.snow} aria-hidden="true">
      {FLAKES.map((style, index) => (
        <span key={index} className={styles.flake} style={style} />
      ))}
    </div>
  );
}
