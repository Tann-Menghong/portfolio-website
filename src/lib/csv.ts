/**
 * A table that Excel, Numbers and Google Sheets open directly. The mark at the start
 * tells Excel that the text is Unicode.
 */
export const toCsv = (rows: string[][]) => `\uFEFF${rows.map((row) => row.map(cell).join(",")).join("\r\n")}\r\n`;

/** Spreadsheets run a cell that starts like a formula. Visitors choose what these cells say, so that must not happen. */
const looksLikeFormula = (value: string) => /^[=@\t\r]/.test(value) || (/^[+-]/.test(value) && !/^[+-][\d\s().,-]*$/.test(value));

function cell(value: string): string {
  const safe = looksLikeFormula(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}
