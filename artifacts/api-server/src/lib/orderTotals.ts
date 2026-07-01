import type { OrderLineItem } from "@workspace/db";

export function computeOrderTotal(items: OrderLineItem[]): number {
  return items.reduce((sum, item) => sum + item.price * item.quantity, 0);
}
