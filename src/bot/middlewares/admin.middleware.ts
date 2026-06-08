import type { MiddlewareFn } from "telegraf";
import { env } from "../../config/env";
import type { BotContext } from "../types";

export function isAdminTelegramId(telegramId?: number): boolean {
  if (!telegramId) {
    return false;
  }

  return env.adminTelegramIds.includes(String(telegramId));
}

export const requireAdmin: MiddlewareFn<BotContext> = async (ctx, next) => {
  if (!isAdminTelegramId(ctx.from?.id)) {
    await ctx.reply("Admin access only.");
    return;
  }

  return next();
};
