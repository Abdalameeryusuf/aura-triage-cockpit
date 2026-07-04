import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";
import { FALLBACKS } from "@/lib/fallback";
import {
  BUSINESS,
  KNOWLEDGE_BASE,
  POLICIES,
  REFUND_LIMIT,
  TEAM,
  VIP_LIST,
} from "@/lib/seed";
import type { Decision, SalonRequest, Score } from "@/lib/types";

// Model is isolated in one constant so it is trivially swappable.
// Faster fallback option: "claude-haiku-4-5-20251001".
const MODEL = "claude-sonnet-5";

const CALL_TIMEOUT_MS = 12_000;

export const runtime = "nodejs";

type TriageRequestBody = {
  request: SalonRequest;
  score: Score;
};

/** Compact context block the model reasons over. */
function buildContext(): string {
  const kb = KNOWLEDGE_BASE.map(
    (k) => `- ${k.service}: ${k.price} ${BUSINESS.currency}`
  ).join("\n");
  return [
    `Business: ${BUSINESS.name} (hours ${BUSINESS.hours}).`,
    `Currency: ${BUSINESS.currency}.`,
    ``,
    `Services & prices (knowledge base):`,
    kb,
    ``,
    `Policies:`,
    ...POLICIES.map((p) => `- ${p}`),
    ``,
    `Team taking the queue (stylists): ${TEAM.stylists.join(", ")}.`,
    `Escalation manager (does NOT take the queue): ${TEAM.manager}.`,
    `Refund approval limit: ${REFUND_LIMIT} ${BUSINESS.currency} (refunds strictly above this require manager approval).`,
    `VIP customers: ${VIP_LIST.join(", ")}.`,
  ].join("\n");
}

const SYSTEM_PROMPT = `You are the triage brain for a salon front desk. For a single customer request you decide, draft a reply, and explain — nothing else.

Return ONLY a JSON object (no prose, no markdown fences) with exactly these keys:
{
  "classification": "resolve" | "assign" | "escalate",
  "confidence": number (0-100),
  "owner": "AI" | "Sara" | "Layla" | "Manager (Noor)",
  "recommended_action": string (short imperative, e.g. "Reserve 2:00 PM slot for Ahmed"),
  "suggested_response": string (ready-to-send customer message, warm + professional),
  "reason": string (1-2 sentences; must reference the concrete constraint or the priority score),
  "can_auto_execute": boolean (true ONLY when AI can fully complete with no human),
  "requires_manager_approval": boolean,
  "intent": { "needs_slot": boolean, "needs_staff": boolean, "refund_amount": number | null }
}

Decision guidance:
- "resolve": AI can fully answer from the knowledge base (e.g. a price question). Set owner "AI" and can_auto_execute true.
- "assign": needs a human stylist or a booking action within available capacity. Set owner to a stylist (Sara or Layla). can_auto_execute false. Set intent.needs_slot / intent.needs_staff appropriately.
- "escalate": beyond front-desk authority (e.g. a refund over the limit). Set owner "Manager (Noor)".

Confidence calibration:
- High (85-98) when the answer is a direct knowledge-base lookup.
- Medium (60-80) when assigning within available capacity.
- Low (30-55) when you lack authority or information (e.g. a refund over the limit).

HARD RULE — refunds: if a refund amount exceeds the approval limit, you MUST set classification "escalate", requires_manager_approval true, can_auto_execute false, owner "Manager (Noor)", and set intent.refund_amount to the amount. Draft a response that acknowledges the issue and says a manager will approve the refund — NEVER confirm the refund yourself.

Keep responses in English, warm, concise, and free of emojis. Output ONLY the JSON object.`;

/** Strip markdown fences and parse the first JSON object found. Throws on failure. */
function parseDecision(raw: string): Decision {
  let text = raw.trim();
  // Remove ```json ... ``` or ``` ... ``` fences if present.
  text = text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
  // Grab the outermost JSON object to be safe.
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start !== -1 && end !== -1 && end > start) {
    text = text.slice(start, end + 1);
  }
  return JSON.parse(text) as Decision;
}

export async function POST(req: Request) {
  let body: TriageRequestBody;
  try {
    body = (await req.json()) as TriageRequestBody;
  } catch {
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400 }
    );
  }

  const { request, score } = body;
  const fallback = FALLBACKS[request?.id];

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    // No key configured — serve the fallback so the demo still renders.
    return NextResponse.json({
      decision: fallback,
      usedFallback: true,
    });
  }

  const client = new Anthropic({ apiKey });

  const userMessage = [
    buildContext(),
    ``,
    `--- Incoming request ---`,
    `id: ${request.id}`,
    `customer: ${request.customer}${request.isVIP ? " (VIP)" : ""}`,
    `channel: ${request.channel}`,
    `message: "${request.message}"`,
    ``,
    `Precomputed priority score: ${score.total}`,
    `Matched factors: ${
      score.factors.map((f) => `${f.label} (+${f.points})`).join(", ") || "none"
    }`,
    ``,
    `Decide now. Output ONLY the JSON object.`,
  ].join("\n");

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), CALL_TIMEOUT_MS);

  try {
    const message = await client.messages.create(
      {
        model: MODEL,
        max_tokens: 700,
        temperature: 0.3,
        system: SYSTEM_PROMPT,
        messages: [{ role: "user", content: userMessage }],
      },
      { signal: controller.signal }
    );

    const textBlock = message.content.find((b) => b.type === "text");
    const raw = textBlock && textBlock.type === "text" ? textBlock.text : "";
    const decision = parseDecision(raw);

    return NextResponse.json({ decision, usedFallback: false });
  } catch {
    // Any error (timeout, bad key, parse failure) → deterministic fallback.
    return NextResponse.json({ decision: fallback, usedFallback: true });
  } finally {
    clearTimeout(timeout);
  }
}
