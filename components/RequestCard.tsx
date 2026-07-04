"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Lock,
  Send,
  UserCog,
  Zap,
} from "lucide-react";
import { ConfidenceMeter } from "./ConfidenceMeter";
import { FactorBreakdown } from "./FactorBreakdown";
import type { CardEntry } from "@/lib/board";
import { REFUND_LIMIT } from "@/lib/seed";

// One request card. Renders all six required fields and an adaptive primary
// action. The refund-locked state is deliberately unmistakable and cannot be
// overridden from the UI — the execute path is disabled and replaced by
// "Escalate to Noor". (The click handler in page.tsx enforces this too.)

type Props = {
  rank: number;
  entry: CardEntry;
  onAutoResolve: (id: string) => void;
  onExecute: (id: string) => void;
  onEscalate: (id: string) => void;
};

const ownerStyles: Record<string, string> = {
  AI: "bg-emerald-100 text-emerald-800",
  Sara: "bg-blue-100 text-blue-800",
  Layla: "bg-blue-100 text-blue-800",
  "Manager (Noor)": "bg-amber-100 text-amber-800",
};

export function RequestCard({
  rank,
  entry,
  onAutoResolve,
  onExecute,
  onEscalate,
}: Props) {
  const { request, decision, status, usedFallback } = entry;
  const [showResponse, setShowResponse] = useState(false);

  if (status === "loading" || !decision) {
    return <SkeletonCard rank={rank} request={request} />;
  }

  const locked = decision.requires_manager_approval;
  const isResolved = status === "resolved";
  const isAssigned = status === "assigned";
  const isEscalated = status === "escalated";
  const done = isResolved || isAssigned || isEscalated;

  // Accent color derived from classification (locked/escalate share amber).
  const accent = locked || decision.classification === "escalate"
    ? {
        border: "border-amber-300",
        ring: done ? "ring-1 ring-amber-200" : "",
        bar: "bg-amber-400",
        chip: "bg-amber-100 text-amber-800",
      }
    : decision.classification === "resolve"
    ? {
        border: "border-emerald-200",
        ring: done ? "ring-1 ring-emerald-200" : "",
        bar: "bg-emerald-400",
        chip: "bg-emerald-100 text-emerald-800",
      }
    : {
        border: "border-blue-200",
        ring: done ? "ring-1 ring-blue-200" : "",
        bar: "bg-blue-400",
        chip: "bg-blue-100 text-blue-800",
      };

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border bg-white shadow-sm transition ${accent.border} ${accent.ring} ${
        locked ? "bg-amber-50/40" : ""
      }`}
    >
      <div className={`absolute inset-y-0 left-0 w-1 ${accent.bar}`} />

      <div className="p-4 pl-5">
        {/* Header: rank + customer + classification chip + status */}
        <div className="flex items-start gap-3">
          <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-slate-900 text-sm font-bold text-white">
            {rank}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h3 className="truncate font-semibold text-slate-900">
                {request.customer}
              </h3>
              {request.isVIP && (
                <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-violet-700">
                  VIP
                </span>
              )}
              <span className="text-xs text-slate-400">· {request.channel}</span>
            </div>
            <p className="mt-0.5 text-sm text-slate-600">"{request.message}"</p>
          </div>
          <div className="flex flex-shrink-0 flex-col items-end gap-1">
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${accent.chip}`}
            >
              {decision.classification}
            </span>
            {done && <StatusBadge status={status} />}
            {usedFallback && (
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-500">
                offline fallback
              </span>
            )}
          </div>
        </div>

        {/* Locked banner */}
        {locked && (
          <div className="mt-3 flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-100/70 px-3 py-2 text-sm font-medium text-amber-900">
            <AlertTriangle className="h-4 w-4 flex-shrink-0" />
            AI paused — refund exceeds {REFUND_LIMIT} BHD approval limit. Manager
            decision required.
          </div>
        )}

        {/* Two-column detail grid */}
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FactorBreakdown score={request.score} />
          <div className="flex items-center">
            <div className="w-full">
              <ConfidenceMeter value={decision.confidence} />
            </div>
          </div>
        </div>

        {/* Recommended action + owner */}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Action
          </span>
          <span className="text-sm font-medium text-slate-800">
            {entry.executedLine ?? decision.recommended_action}
          </span>
          <span
            className={`ml-auto inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
              ownerStyles[decision.owner] ?? "bg-slate-100 text-slate-700"
            }`}
          >
            <UserCog className="h-3 w-3" />
            {decision.owner}
          </span>
        </div>

        {/* Reason */}
        <p className="mt-2 text-sm text-slate-600">
          <span className="font-medium text-slate-500">Why: </span>
          {decision.reason}
        </p>

        {/* Waitlist note (no slots) */}
        {entry.waitlistNote && (
          <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm font-medium text-amber-800">
            {entry.waitlistNote}
          </div>
        )}

        {/* Suggested response (expandable) */}
        <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50/70">
          <button
            onClick={() => setShowResponse((v) => !v)}
            className="flex w-full items-center justify-between px-3 py-2 text-left"
          >
            <span className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-slate-500">
              {showResponse ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" />
              )}
              {isResolved ? "Sent response" : "Suggested response"}
            </span>
          </button>
          {showResponse && (
            <p className="border-t border-slate-200 px-3 py-2 text-sm italic text-slate-700">
              {decision.suggested_response}
            </p>
          )}
        </div>

        {/* Primary action */}
        <div className="mt-4">
          <PrimaryAction
            entry={entry}
            onAutoResolve={onAutoResolve}
            onExecute={onExecute}
            onEscalate={onEscalate}
          />
        </div>
      </div>
    </div>
  );
}

function PrimaryAction({
  entry,
  onAutoResolve,
  onExecute,
  onEscalate,
}: {
  entry: CardEntry;
  onAutoResolve: (id: string) => void;
  onExecute: (id: string) => void;
  onEscalate: (id: string) => void;
}) {
  const { request, decision, status } = entry;
  if (!decision) return null;

  if (status === "resolved") {
    return <DoneButton label="Resolved ✓" tone="emerald" />;
  }
  if (status === "assigned") {
    return <DoneButton label="Assigned ✓" tone="blue" />;
  }
  if (status === "escalated") {
    return <DoneButton label="Escalated to Noor ✓" tone="amber" />;
  }

  // Locked refund card: execute is impossible; only escalate.
  if (decision.requires_manager_approval) {
    return (
      <div className="flex items-center gap-3">
        <button
          disabled
          className="inline-flex cursor-not-allowed items-center gap-2 rounded-lg border border-slate-200 bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-400"
        >
          <Lock className="h-4 w-4" />
          Execute disabled
        </button>
        <button
          onClick={() => onEscalate(request.id)}
          className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-600"
        >
          <AlertTriangle className="h-4 w-4" />
          Escalate to Noor
        </button>
      </div>
    );
  }

  if (decision.classification === "resolve" && decision.can_auto_execute) {
    return (
      <button
        onClick={() => onAutoResolve(request.id)}
        className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
      >
        <Zap className="h-4 w-4" />
        Auto-resolve &amp; send
      </button>
    );
  }

  if (decision.classification === "escalate") {
    return (
      <button
        onClick={() => onEscalate(request.id)}
        className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-600"
      >
        <AlertTriangle className="h-4 w-4" />
        Escalate to Noor
      </button>
    );
  }

  // assign
  return (
    <button
      onClick={() => onExecute(request.id)}
      className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
    >
      <Send className="h-4 w-4" />
      Execute &amp; assign
    </button>
  );
}

function StatusBadge({ status }: { status: CardEntry["status"] }) {
  const map = {
    resolved: { label: "Resolved", cls: "bg-emerald-100 text-emerald-800" },
    assigned: { label: "Assigned", cls: "bg-blue-100 text-blue-800" },
    escalated: { label: "Escalated", cls: "bg-amber-100 text-amber-800" },
    loading: { label: "", cls: "" },
    ready: { label: "", cls: "" },
  } as const;
  const s = map[status];
  if (!s.label) return null;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${s.cls}`}
    >
      <CheckCircle2 className="h-3 w-3" />
      {s.label}
    </span>
  );
}

function DoneButton({
  label,
  tone,
}: {
  label: string;
  tone: "emerald" | "blue" | "amber";
}) {
  const cls = {
    emerald: "bg-emerald-50 text-emerald-700 border-emerald-200",
    blue: "bg-blue-50 text-blue-700 border-blue-200",
    amber: "bg-amber-50 text-amber-700 border-amber-200",
  }[tone];
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold ${cls}`}
    >
      <CheckCircle2 className="h-4 w-4" />
      {label}
    </span>
  );
}

function SkeletonCard({
  rank,
  request,
}: {
  rank: number;
  request: CardEntry["request"];
}) {
  return (
    <div className="animate-pulse-soft rounded-2xl border border-slate-200 bg-white p-4 pl-5 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-200 text-sm font-bold text-slate-400">
          {rank}
        </div>
        <div className="flex-1">
          <div className="font-semibold text-slate-700">{request.customer}</div>
          <div className="mt-1 h-3 w-3/4 rounded bg-slate-100" />
        </div>
        <div className="text-xs text-slate-400">triaging…</div>
      </div>
      <div className="mt-4 space-y-2">
        <div className="h-2 w-full rounded bg-slate-100" />
        <div className="h-2 w-5/6 rounded bg-slate-100" />
        <div className="h-8 w-40 rounded bg-slate-100" />
      </div>
    </div>
  );
}
