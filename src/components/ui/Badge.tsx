import type { ReactNode } from "react";

export type BadgeVariant = "zinc" | "blue" | "green" | "amber" | "red";

function classes(variant: BadgeVariant): string {
  switch (variant) {
    case "blue":
      return "bg-blue-600/10 text-blue-700 ring-blue-600/20 dark:bg-blue-500/15 dark:text-blue-200 dark:ring-blue-400/30";
    case "green":
      return "bg-emerald-600/10 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/15 dark:text-emerald-200 dark:ring-emerald-400/30";
    case "amber":
      return "bg-amber-500/15 text-amber-800 ring-amber-600/20 dark:bg-amber-400/15 dark:text-amber-200 dark:ring-amber-300/30";
    case "red":
      return "bg-red-600/10 text-red-700 ring-red-600/20 dark:bg-red-500/15 dark:text-red-200 dark:ring-red-400/30";
    case "zinc":
    default:
      return "bg-zinc-900/5 text-zinc-700 ring-zinc-900/10 dark:bg-white/10 dark:text-zinc-200 dark:ring-white/15";
  }
}

export function Badge(props: { children: ReactNode; variant?: BadgeVariant; className?: string }) {
  const variant = props.variant ?? "zinc";
  return (
    <span
      className={[
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset",
        classes(variant),
        props.className ?? "",
      ].join(" ")}
    >
      {props.children}
    </span>
  );
}
