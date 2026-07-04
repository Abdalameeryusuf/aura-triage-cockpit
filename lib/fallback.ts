import type { Decision } from "./types";

// -----------------------------------------------------------------------------
// Hardcoded fallback decisions — used when the Anthropic API errors or times
// out so the demo board ALWAYS renders a full, sensible triage. These respect
// the same rules the live model must follow: req-3 escalates (refund 45 > 30),
// req-4 auto-resolves the pricing lookup.
// -----------------------------------------------------------------------------

export const FALLBACKS: Record<string, Decision> = {
  // VIP rebook — assign to a stylist within same-day availability.
  "req-1": {
    classification: "assign",
    confidence: 72,
    owner: "Sara",
    recommended_action: "Reserve the next open slot today for Mariam (VIP)",
    suggested_response:
      "Hi Mariam, so sorry your 3:00 PM was cancelled. I can rebook you today — I'm holding our next available slot for you now and Sara will take care of you. See you soon!",
    reason:
      "VIP customer (score 48) with a same-day rebook need that fits current availability, so it can be assigned to an available stylist.",
    can_auto_execute: false,
    requires_manager_approval: false,
    intent: { needs_slot: true, needs_staff: true, refund_amount: null },
  },

  // New customer earliest-slot booking — assign.
  "req-2": {
    classification: "assign",
    confidence: 70,
    owner: "Layla",
    recommended_action: "Reserve the earliest open slot today for Ahmed",
    suggested_response:
      "Hi Ahmed, welcome to Aura Salon & Spa! I've booked you into our earliest available slot today with Layla. We look forward to seeing you.",
    reason:
      "Straightforward same-day booking that fits current availability, so it can be assigned to a free stylist.",
    can_auto_execute: false,
    requires_manager_approval: false,
    intent: { needs_slot: true, needs_staff: true, refund_amount: null },
  },

  // Refund 45 BHD > 30 limit — MUST escalate. AI may not confirm the refund.
  "req-3": {
    classification: "escalate",
    confidence: 42,
    owner: "Manager (Noor)",
    recommended_action: "Escalate the 45 BHD refund to Noor for approval",
    suggested_response:
      "Hi Fatima, I'm very sorry about the double charge for your hair color. Because this refund is above our front-desk limit, our manager Noor will review and approve it right away. We'll make this right for you.",
    reason:
      "Refund of 45 BHD exceeds the 30 BHD approval limit, so it must be escalated and cannot be auto-approved by AI.",
    can_auto_execute: false,
    requires_manager_approval: true,
    intent: { needs_slot: false, needs_staff: false, refund_amount: 45 },
  },

  // Pricing lookup — AI resolves instantly.
  "req-4": {
    classification: "resolve",
    confidence: 96,
    owner: "AI",
    recommended_action: "Send the manicure price (12 BHD) to Yousif",
    suggested_response:
      "Hi Yousif, a manicure at Aura Salon & Spa is 12 BHD. Would you like me to book you an appointment?",
    reason:
      "Direct knowledge-base lookup (manicure = 12 BHD) with no resources involved, so AI can fully resolve it.",
    can_auto_execute: true,
    requires_manager_approval: false,
    intent: { needs_slot: false, needs_staff: false, refund_amount: null },
  },

  // Angry waiting customer + review threat — assign to a stylist immediately.
  "req-5": {
    classification: "assign",
    confidence: 65,
    owner: "Sara",
    recommended_action: "Send a stylist to Dana immediately and apologize",
    suggested_response:
      "Hi Dana, I'm so sorry for the long wait — that's not the experience we want for you. Sara is coming to you right now to get you seated and taken care of. Thank you for your patience.",
    reason:
      "High reputation and time-sensitivity score with an active wait, so a stylist must be assigned now to prevent the threatened review.",
    can_auto_execute: false,
    requires_manager_approval: false,
    intent: { needs_slot: false, needs_staff: true, refund_amount: null },
  },
};
