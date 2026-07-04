"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { RefreshCw, Sparkles } from "lucide-react";
import { ActivityLog } from "@/components/ActivityLog";
import { RequestCard } from "@/components/RequestCard";
import { ResourcePanel } from "@/components/ResourcePanel";
import type { CardEntry } from "@/lib/board";
import { FALLBACKS } from "@/lib/fallback";
import { scoreAndRank } from "@/lib/scoring";
import { BUSINESS, INITIAL_SLOTS, REQUESTS, TEAM } from "@/lib/seed";
import type { ActivityEntry, ScoredRequest, TriageResponse } from "@/lib/types";

const CLIENT_TIMEOUT_MS = 12_000;

// Rank once at module load — scoring is deterministic and the queue order
// never changes, only each card's decision/status does.
const RANKED: ScoredRequest[] = scoreAndRank(REQUESTS);

export default function Home() {
  const [cards, setCards] = useState<CardEntry[]>(() =>
    RANKED.map((request) => ({
      request,
      decision: null,
      status: "loading",
      usedFallback: false,
    }))
  );
  const [slotsLeft, setSlotsLeft] = useState<string[]>(INITIAL_SLOTS);
  const [staffFree, setStaffFree] = useState<string[]>([...TEAM.stylists]);
  const [log, setLog] = useState<ActivityEntry[]>([]);
  const [isTriaging, setIsTriaging] = useState(false);
  const runId = useRef(0);
  // Authoritative resource mirrors — read/mutated synchronously so successive
  // executes (even in the same tick) never see stale closure state.
  const slotsRef = useRef<string[]>(INITIAL_SLOTS);
  const staffRef = useRef<string[]>([...TEAM.stylists]);

  const addLog = useCallback(
    (message: string, tone: ActivityEntry["tone"]) => {
      setLog((prev) => [
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          timestamp: new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          }),
          message,
          tone,
        },
        ...prev,
      ]);
    },
    []
  );

  /** Fetch one decision, falling back to the hardcoded map on any failure. */
  const fetchDecision = useCallback(
    async (request: ScoredRequest): Promise<TriageResponse> => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), CLIENT_TIMEOUT_MS);
      try {
        const res = await fetch("/api/triage", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ request, score: request.score }),
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as TriageResponse;
        if (!data.decision) throw new Error("No decision in response");
        return data;
      } catch {
        // Network killed / bad key / timeout → deterministic offline fallback.
        return { decision: FALLBACKS[request.id], usedFallback: true };
      } finally {
        clearTimeout(timer);
      }
    },
    []
  );

  /** Run triage for all cards in parallel; each card updates as it settles. */
  const runTriage = useCallback(async () => {
    const myRun = ++runId.current;
    setIsTriaging(true);
    slotsRef.current = [...INITIAL_SLOTS];
    staffRef.current = [...TEAM.stylists];
    setSlotsLeft(slotsRef.current);
    setStaffFree(staffRef.current);
    setLog([]);
    setCards(
      RANKED.map((request) => ({
        request,
        decision: null,
        status: "loading",
        usedFallback: false,
      }))
    );

    await Promise.all(
      RANKED.map(async (request) => {
        const { decision, usedFallback } = await fetchDecision(request);
        if (runId.current !== myRun) return; // a newer run superseded this one
        setCards((prev) =>
          prev.map((c) =>
            c.request.id === request.id
              ? { ...c, decision, usedFallback, status: "ready" }
              : c
          )
        );
      })
    );
    if (runId.current === myRun) setIsTriaging(false);
  }, [fetchDecision]);

  // Triage runs automatically on first load.
  useEffect(() => {
    runTriage();
  }, [runTriage]);

  // ---- Deterministic action handlers (client owns all resource state) ----

  const handleAutoResolve = useCallback(
    (id: string) => {
      const card = cards.find((c) => c.request.id === id);
      if (!card || !card.decision || card.status !== "ready") return;
      const d = card.decision;
      // Guard: only a resolvable, auto-executable, non-approval card.
      if (
        d.classification !== "resolve" ||
        !d.can_auto_execute ||
        d.requires_manager_approval
      ) {
        return;
      }
      addLog(`Auto-resolved by AI — ${d.recommended_action}`, "resolve");
      setCards((prev) =>
        prev.map((c) =>
          c.request.id === id
            ? {
                ...c,
                status: "resolved",
                executedLine: `${d.recommended_action} · sent to ${c.request.customer}`,
              }
            : c
        )
      );
    },
    [cards, addLog]
  );

  const handleExecute = useCallback(
    (id: string) => {
      const card = cards.find((c) => c.request.id === id);
      if (!card || !card.decision || card.status !== "ready") return;
      const d = card.decision;

      // Hard refund gate — enforced here, not just by hiding the button.
      if (d.requires_manager_approval) return;
      if (d.classification !== "assign") return;

      // Check resource availability (from the authoritative refs) before
      // mutating anything.
      const setWaitlist = (note: string) =>
        setCards((prev) =>
          prev.map((c) =>
            c.request.id === id ? { ...c, waitlistNote: note } : c
          )
        );
      if (d.intent.needs_slot && slotsRef.current.length === 0) {
        setWaitlist("No slots today — offer waitlist. Nothing was reserved.");
        return;
      }
      if (d.intent.needs_staff && staffRef.current.length === 0) {
        setWaitlist(
          "No stylist free right now — offer waitlist. Nothing was assigned."
        );
        return;
      }

      // Reserve resources deterministically — mutate the refs synchronously,
      // then mirror the new arrays into state for rendering.
      let assignedSlot: string | undefined;
      let assignedStylist: string | undefined;

      if (d.intent.needs_slot) {
        assignedSlot = slotsRef.current[0];
        slotsRef.current = slotsRef.current.slice(1);
        setSlotsLeft(slotsRef.current);
      }
      if (d.intent.needs_staff) {
        assignedStylist = staffRef.current[0];
        staffRef.current = staffRef.current.slice(1);
        setStaffFree(staffRef.current);
      }

      const parts: string[] = [];
      if (assignedStylist) parts.push(`Assigned ${assignedStylist}`);
      if (assignedSlot) parts.push(`${assignedSlot} slot reserved`);
      const line = parts.join(" · ") || d.recommended_action;

      addLog(`${line} for ${card.request.customer}`, "assign");

      setCards((prev) =>
        prev.map((c) =>
          c.request.id === id
            ? {
                ...c,
                status: "assigned",
                executedLine: line,
                waitlistNote: undefined,
              }
            : c
        )
      );
    },
    [cards, addLog]
  );

  const handleEscalate = useCallback(
    (id: string) => {
      const card = cards.find((c) => c.request.id === id);
      if (!card || !card.decision || card.status !== "ready") return;
      const d = card.decision;
      const amt = d.intent.refund_amount;
      addLog(
        `Escalated to Manager (Noor) — ${card.request.customer}${
          amt ? ` · ${amt} BHD refund pending approval` : ""
        }`,
        "escalate"
      );
      setCards((prev) =>
        prev.map((c) =>
          c.request.id === id
            ? {
                ...c,
                status: "escalated",
                executedLine: `Escalated to ${TEAM.manager} — ${d.recommended_action}`,
              }
            : c
        )
      );
    },
    [cards, addLog]
  );

  return (
    <main className="mx-auto min-h-screen max-w-6xl px-4 py-6 sm:px-6">
      {/* Header */}
      <header className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-violet-500" />
              <h1 className="text-xl font-bold text-slate-900">
                {BUSINESS.name}
              </h1>
            </div>
            <p className="mt-0.5 text-sm text-slate-500">
              Front-desk triage cockpit · {BUSINESS.hours}
            </p>
          </div>
          <button
            onClick={runTriage}
            disabled={isTriaging}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw
              className={`h-4 w-4 ${isTriaging ? "animate-spin" : ""}`}
            />
            {isTriaging ? "Triaging…" : "Re-run triage"}
          </button>
        </div>
        <div className="mt-4">
          <ResourcePanel slotsLeft={slotsLeft} staffFree={staffFree} />
        </div>
      </header>

      {/* Body: queue + activity log */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="space-y-4 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
              Priority queue
            </h2>
            <span className="text-xs text-slate-400">
              {cards.length} requests · highest priority first
            </span>
          </div>
          {cards.map((entry, i) => (
            <RequestCard
              key={entry.request.id}
              rank={i + 1}
              entry={entry}
              onAutoResolve={handleAutoResolve}
              onExecute={handleExecute}
              onEscalate={handleEscalate}
            />
          ))}
        </section>

        <aside className="lg:col-span-1">
          <div className="lg:sticky lg:top-6">
            <ActivityLog entries={log} />
          </div>
        </aside>
      </div>
    </main>
  );
}
