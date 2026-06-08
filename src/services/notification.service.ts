import type { Telegraf } from "telegraf";
import { env } from "../config/env";
import { formatOrderSummary } from "../utils/format";
import { logger } from "../utils/logger";
import type { BotContext } from "../bot/types";
import type { OrderWithDetails } from "./order.service";
import { orderStatusKeyboard } from "../bot/keyboards/admin.keyboard";

export async function notifyAdminsAboutOrder(
  bot: Telegraf<BotContext>,
  order: OrderWithDetails,
): Promise<void> {
  const username = order.customer.username ? `@${order.customer.username}` : "no username";
  const message = [
    `New order from ${order.customer.fullName}`,
    `Phone: ${order.customer.phone}`,
    `Telegram: ${username}`,
    "",
    formatOrderSummary(order),
  ].join("\n");

  await Promise.all(
    env.adminTelegramIds.map(async (adminId) => {
      try {
        await bot.telegram.sendMessage(adminId, message, orderStatusKeyboard(order.id));
      } catch (error) {
        logger.warn("Failed to notify admin", { adminId, error });
      }
    }),
  );
}

export async function notifyCustomerStatusChanged(
  bot: Telegraf<BotContext>,
  order: OrderWithDetails,
): Promise<void> {
  try {
    await bot.telegram.sendMessage(
      String(order.customer.telegramId),
      `Your order #${order.id.slice(-6).toUpperCase()} is now ${order.status}.`,
    );
  } catch (error) {
    logger.warn("Failed to notify customer", {
      orderId: order.id,
      customerTelegramId: String(order.customer.telegramId),
      error,
    });
  }
}
