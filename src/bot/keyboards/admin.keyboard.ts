import { Markup } from "telegraf";

export function adminMenuKeyboard() {
  return Markup.inlineKeyboard([
    [Markup.button.callback("Add meal", "admin:addmeal")],
    [Markup.button.callback("View pending orders", "admin:pending")],
    [Markup.button.callback("Manage meals", "admin:meals")],
  ]);
}

export function orderStatusKeyboard(orderId: string) {
  return Markup.inlineKeyboard([
    [
      Markup.button.callback("Accept", `status:${orderId}:ACCEPTED`),
      Markup.button.callback("Preparing", `status:${orderId}:PREPARING`),
    ],
    [
      Markup.button.callback("Ready", `status:${orderId}:READY`),
      Markup.button.callback("Completed", `status:${orderId}:COMPLETED`),
    ],
    [Markup.button.callback("Cancel", `status:${orderId}:CANCELLED`)],
  ]);
}
