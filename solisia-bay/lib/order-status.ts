export type OrderStatus = "pending" | "cod" | "paid" | "shipped" | "completed" | "failed" | "cancelled" | "review";

/** Legal staff transitions. Payment capture is the only path into `paid` (except COD pay-at-store notify). */
export const ORDER_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  pending: ["cancelled"],
  /** 取貨付款：訂單已成立、門市已選，尚未在超商付款。 */
  cod: ["shipped", "cancelled"],
  paid: ["shipped", "completed", "cancelled"],
  shipped: ["completed"],
  review: ["cancelled"],
  completed: [],
  failed: [],
  cancelled: [],
};

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return ORDER_TRANSITIONS[from].includes(to);
}

export function isOrderStatus(value: string): value is OrderStatus {
  return value in ORDER_TRANSITIONS;
}
