// Кольори розділів у графіках: ті самі й у тому ж порядку, що в мобільному застосунку.
// Приглушені, щоб пасувати до чорного й шампанського, але розрізнятися між собою
const GROUP_COLORS = [
  "#d4c4a0",
  "#8fa6c1",
  "#9db89a",
  "#c9a0a0",
  "#a79cc0",
  "#c8a27c",
  "#86b5b0",
  "#b5b0a6",
];

const OTHER_COLOR = "#6e6a63";

// Колір розділу за його порядковим номером у списку
export const getGroupColor = (index: number): string =>
  GROUP_COLORS[index] ?? OTHER_COLOR;
