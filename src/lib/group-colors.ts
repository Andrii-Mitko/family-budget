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

export const OTHER_COLOR = "#747ea6";

// Постійні витрати в статистиці: окремий колір, якого немає в розділів
export const FIXED_COLOR = "#a3acd0";

// Доходи в статистиці: підсумок і графік зелені
export const INCOME_COLOR = "#2ee6a8";

// Колір рядка за його місцем у списку (доходи в статистиці); після восьмого — сірий
export const getGroupColor = (index: number): string =>
  GROUP_COLORS[index] ?? OTHER_COLOR;

type ColoredGroup = { id: string; isHidden?: boolean };

// Сталий колір кожного розділу: за місцем серед видимих розділів сім'ї за абеткою,
// приховані — після них. Тому розділ має той самий колір на плитках, у вікні
// редагування й у статистиці. Після восьмого розділу кольори йдуть по колу.
// groups — уже відсортовані за назвою
export function getSectionColors(
  groups: ColoredGroup[],
): Record<string, string> {
  const ordered = [
    ...groups.filter((group) => !group.isHidden),
    ...groups.filter((group) => group.isHidden),
  ];

  return Object.fromEntries(
    ordered.map((group, index) => [
      group.id,
      GROUP_COLORS[index % GROUP_COLORS.length] ?? OTHER_COLOR,
    ]),
  );
}
