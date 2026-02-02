export type TableRow = {
  seriesLabel: string;
  method: string;
  coverage: string;
  sourceIds: string[];
  latestDate: string;
  latestValue: number;
  changeSinceStartPct: number | null;
  latestYoYPct?: number | null;
};

function formatNumber(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 1_000_000) return value.toLocaleString(undefined, { maximumFractionDigits: 0 });
  if (abs >= 1_000) return value.toLocaleString(undefined, { maximumFractionDigits: 0 });
  return value.toLocaleString(undefined, { maximumFractionDigits: 2 });
}

export function SeriesTable(props: { rows: TableRow[]; valueUnit?: string }) {
  if (props.rows.length === 0) return null;

  return (
    <div className="overflow-hidden rounded-xl border border-black/10 bg-white dark:border-white/15 dark:bg-black">
      <div className="border-b border-black/5 px-4 py-3 text-sm font-semibold text-zinc-900 dark:border-white/10 dark:text-zinc-100">
        Details
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-zinc-50 text-xs text-zinc-600 dark:bg-white/5 dark:text-zinc-300">
            <tr>
              <th className="px-4 py-2 font-medium">Series</th>
              <th className="px-4 py-2 font-medium">Latest</th>
              <th className="px-4 py-2 font-medium">Change</th>
              <th className="px-4 py-2 font-medium">YoY</th>
              <th className="px-4 py-2 font-medium">Method</th>
              <th className="px-4 py-2 font-medium">Coverage</th>
              <th className="px-4 py-2 font-medium">Sources</th>
            </tr>
          </thead>
          <tbody>
            {props.rows.map((row) => (
              <tr
                key={row.seriesLabel}
                className="border-t border-black/5 text-zinc-800 dark:border-white/10 dark:text-zinc-100"
              >
                <td className="px-4 py-2">{row.seriesLabel}</td>
                <td className="px-4 py-2">
                  {formatNumber(row.latestValue)}
                  {props.valueUnit ? <span className="ml-1 text-zinc-500">{props.valueUnit}</span> : null}
                  <div className="text-xs text-zinc-500">{row.latestDate}</div>
                </td>
                <td className="px-4 py-2">
                  {row.changeSinceStartPct === null ? (
                    <span className="text-zinc-500">—</span>
                  ) : (
                    <span className={row.changeSinceStartPct >= 0 ? "text-green-700 dark:text-green-400" : "text-red-700 dark:text-red-400"}>
                      {row.changeSinceStartPct.toFixed(1)}%
                    </span>
                  )}
                </td>
                <td className="px-4 py-2">
                  {row.latestYoYPct === undefined || row.latestYoYPct === null ? (
                    <span className="text-zinc-500">—</span>
                  ) : (
                    <span>{row.latestYoYPct.toFixed(1)}%</span>
                  )}
                </td>
                <td className="px-4 py-2">{row.method}</td>
                <td className="px-4 py-2">{row.coverage}</td>
                <td className="px-4 py-2">
                  <div className="flex flex-wrap gap-1">
                    {row.sourceIds.map((id) => (
                      <span
                        key={id}
                        className="inline-flex items-center rounded-full bg-black/5 px-2 py-0.5 text-xs text-zinc-700 dark:bg-white/10 dark:text-zinc-200"
                      >
                        {id}
                      </span>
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

