import type { YearMonth } from "../../src/lib/living-cost/date";
import { createReadStream } from "node:fs";
import readline from "node:readline";

function splitCsvRow(line: string): string[] {
  const out: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];

    if (ch === '"') {
      const next = line[i + 1];
      if (inQuotes && next === '"') {
        current += '"';
        i += 1;
        continue;
      }
      inQuotes = !inQuotes;
      continue;
    }

    if (ch === "," && !inQuotes) {
      out.push(current);
      current = "";
      continue;
    }

    current += ch;
  }

  out.push(current);
  return out;
}

export function extractZillowCitySeries(args: {
  csv: string;
  city: string;
  state: string;
}): Array<{ date: YearMonth; value: number }> {
  const lines = args.csv.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length === 0) throw new Error("Empty Zillow CSV");

  const header = splitCsvRow(lines[0]);
  const regionNameIdx = header.indexOf("RegionName");
  const stateIdx = header.indexOf("State");
  if (regionNameIdx === -1 || stateIdx === -1) {
    throw new Error("Unexpected Zillow CSV header");
  }

  const dateColumns: Array<{ idx: number; ym: YearMonth }> = [];
  for (let i = 0; i < header.length; i += 1) {
    const h = header[i];
    if (/^\d{4}-\d{2}-\d{2}$/.test(h)) {
      dateColumns.push({ idx: i, ym: h.slice(0, 7) as YearMonth });
    }
  }
  if (dateColumns.length === 0) throw new Error("No date columns found in Zillow CSV");

  for (let lineIdx = 1; lineIdx < lines.length; lineIdx += 1) {
    const row = splitCsvRow(lines[lineIdx]);
    if (row[regionNameIdx] !== args.city) continue;
    if (row[stateIdx] !== args.state) continue;

    const points: Array<{ date: YearMonth; value: number }> = [];
    for (const col of dateColumns) {
      const raw = (row[col.idx] ?? "").trim();
      if (raw === "") continue;
      const value = Number(raw);
      if (!Number.isFinite(value)) continue;
      points.push({ date: col.ym, value });
    }

    return points;
  }

  throw new Error(`City not found in Zillow CSV: ${args.city}, ${args.state}`);
}

export async function extractZillowCitySeriesFromFile(args: {
  filePath: string;
  city: string;
  state: string;
}): Promise<Array<{ date: YearMonth; value: number }>> {
  const input = createReadStream(args.filePath, { encoding: "utf-8" });
  const rl = readline.createInterface({ input, crlfDelay: Infinity });

  let header: string[] | null = null;
  let regionNameIdx = -1;
  let stateIdx = -1;
  let dateColumns: Array<{ idx: number; ym: YearMonth }> = [];

  for await (const line of rl) {
    if (!line.trim()) continue;

    if (!header) {
      header = splitCsvRow(line);
      regionNameIdx = header.indexOf("RegionName");
      stateIdx = header.indexOf("State");
      if (regionNameIdx === -1 || stateIdx === -1) {
        throw new Error("Unexpected Zillow CSV header");
      }

      dateColumns = [];
      for (let i = 0; i < header.length; i += 1) {
        const h = header[i];
        if (/^\d{4}-\d{2}-\d{2}$/.test(h)) {
          dateColumns.push({ idx: i, ym: h.slice(0, 7) as YearMonth });
        }
      }
      if (dateColumns.length === 0) throw new Error("No date columns found in Zillow CSV");
      continue;
    }

    const row = splitCsvRow(line);
    if (row[regionNameIdx] !== args.city) continue;
    if (row[stateIdx] !== args.state) continue;

    const points: Array<{ date: YearMonth; value: number }> = [];
    for (const col of dateColumns) {
      const raw = (row[col.idx] ?? "").trim();
      if (raw === "") continue;
      const value = Number(raw);
      if (!Number.isFinite(value)) continue;
      points.push({ date: col.ym, value });
    }
    rl.close();
    input.close();
    return points;
  }

  throw new Error(`City not found in Zillow CSV: ${args.city}, ${args.state}`);
}
