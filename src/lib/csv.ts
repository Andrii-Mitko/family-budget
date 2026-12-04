type Cell = string | number;
type CsvOptions = { separator: string; decimalComma: boolean };

// Excel сприймає значення, що починаються з = + - @, як формулу
const FORMULA_START = /^[=+\-@\t\r]/;

const formatCell = (cell: Cell, { decimalComma }: CsvOptions): string => {
  if (typeof cell === "number") {
    const fixed = cell.toFixed(2);
    return decimalComma ? fixed.replace(".", ",") : fixed;
  }

  const safe = FORMULA_START.test(cell) ? `'${cell}` : cell;
  return `"${safe.replaceAll('"', '""')}"`;
};

export const toCsv = (rows: Cell[][], options: CsvOptions): string =>
  rows
    .map((row) =>
      row.map((cell) => formatCell(cell, options)).join(options.separator),
    )
    .join("\r\n");
