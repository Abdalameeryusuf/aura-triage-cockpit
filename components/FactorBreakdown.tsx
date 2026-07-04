"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import type { Score } from "@/lib/types";

// Expandable priority breakdown — shows every factor that contributed points,
// making the deterministic score inspectable rather than a black box.
export function FactorBreakdown({ score }: { score: Score }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50/70">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between px-3 py-2 text-left"
      >
        <span className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-slate-500">
          {open ? (
            <ChevronDown className="h-3.5 w-3.5" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5" />
          )}
          Priority score
        </span>
        <span className="text-sm font-bold text-slate-800">
          {score.total} pts
        </span>
      </button>
      {open && (
        <ul className="space-y-1 border-t border-slate-200 px-3 py-2">
          {score.factors.length === 0 && (
            <li className="text-xs text-slate-400">
              No priority factors matched.
            </li>
          )}
          {score.factors.map((f) => (
            <li
              key={f.label}
              className="flex items-center justify-between text-xs"
            >
              <span className="text-slate-600">{f.label}</span>
              <span className="font-semibold text-slate-800">+{f.points}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
