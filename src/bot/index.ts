import { Telegraf, session } from "telegraf";
import { env } from "../config/env";
import { prisma } from "../prisma/client";
import { logger } from "../utils/logger";
import { registerAdminCommands, handleAddMealPhoto, handleAddMealText } from "./commands/admin.commands";
import { registerCustomerCommands } from "./commands/customer.commands";
import { confirmOrder, cancelOrderDraft, handleOrderText, selectOrderMeal } from "./scenes/order.scene";
import { handleRegistrationText } from "./scenes/registration.scene";
import type { BotContext, SessionData } from "./types";

const bot = new Telegraf<BotContext>(env.BOT_TOKEN);

bot.use(
  session({
    defaultSession: (): SessionData => ({}),
  }),
);

bot.telegram
  .setMyCommands([
    { command: "start", description: "Register or open the main menu" },
    { command: "menu", description: "View available meals" },
    { command: "order", description: "Place a pre-order" },
    { command: "myorders", description: "View recent orders" },
    { command: "help", description: "Get help" },
    { command: "admin", description: "Admin menu" },
    { command: "orders", description: "View pending orders" },
    { command: "addmeal", description: "Add a restaurant meal" },
    { command: "meals", description: "Manage meals" },
  ])
  .catch((error) => logger.warn("Failed to set Telegram commands", { error }));

registerCustomerCommands(bot);
registerAdminCommands(bot);

bot.action(/^order:meal:(.+)$/, async (ctx) => {
  await selectOrderMeal(ctx, ctx.match[1]);
});

bot.action("order:confirm", async (ctx) => {
  await confirmOrder(bot, ctx);
});

bot.action("order:cancel", cancelOrderDraft);

bot.on("photo", async (ctx, next) => {
  if (await handleAddMealPhoto(ctx)) {
    return;
  }
  return next();
});

bot.on("text", async (ctx) => {
  const text = ctx.message.text;

  if (await handleRegistrationText(ctx, text)) return;
  if (await handleAddMealText(ctx, text)) return;
  if (await handleOrderText(bot, ctx, text)) return;

  await ctx.reply("Please choose an option from the menu or use /help.");
});

bot.catch((error, ctx) => {
  logger.error("Bot update failed", {
    updateId: ctx.update.update_id,
    error,
  });
  void ctx.reply("Sorry, something went wrong. Please try again.");
});

async function shutdown(signal: string) {
  logger.info(`Received ${signal}, shutting down`);
  bot.stop(signal);
  await prisma.$disconnect();
  process.exit(0);
}

process.once("SIGINT", () => void shutdown("SIGINT"));
process.once("SIGTERM", () => void shutdown("SIGTERM"));

bot
  .launch()
  .then(() => logger.info(`${env.RESTAURANT_NAME} bot started`))
  .catch(async (error) => {
    logger.error("Failed to start bot", { error });
    await prisma.$disconnect();
    process.exit(1);
  });
