import { Badge } from "@/components/ui/Badge";
import { formatDateLabel } from "@/lib/living-cost/comparison";

export type ComparisonRow = {
  seriesId: string;
  seriesLabel: string;
  method: "observed" | "estimated" | "official";
  coverage: string;
  sourceIds: string[];
  baseDate: string;
  baseValue: number;
  compareDate: string;
  compareValue: number;
  changePct: number;
  valueUnit?: string;
};

function formatNumber(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 1_000_000) return value.toLocaleString(undefined, { maximumFractionDigits: 0 });
  if (abs >= 1_000) return value.toLocaleString(undefined, { maximumFractionDigits: 0 });
  return value.toLocaleString(undefined, { maximumFractionDigits: 2 });
}

function formatSignedPercent(value: number): string {
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(1)}%`;
}

function methodVariant(method: ComparisonRow["method"]): "green" | "amber" | "blue" | "zinc" {
  switch (method) {
    case "observed":
      return "green";
    case "estimated":
      return "amber";
    case "official":
      return "blue";
  }
}

export function ComparisonTable(props: { rows: ComparisonRow[] }) {
  if (props.rows.length === 0) return null;

  // Find highest and lowest change for highlighting
  const highestChangeId = props.rows.reduce(
    (a, b) => (a.changePct > b.changePct ? a : b)
  ).seriesId;
  const lowestChangeId = props.rows.reduce(
    (a, b) => (a.changePct < b.changePct ? a : b)
  ).seriesId;

  // Get dates from first row for header
  const baseDate = props.rows[0]?.baseDate ?? "";
  const compareDate = props.rows[0]?.compareDate ?? "";

  return (
    <div className="overflow-hidden rounded-2xl border border-black/10 bg-white shadow-sm dark:border-white/15 dark:bg-black">
      <div className="border-b border-black/5 px-4 py-3 text-sm font-semibold text-zinc-900 dark:border-white/10 dark:text-zinc-100">
        Comparison Details
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-zinc-50 text-xs text-zinc-600 dark:bg-white/5 dark:text-zinc-300">
            <tr>
              <th className="px-4 py-2 font-medium">Location</th>
              <th className="px-4 py-2 font-medium">{formatDateLabel(baseDate)}</th>
              <th className="px-4 py-2 font-medium">{formatDateLabel(compareDate)}</th>
              <th className="px-4 py-2 font-medium">Change</th>
              <th className="px-4 py-2 font-medium">Method</th>
              <th className="px-4 py-2 font-medium">Coverage</th>
              <th className="px-4 py-2 font-medium">Sources</th>
            </tr>
          </thead>
          <tbody>
            {props.rows.map((row) => (
              <tr
                key={row.seriesId}
                className={[
                  "border-t border-black/5 text-zinc-800 hover:bg-black/[0.02] dark:border-white/10 dark:text-zinc-100 dark:hover:bg-white/[0.04] transition-colors",
                  row.seriesId === highestChangeId ? "bg-red-50/50 dark:bg-red-950/30" : "",
                  row.seriesId === lowestChangeId && row.seriesId !== highestChangeId
                    ? "bg-green-50/50 dark:bg-green-950/30"
                    : "",
                ].join(" ")}
              >
                <td className="px-4 py-2">{row.seriesLabel}</td>
                <td className="px-4 py-2">
                  <span className="font-medium tabular-nums">{formatNumber(row.baseValue)}</span>
                  {row.valueUnit ? (
                    <span className="ml-1 text-zinc-500">{row.valueUnit}</span>
                  ) : null}
                </td>
                <td className="px-4 py-2">
                  <span className="font-medium tabular-nums">{formatNumber(row.compareValue)}</span>
                  {row.valueUnit ? (
                    <span className="ml-1 text-zinc-500">{row.valueUnit}</span>
                  ) : null}
                </td>
                <td className="px-4 py-2">
                  <span
                    className={[
                      "tabular-nums font-bold",
                      row.changePct > 20
                        ? "text-red-600 dark:text-red-400"
                        : row.changePct > 0
                          ? "text-amber-600 dark:text-amber-400"
                          : "text-green-600 dark:text-green-400",
                    ].join(" ")}
                  >
                    {formatSignedPercent(row.changePct)}
                  </span>
                </td>
                <td className="px-4 py-2">
                  <Badge variant={methodVariant(row.method)} className="capitalize">
                    {row.method}
                  </Badge>
                </td>
                <td className="px-4 py-2">
                  <span className="capitalize">{row.coverage}</span>
                </td>
                <td className="px-4 py-2">
                  <div className="flex flex-wrap gap-1">
                    {row.sourceIds.map((id) => (
                      <Badge key={id} variant="zinc">
                        {id}
                      </Badge>
                    ))}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
