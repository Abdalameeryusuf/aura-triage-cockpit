import { CalendarClock, Scissors, ShieldCheck } from "lucide-react";
import { BUSINESS, REFUND_LIMIT } from "@/lib/seed";

// Compact live resource panel in the header. Reflects client-owned state:
// these numbers decrement in real time as the operator executes cards.
export function ResourcePanel({
  slotsLeft,
  staffFree,
}: {
  slotsLeft: string[];
  staffFree: string[];
}) {
  return (
    <div className="flex flex-wrap items-stretch gap-3">
      <Stat
        icon={<CalendarClock className="h-4 w-4" />}
        label="Slots left today"
        value={slotsLeft.length === 0 ? "None" : slotsLeft.join(" · ")}
        emphasis={slotsLeft.length === 0}
      />
      <Stat
        icon={<Scissors className="h-4 w-4" />}
        label="Stylists free"
        value={staffFree.length === 0 ? "None" : staffFree.join(" · ")}
        emphasis={staffFree.length === 0}
      />
      <Stat
        icon={<ShieldCheck className="h-4 w-4" />}
        label="Refund limit"
        value={`${REFUND_LIMIT} ${BUSINESS.currency}`}
      />
    </div>
  );
}

function Stat({
  icon,
  label,
  value,
  emphasis,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  emphasis?: boolean;
}) {
  return (
    <div
      className={`min-w-[9rem] rounded-xl border px-3 py-2 ${
        emphasis
          ? "border-amber-300 bg-amber-50"
          : "border-slate-200 bg-white"
      }`}
    >
      <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-slate-500">
        {icon}
        {label}
      </div>
      <div
        className={`mt-0.5 text-sm font-semibold ${
          emphasis ? "text-amber-700" : "text-slate-800"
        }`}
      >
        {value}
      </div>
    </div>
  );
}
