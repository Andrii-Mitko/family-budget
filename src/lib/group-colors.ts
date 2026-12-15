// Кольори розділів: ті самі й у тому ж порядку, що в мобільному застосунку
const GROUP_COLORS = [
  "#9a7bff",
  "#22d3ee",
  "#f472b6",
  "#fb923c",
  "#fbbf24",
  "#2ee6a8",
  "#ff6b8b",
  "#60a5fa",
];

const OTHER_COLOR = "#747ea6";

// Колір розділу за його порядковим номером у списку
export const getGroupColor = (index: number): string =>
  GROUP_COLORS[index] ?? OTHER_COLOR;
