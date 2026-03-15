import { OrderStatus } from "@prisma/client";

// ─── Transition map ───────────────────────────────────────────────────────────
//
// Each key is the CURRENT status.
// The array value lists every status it may transition TO.
//
//   PENDING           → PENDING_PAYMENT, CANCELLED
//   PENDING_PAYMENT   → PAID, FAILED, CANCELLED
//   PAID              → PROCESSING, CANCELLED
//   PROCESSING        → SHIPPED, CANCELLED
//   SHIPPED           → DELIVERED
//   DELIVERED         → (terminal — no further transitions)
//   FAILED            → (terminal)
//   CANCELLED         → (terminal)

const TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ["PENDING_PAYMENT", "CANCELLED"],
  PENDING_PAYMENT: ["PAID", "FAILED", "CANCELLED"],
  PAID: ["PROCESSING", "CANCELLED"],
  PROCESSING: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: [],
  FAILED: [],
  CANCELLED: []
};

// ─── Error type ───────────────────────────────────────────────────────────────

export class InvalidOrderTransitionError extends Error {
  readonly statusCode = 422;

  constructor(from: OrderStatus, to: OrderStatus) {
    const allowed = TRANSITIONS[from];
    const hint =
      allowed.length > 0
        ? `Allowed transitions from ${from}: ${allowed.join(", ")}`
        : `${from} is a terminal state and cannot be changed`;

    super(`Invalid transition: ${from} → ${to}. ${hint}`);
    this.name = "InvalidOrderTransitionError";
  }
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Returns the list of statuses an order may transition to from `current`.
 */
export function getAllowedTransitions(current: OrderStatus): OrderStatus[] {
  return TRANSITIONS[current] ?? [];
}

/**
 * Returns true if transitioning from `current` to `next` is valid.
 */
export function canTransition(
  current: OrderStatus,
  next: OrderStatus
): boolean {
  return (TRANSITIONS[current] ?? []).includes(next);
}

/**
 * Asserts that the transition is valid.
 * Throws `InvalidOrderTransitionError` (statusCode 422) if not.
 */
export function assertValidTransition(
  current: OrderStatus,
  next: OrderStatus
): void {
  if (!canTransition(current, next)) {
    throw new InvalidOrderTransitionError(current, next);
  }
}
