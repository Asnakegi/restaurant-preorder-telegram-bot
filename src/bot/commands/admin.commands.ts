import type { OrderStatus } from "@prisma/client";
import type { Telegraf } from "telegraf";
import { Markup } from "telegraf";
import { adminMenuKeyboard, orderStatusKeyboard } from "../keyboards/admin.keyboard";
import { isAdminTelegramId } from "../middlewares/admin.middleware";
import type { BotContext } from "../types";
import { createMeal, getAllMeals, setMealAvailability, updateMeal } from "../../services/meal.service";
import { getPendingOrders, updateOrderStatus } from "../../services/order.service";
import { notifyCustomerStatusChanged } from "../../services/notification.service";
import { formatMeal, formatOrderSummary, parseMoneyToCents } from "../../utils/format";
import { parsePositiveInteger } from "../../utils/validation";

export function registerAdminCommands(bot: Telegraf<BotContext>) {
  bot.command("admin", async (ctx) => {
    if (!isAdminTelegramId(ctx.from?.id)) {
      await ctx.reply("Admin access only.");
      return;
    }

    await ctx.reply("Admin menu", adminMenuKeyboard());
  });

  bot.command("addmeal", startAddMeal);
  bot.command("orders", showPendingOrders);
  bot.command("meals", showMealsForAdmin);
  bot.command("editmeal", editMealFromCommand);

  bot.action("admin:addmeal", startAddMeal);
  bot.action("admin:pending", showPendingOrders);
  bot.action("admin:meals", showMealsForAdmin);

  bot.action(/^meal:(enable|disable):(.+)$/, async (ctx) => {
    if (!isAdminTelegramId(ctx.from?.id)) {
      await ctx.answerCbQuery("Admin access only.");
      return;
    }

    const [, action, mealId] = ctx.match;
    const meal = await setMealAvailability(mealId, action === "enable");
    await ctx.answerCbQuery();
    await ctx.reply(`${meal.name} is now ${meal.isAvailable ? "available" : "disabled"}.`);
  });

  bot.action(/^status:(.+):(PENDING|ACCEPTED|PREPARING|READY|COMPLETED|CANCELLED)$/, async (ctx) => {
    if (!isAdminTelegramId(ctx.from?.id)) {
      await ctx.answerCbQuery("Admin access only.");
      return;
    }

    const [, orderId, status] = ctx.match;
    const order = await updateOrderStatus(orderId, status as OrderStatus);
    await ctx.answerCbQuery(`Order marked ${status}.`);
    await ctx.reply(formatOrderSummary(order));
    await notifyCustomerStatusChanged(bot, order);
  });
}

export async function handleAddMealText(ctx: BotContext, text: string): Promise<boolean> {
  const draft = ctx.session.addMeal;
  if (!draft) {
    return false;
  }

  if (!isAdminTelegramId(ctx.from?.id)) {
    delete ctx.session.addMeal;
    await ctx.reply("Admin access only.");
    return true;
  }

  if (draft.step === "name") {
    if (text.trim().length < 2) {
      await ctx.reply("Meal name must be at least 2 characters.");
      return true;
    }
    draft.name = text.trim();
    draft.step = "description";
    await ctx.reply("Enter meal description.");
    return true;
  }

  if (draft.step === "description") {
    draft.description = text.trim();
    draft.step = "price";
    await ctx.reply("Enter price, for example 8.50.");
    return true;
  }

  if (draft.step === "price") {
    const priceCents = parseMoneyToCents(text);
    if (!priceCents) {
      await ctx.reply("Enter a valid price, for example 8.50.");
      return true;
    }
    draft.priceCents = priceCents;
    draft.step = "category";
    await ctx.reply("Enter category.");
    return true;
  }

  if (draft.step === "category") {
    draft.category = text.trim();
    draft.step = "preparationMinutes";
    await ctx.reply("Enter preparation time in minutes.");
    return true;
  }

  if (draft.step === "preparationMinutes") {
    const minutes = parsePositiveInteger(text, 240);
    if (!minutes) {
      await ctx.reply("Enter preparation time between 1 and 240 minutes.");
      return true;
    }
    draft.preparationMinutes = minutes;
    draft.step = "photo";
    await ctx.reply("Optional: send a meal photo now, or type Skip.");
    return true;
  }

  if (draft.step === "photo" && text.trim().toLowerCase() === "skip") {
    await finishAddMeal(ctx);
    return true;
  }

  await ctx.reply("Please send a photo or type Skip.");
  return true;
}

export async function handleAddMealPhoto(ctx: BotContext): Promise<boolean> {
  const draft = ctx.session.addMeal;
  if (!draft || draft.step !== "photo") {
    return false;
  }

  if (!("photo" in ctx.message)) {
    return true;
  }

  const largestPhoto = ctx.message.photo[ctx.message.photo.length - 1];
  await finishAddMeal(ctx, largestPhoto.file_id);
  return true;
}

async function startAddMeal(ctx: BotContext): Promise<void> {
  if (!isAdminTelegramId(ctx.from?.id)) {
    await ctx.reply("Admin access only.");
    return;
  }

  ctx.session.addMeal = { step: "name" };
  await ctx.reply("Enter meal name.");
}

async function finishAddMeal(ctx: BotContext, photoFileId?: string): Promise<void> {
  const draft = ctx.session.addMeal;
  if (
    !draft?.name ||
    !draft.description ||
    !draft.priceCents ||
    !draft.category ||
    !draft.preparationMinutes
  ) {
    delete ctx.session.addMeal;
    await ctx.reply("Meal draft was incomplete. Please start again with /addmeal.");
    return;
  }

  const meal = await createMeal({
    name: draft.name,
    description: draft.description,
    priceCents: draft.priceCents,
    category: draft.category,
    preparationMinutes: draft.preparationMinutes,
    photoFileId,
  });

  delete ctx.session.addMeal;
  await ctx.reply(`Meal added:\n${formatMeal(meal)}`);
}

async function showPendingOrders(ctx: BotContext): Promise<void> {
  if (!isAdminTelegramId(ctx.from?.id)) {
    await ctx.reply("Admin access only.");
    return;
  }

  const orders = await getPendingOrders();
  if (orders.length === 0) {
    await ctx.reply("No pending orders.");
    return;
  }

  for (const order of orders) {
    await ctx.reply(formatOrderSummary(order), orderStatusKeyboard(order.id));
  }
}

async function showMealsForAdmin(ctx: BotContext): Promise<void> {
  if (!isAdminTelegramId(ctx.from?.id)) {
    await ctx.reply("Admin access only.");
    return;
  }

  const meals = await getAllMeals();
  if (meals.length === 0) {
    await ctx.reply("No meals yet. Use /addmeal.");
    return;
  }

  for (const meal of meals) {
    const toggleAction = meal.isAvailable ? "disable" : "enable";
    await ctx.reply(
      [
        `${formatMeal(meal)}`,
        `Available: ${meal.isAvailable ? "yes" : "no"}`,
        `ID: ${meal.id}`,
      ].join("\n"),
      Markup.inlineKeyboard([
        [Markup.button.callback(meal.isAvailable ? "Disable" : "Enable", `meal:${toggleAction}:${meal.id}`)],
      ]),
    );
  }
}

async function editMealFromCommand(ctx: BotContext): Promise<void> {
  if (!isAdminTelegramId(ctx.from?.id)) {
    await ctx.reply("Admin access only.");
    return;
  }

  const text = ctx.message && "text" in ctx.message ? ctx.message.text : "";
  const [, mealId, field, ...valueParts] = text.split(" ");
  const value = valueParts.join(" ").trim();

  if (!mealId || !field || !value) {
    await ctx.reply(
      [
        "Usage:",
        "/editmeal <meal_id> <field> <value>",
        "",
        "Fields: name, description, price, category, prep, available",
        "Example: /editmeal abc123 price 9.50",
      ].join("\n"),
    );
    return;
  }

  const normalizedField = field.toLowerCase();
  const data = buildMealUpdate(normalizedField, value);
  if (!data) {
    await ctx.reply("Invalid field or value. Use /editmeal without arguments for help.");
    return;
  }

  const meal = await updateMeal(mealId, data);
  await ctx.reply(`Meal updated:\n${formatMeal(meal)}\nAvailable: ${meal.isAvailable ? "yes" : "no"}`);
}

function buildMealUpdate(field: string, value: string) {
  if (field === "name") return { name: value };
  if (field === "description") return { description: value };
  if (field === "category") return { category: value };
  if (field === "price") {
    const priceCents = parseMoneyToCents(value);
    return priceCents ? { priceCents } : null;
  }
  if (field === "prep") {
    const preparationMinutes = parsePositiveInteger(value, 240);
    return preparationMinutes ? { preparationMinutes } : null;
  }
  if (field === "available") {
    if (["true", "yes", "1"].includes(value.toLowerCase())) return { isAvailable: true };
    if (["false", "no", "0"].includes(value.toLowerCase())) return { isAvailable: false };
  }

  return null;
}
