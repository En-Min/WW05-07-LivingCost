"use client";

type DatePickerProps = {
  label: string;
  value: string;
  onChange: (date: string) => void;
  availableDates: string[];
  disabled?: boolean;
};

function formatDateOption(date: string): string {
  const [year, month] = date.split("-");
  if (!month) return year;

  const monthNames = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];
  const monthIndex = parseInt(month, 10) - 1;
  return `${monthNames[monthIndex]} ${year}`;
}

export function DatePicker({
  label,
  value,
  onChange,
  availableDates,
  disabled = false,
}: DatePickerProps) {
  // Group dates by year
  const datesByYear = availableDates.reduce(
    (acc, date) => {
      const year = date.split("-")[0];
      if (!acc[year]) acc[year] = [];
      acc[year].push(date);
      return acc;
    },
    {} as Record<string, string[]>
  );

  const years = Object.keys(datesByYear).sort();

  return (
    <div>
      <label className="text-xs font-medium tracking-wide text-zinc-600 dark:text-zinc-400">
        {label}
      </label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled || availableDates.length === 0}
        className="mt-1 block w-full rounded-xl border border-black/10 bg-white px-3 py-2 text-sm shadow-sm transition-colors focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/15 dark:bg-zinc-900 dark:text-white"
      >
        {availableDates.length === 0 ? (
          <option value="">No dates available</option>
        ) : (
          years.map((year) => (
            <optgroup key={year} label={year}>
              {datesByYear[year].map((date) => (
                <option key={date} value={date}>
                  {formatDateOption(date)}
                </option>
              ))}
            </optgroup>
          ))
        )}
      </select>
    </div>
  );
}
