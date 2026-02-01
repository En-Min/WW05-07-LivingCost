export type YearMonth = `${number}-${string}`;

export function parseYearMonth(input: string): { year: number; month: number } {
  const match = input.match(/^(\d{4})-(\d{2})$/);
  if (!match) throw new Error(`Invalid YearMonth: ${input}`);

  const year = Number(match[1]);
  const month = Number(match[2]);
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
    throw new Error(`Invalid YearMonth: ${input}`);
  }

  return { year, month };
}

export function formatYearMonth(year: number, month: number): YearMonth {
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
    throw new Error(`Invalid year/month: ${year}-${month}`);
  }
  return `${year}-${String(month).padStart(2, "0")}` as YearMonth;
}

export function shiftYearMonth(ym: YearMonth, deltaMonths: number): YearMonth {
  const { year, month } = parseYearMonth(ym);
  const monthIndex = year * 12 + (month - 1) + deltaMonths;
  const nextYear = Math.floor(monthIndex / 12);
  const nextMonth = (monthIndex % 12) + 1;
  return formatYearMonth(nextYear, nextMonth);
}

