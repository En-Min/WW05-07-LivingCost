"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/Badge";

function InfoIcon() {
  return (
    <svg
      className="h-4 w-4"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="10" />
      <path d="M12 16v-4" />
      <path d="M12 8h.01" />
    </svg>
  );
}

function ChevronIcon({ expanded }: { expanded: boolean }) {
  return (
    <svg
      className={`h-4 w-4 transition-transform duration-200 ${expanded ? "rotate-180" : ""}`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

export function MethodologyInfo() {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="rounded-xl border border-zinc-200 bg-white/80 backdrop-blur-sm dark:border-zinc-700 dark:bg-zinc-900/80">
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/50 rounded-xl"
        aria-expanded={expanded}
        aria-controls="methodology-content"
      >
        <div className="flex items-center gap-2 text-sm font-medium text-zinc-700 dark:text-zinc-300">
          <InfoIcon />
          <span>About this data</span>
        </div>
        <ChevronIcon expanded={expanded} />
      </button>

      <div
        id="methodology-content"
        className={`overflow-hidden transition-all duration-300 ease-in-out ${
          expanded ? "max-h-[600px] opacity-100" : "max-h-0 opacity-0"
        }`}
      >
        <div className="border-t border-zinc-200 px-4 py-4 dark:border-zinc-700">
          <div className="space-y-4 text-sm text-zinc-600 dark:text-zinc-400">
            {/* Series Types */}
            <div>
              <h4 className="mb-2 font-semibold text-zinc-900 dark:text-zinc-100">
                Data Types
              </h4>
              <ul className="space-y-2">
                <li className="flex items-start gap-2">
                  <Badge variant="green" className="mt-0.5 shrink-0">Observed</Badge>
                  <span>
                    Real market prices collected from sources like Zillow (housing) and regional surveys. Reflects actual transaction data.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <Badge variant="blue" className="mt-0.5 shrink-0">Official</Badge>
                  <span>
                    Government and international organization statistics (BLS, FRED, IMF). Published indices with standardized methodology.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <Badge variant="amber" className="mt-0.5 shrink-0">Estimated</Badge>
                  <span>
                    Derived values calculated from related data sources when direct measurements are unavailable.
                  </span>
                </li>
              </ul>
            </div>

            {/* Index Explanation */}
            <div>
              <h4 className="mb-2 font-semibold text-zinc-900 dark:text-zinc-100">
                Understanding Indices
              </h4>
              <p>
                Price indices use <strong className="text-zinc-900 dark:text-zinc-100">2015 = 100</strong> as the base year.
                An index of 130 means prices are 30% higher than January 2015.
                This allows comparison across cities with different currencies.
              </p>
            </div>

            {/* Data Sources */}
            <div>
              <h4 className="mb-2 font-semibold text-zinc-900 dark:text-zinc-100">
                Data Sources
              </h4>
              <ul className="space-y-1.5">
                <li className="flex items-center gap-2">
                  <span className="font-medium text-zinc-900 dark:text-zinc-200">FRED</span>
                  <span className="text-xs text-zinc-500">-</span>
                  <span>Federal Reserve Economic Data (US CPI, inflation)</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="font-medium text-zinc-900 dark:text-zinc-200">Zillow</span>
                  <span className="text-xs text-zinc-500">-</span>
                  <span>US housing prices and rent indices</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="font-medium text-zinc-900 dark:text-zinc-200">IMF</span>
                  <span className="text-xs text-zinc-500">-</span>
                  <span>International CPI data and exchange rates</span>
                </li>
              </ul>
            </div>

            {/* Coverage Note */}
            <p className="text-xs text-zinc-500 dark:text-zinc-500">
              Data coverage varies by location and metric. Housing price data (actual values) is primarily available for US cities.
              For cross-country comparisons, use index-based metrics which normalize to a common baseline.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
