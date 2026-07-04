// AI confidence meter — a labeled bar plus the numeric value.
// Color shifts by band so "low confidence" reads instantly on the locked card.

export function ConfidenceMeter({ value }: { value: number }) {
  const pct = Math.max(0, Math.min(100, value));
  const band =
    pct >= 85
      ? { bar: "bg-emerald-500", text: "text-emerald-700", label: "High" }
      : pct >= 60
      ? { bar: "bg-blue-500", text: "text-blue-700", label: "Medium" }
      : { bar: "bg-amber-500", text: "text-amber-700", label: "Low" };

  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-xs">
        <span className="font-medium uppercase tracking-wide text-slate-500">
          AI confidence
        </span>
        <span className={`font-semibold ${band.text}`}>
          {pct}% · {band.label}
        </span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full transition-all duration-500 ${band.bar}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
