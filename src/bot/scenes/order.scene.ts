import { Markup } from "telegraf";
import type { Telegraf } from "telegraf";
import { createOrder } from "../../services/order.service";
import { findCustomerByTelegramId } from "../../services/customer.service";
import { getAvailableMeals, getMealById } from "../../services/meal.service";
import { notifyAdminsAboutOrder } from "../../services/notification.service";
import { formatMeal, formatMoney } from "../../utils/format";
import { parsePickupTime, parsePositiveInteger } from "../../utils/validation";
import type { BotContext } from "../types";
import { removeKeyboard } from "../keyboards/customer.keyboard";

export async function showOrderMealPicker(ctx: BotContext): Promise<void> {
  const meals = await getAvailableMeals();
  if (meals.length === 0) {
    await ctx.reply("No meals are available right now. Please check again later.");
    return;
  }

  await ctx.reply(
    "Choose a meal to pre-order:",
    Markup.inlineKeyboard(
      meals.map((meal) => [
        Markup.button.callback(
          `${meal.name} - ${formatMoney(meal.priceCents)}`,
          `order:meal:${meal.id}`,
        ),
      ]),
    ),
  );
}

export async function startOrder(ctx: BotContext): Promise<void> {
  delete ctx.session.order;
  await showOrderMealPicker(ctx);
}

export async function selectOrderMeal(ctx: BotContext, mealId: string): Promise<void> {
  const meal = await getMealById(mealId);
  if (!meal || !meal.isAvailable) {
    await ctx.answerCbQuery("That meal is no longer available.");
    return;
  }

  ctx.session.order = { step: "quantity", mealId };
  await ctx.answerCbQuery();
  await ctx.reply(`${formatMeal(meal)}\n\nEnter quantity.`);
}

export async function handleOrderText(
  bot: Telegraf<BotContext>,
  ctx: BotContext,
  text: string,
): Promise<boolean> {
  const order = ctx.session.order;
  if (!order) {
    return false;
  }

  if (order.step === "quantity") {
    if (!order.mealId) {
      await ctx.reply("Please choose a meal first with /order.");
      delete ctx.session.order;
      return true;
    }

    const quantity = parsePositiveInteger(text);
    if (!quantity) {
      await ctx.reply("Please enter a quantity between 1 and 99.");
      return true;
    }

    order.quantity = quantity;
    order.step = "pickupTime";
    await ctx.reply(
      "Enter pickup time, for example `in 30 minutes` or `2026-06-09 18:30`.",
      { parse_mode: "Markdown" },
    );
    return true;
  }

  if (order.step === "pickupTime") {
    const pickupTime = parsePickupTime(text);
    if (!pickupTime) {
      await ctx.reply("Please enter a future pickup time, for example `in 45 minutes`.", {
        parse_mode: "Markdown",
      });
      return true;
    }

    order.pickupTime = pickupTime.toISOString();
    order.step = "note";
    await ctx.reply("Optional: add a note for the restaurant or type Skip.", removeKeyboard());
    return true;
  }

  if (order.step === "note") {
    order.note = text.trim().toLowerCase() === "skip" ? undefined : text.trim();
    order.step = "confirm";
    await sendPendingSummary(ctx);
    return true;
  }

  return true;
}

export async function confirmOrder(bot: Telegraf<BotContext>, ctx: BotContext): Promise<void> {
  const draft = ctx.session.order;
  if (!ctx.from || !draft?.mealId || !draft.quantity || !draft.pickupTime) {
    await ctx.answerCbQuery("Order draft expired. Please start again.");
    delete ctx.session.order;
    return;
  }

  const customer = await findCustomerByTelegramId(ctx.from.id);
  if (!customer) {
    await ctx.answerCbQuery("Please register first.");
    delete ctx.session.order;
    return;
  }

  const order = await createOrder({
    customerId: customer.id,
    mealId: draft.mealId,
    quantity: draft.quantity,
    pickupTime: new Date(draft.pickupTime),
    note: draft.note,
  });

  delete ctx.session.order;
  await ctx.answerCbQuery();
  await ctx.reply("Order placed. Payment method: cash on pickup.");
  await notifyAdminsAboutOrder(bot, order);
}

export async function cancelOrderDraft(ctx: BotContext): Promise<void> {
  delete ctx.session.order;
  await ctx.answerCbQuery();
  await ctx.reply("Order cancelled.");
}

async function sendPendingSummary(ctx: BotContext): Promise<void> {
  const draft = ctx.session.order;
  if (!draft?.mealId || !draft.quantity || !draft.pickupTime) {
    await ctx.reply("Order draft is incomplete. Please use /order to start again.");
    delete ctx.session.order;
    return;
  }

  const meal = await getMealById(draft.mealId);
  if (!meal) {
    await ctx.reply("Meal was not found. Please use /order to start again.");
    delete ctx.session.order;
    return;
  }

  const total = meal.priceCents * draft.quantity;
  const lines = [
    "Order summary",
    `Meal: ${meal.name}`,
    `Quantity: ${draft.quantity}`,
    `Total: ${formatMoney(total)}`,
    `Pickup: ${new Date(draft.pickupTime).toLocaleString()}`,
    "Status: PENDING",
    draft.note ? `Note: ${draft.note}` : undefined,
  ]
    .filter(Boolean)
    .join("\n");

  await ctx.reply(
    lines,
    Markup.inlineKeyboard([
      [Markup.button.callback("Confirm order", "order:confirm")],
      [Markup.button.callback("Cancel", "order:cancel")],
    ]),
  );
}
