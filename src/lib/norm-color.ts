type Rgb = [red: number, green: number, blue: number];

// Частка витраченої норми → колір; між точками він змінюється плавно
const STOPS: [share: number, color: Rgb][] = [
  // Зелений: безпечно
  [0.12, [34, 197, 94]],
  // Жовто-зелений
  [0.24, [163, 217, 45]],
  // Жовтий: норма наближається
  [0.6, [250, 204, 21]],
  // Помаранчевий: близько до перевищення
  [0.85, [249, 115, 22]],
  // Червоний: норму досягнуто
  [1, [239, 53, 53]],
];

// Бордовий: норму перевищено
const OVER: Rgb = [157, 18, 57];

const toCss = (color: Rgb): string => `rgb(${color.join(", ")})`;

// Колір смужки денної норми. Копійки понад норму перевищенням не вважаємо
export function getNormColor(spent: number, norm: number): string {
  if (Math.round(spent) > Math.round(norm)) {
    return toCss(OVER);
  }

  const share = norm > 0 ? spent / norm : 0;
  const nextIndex = STOPS.findIndex(([stop]) => share <= stop);
  const next = STOPS[nextIndex] ?? STOPS[STOPS.length - 1];
  const previous = STOPS[nextIndex - 1] ?? next;

  const [from, fromColor] = previous;
  const [to, toColor] = next;
  const progress = to > from ? (share - from) / (to - from) : 0;

  return toCss([
    Math.round(fromColor[0] + (toColor[0] - fromColor[0]) * progress),
    Math.round(fromColor[1] + (toColor[1] - fromColor[1]) * progress),
    Math.round(fromColor[2] + (toColor[2] - fromColor[2]) * progress),
  ]);
}
