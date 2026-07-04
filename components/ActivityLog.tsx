import { Activity } from "lucide-react";
import type { ActivityEntry } from "@/lib/types";

// Running log of every executed action, so "the system triggered the next
// step" is always visible during the demo.
const toneDot: Record<ActivityEntry["tone"], string> = {
  resolve: "bg-emerald-500",
  assign: "bg-blue-500",
  escalate: "bg-amber-500",
};

export function ActivityLog({ entries }: { entries: ActivityEntry[] }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-center gap-2">
        <Activity className="h-4 w-4 text-slate-500" />
        <h2 className="text-sm font-semibold text-slate-700">Activity log</h2>
        <span className="ml-auto text-xs text-slate-400">
          {entries.length} action{entries.length === 1 ? "" : "s"}
        </span>
      </div>
      {entries.length === 0 ? (
        <p className="text-sm text-slate-400">
          No actions yet. Execute a card to trigger the next step.
        </p>
      ) : (
        <ol className="space-y-2">
          {entries.map((e) => (
            <li key={e.id} className="flex items-start gap-2.5 text-sm">
              <span
                className={`mt-1.5 h-2 w-2 flex-shrink-0 rounded-full ${
                  toneDot[e.tone]
                }`}
              />
              <span className="text-slate-700">{e.message}</span>
              <span className="ml-auto flex-shrink-0 text-xs tabular-nums text-slate-400">
                {e.timestamp}
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
