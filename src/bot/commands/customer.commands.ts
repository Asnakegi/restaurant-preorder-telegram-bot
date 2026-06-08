import { Markup } from "telegraf";
import type { Telegraf } from "telegraf";
import { env } from "../../config/env";
import { findCustomerByTelegramId } from "../../services/customer.service";
import { getAvailableMeals } from "../../services/meal.service";
import { getCustomerOrders } from "../../services/order.service";
import { formatMeal, formatOrderSummary } from "../../utils/format";
import { mainMenuKeyboard } from "../keyboards/customer.keyboard";
import { ensureRegistered, startRegistration } from "../scenes/registration.scene";
import { startOrder } from "../scenes/order.scene";
import type { BotContext } from "../types";

export function registerCustomerCommands(bot: Telegraf<BotContext>) {
  bot.start(startRegistration);

  bot.command("menu", async (ctx) => {
    if (await ensureRegistered(ctx)) {
      await showAvailableMeals(ctx);
    }
  });

  bot.command("order", async (ctx) => {
    if (await ensureRegistered(ctx)) {
      await startOrder(ctx);
    }
  });

  bot.command("myorders", async (ctx) => {
    if (await ensureRegistered(ctx)) {
      await showMyOrders(ctx);
    }
  });

  bot.command("help", async (ctx) => {
    await showHelp(ctx);
  });

  bot.hears("View Menu", async (ctx) => {
    if (await ensureRegistered(ctx)) {
      await showAvailableMeals(ctx);
    }
  });
  bot.hears("Place Order", async (ctx) => {
    if (await ensureRegistered(ctx)) {
      await startOrder(ctx);
    }
  });
  bot.hears("My Orders", async (ctx) => {
    if (await ensureRegistered(ctx)) {
      await showMyOrders(ctx);
    }
  });
  bot.hears("Contact Restaurant", async (ctx) => {
    await ctx.reply(`${env.RESTAURANT_NAME}\nPhone: ${env.RESTAURANT_PHONE}`, mainMenuKeyboard());
  });
  bot.hears("Help", showHelp);
}

async function showAvailableMeals(ctx: BotContext): Promise<void> {
  const meals = await getAvailableMeals();
  if (meals.length === 0) {
    await ctx.reply("No meals are available right now.", mainMenuKeyboard());
    return;
  }

  for (const meal of meals) {
    const extra = meal.photoFileId
      ? Markup.inlineKeyboard([[Markup.button.callback("Order this", `order:meal:${meal.id}`)]])
      : Markup.inlineKeyboard([[Markup.button.callback("Order this", `order:meal:${meal.id}`)]]);

    if (meal.photoFileId) {
      await ctx.replyWithPhoto(meal.photoFileId, {
        caption: formatMeal(meal),
        ...extra,
      });
    } else {
      await ctx.reply(formatMeal(meal), extra);
    }
  }
}

async function showMyOrders(ctx: BotContext): Promise<void> {
  if (!ctx.from) {
    await ctx.reply("Telegram user information is missing. Please try again.");
    return;
  }

  const customer = await findCustomerByTelegramId(ctx.from.id);
  if (!customer) {
    await startRegistration(ctx);
    return;
  }

  const orders = await getCustomerOrders(customer.id);
  if (orders.length === 0) {
    await ctx.reply("You do not have any orders yet.", mainMenuKeyboard());
    return;
  }

  for (const order of orders) {
    await ctx.reply(formatOrderSummary(order));
  }
}

async function showHelp(ctx: BotContext): Promise<void> {
  await ctx.reply(
    [
      `${env.RESTAURANT_NAME} pre-order bot`,
      "",
      "/start - Register or open the main menu",
      "/menu - View available meals",
      "/order - Place a pre-order",
      "/myorders - View recent orders",
      "/help - Show this help message",
      "",
      "Payment: cash on pickup.",
    ].join("\n"),
    mainMenuKeyboard(),
  );
}
