import type { Meal, Order, OrderItem } from "@prisma/client";

export function formatMoney(cents: number): string {
  return `${(cents / 100).toFixed(2)}`;
}

export function parseMoneyToCents(value: string): number | null {
  const normalized = value.trim().replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) {
    return null;
  }

  return Math.round(Number(normalized) * 100);
}

export function formatDateTime(date: Date): string {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function formatMeal(meal: Meal): string {
  return [
    meal.name,
    meal.description,
    `Category: ${meal.category}`,
    `Price: ${formatMoney(meal.priceCents)}`,
    `Prep time: ${meal.preparationMinutes} minutes`,
  ].join("\n");
}

export function formatOrderSummary(
  order: Order & { items: Array<OrderItem & { meal: Meal }> },
): string {
  const lines = order.items.map((item) => {
    const total = item.quantity * item.unitPriceCents;
    return `- ${item.meal.name} x ${item.quantity} = ${formatMoney(total)}`;
  });

  return [
    `Order #${order.id.slice(-6).toUpperCase()}`,
    ...lines,
    `Total: ${formatMoney(order.totalCents)}`,
    `Pickup: ${formatDateTime(order.pickupTime)}`,
    `Status: ${order.status}`,
    order.note ? `Note: ${order.note}` : undefined,
  ]
    .filter(Boolean)
    .join("\n");
}
