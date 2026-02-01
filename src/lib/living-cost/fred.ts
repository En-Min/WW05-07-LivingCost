export function parseFredGraphCsv(csv: string): Array<{ date: string; value: number | null }> {
  const lines = csv
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length === 0) return [];
  const [, ...rows] = lines;

  const out: Array<{ date: string; value: number | null }> = [];
  for (const row of rows) {
    const [dateRaw, valueRaw] = row.split(",", 2);
    if (!dateRaw) continue;
    if (valueRaw === undefined || valueRaw === "") {
      out.push({ date: dateRaw, value: null });
      continue;
    }
    const value = Number(valueRaw);
    out.push({ date: dateRaw, value: Number.isFinite(value) ? value : null });
  }
  return out;
}

