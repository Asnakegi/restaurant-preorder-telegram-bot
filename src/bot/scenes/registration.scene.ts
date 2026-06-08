import type { BotContext } from "../types";
import { mainMenuKeyboard, removeKeyboard, skipKeyboard } from "../keyboards/customer.keyboard";
import { findCustomerByTelegramId, registerCustomer } from "../../services/customer.service";
import { isValidPhone } from "../../utils/validation";

export async function ensureRegistered(ctx: BotContext): Promise<boolean> {
  if (!ctx.from) {
    await ctx.reply("Telegram user information is missing. Please try again.");
    return false;
  }

  const customer = await findCustomerByTelegramId(ctx.from.id);
  if (customer) {
    return true;
  }

  ctx.session.registration = { step: "fullName" };
  await ctx.reply("Welcome! Please enter your full name.", removeKeyboard());
  return false;
}

export async function startRegistration(ctx: BotContext): Promise<void> {
  if (!ctx.from) {
    await ctx.reply("Telegram user information is missing. Please try again.");
    return;
  }

  const customer = await findCustomerByTelegramId(ctx.from.id);
  if (customer) {
    await ctx.reply(`Welcome back, ${customer.fullName}.`, mainMenuKeyboard());
    return;
  }

  ctx.session.registration = { step: "fullName" };
  await ctx.reply("Welcome! Please enter your full name.", removeKeyboard());
}

export async function handleRegistrationText(ctx: BotContext, text: string): Promise<boolean> {
  const registration = ctx.session.registration;
  if (!registration || !ctx.from) {
    return false;
  }

  if (registration.step === "fullName") {
    if (text.trim().length < 2) {
      await ctx.reply("Please enter your full name.");
      return true;
    }

    registration.fullName = text.trim();
    registration.step = "phone";
    await ctx.reply("Great. Please enter your phone number.");
    return true;
  }

  if (registration.step === "phone") {
    if (!isValidPhone(text)) {
      await ctx.reply("Please enter a valid phone number, for example +251900000000.");
      return true;
    }

    registration.phone = text.trim();
    registration.step = "address";
    await ctx.reply("Optional: send your pickup location/address or tap Skip.", skipKeyboard());
    return true;
  }

  const address = text.trim().toLowerCase() === "skip" ? undefined : text.trim();
  const customer = await registerCustomer({
    telegramId: ctx.from.id,
    username: ctx.from.username,
    fullName: registration.fullName ?? ctx.from.first_name,
    phone: registration.phone ?? "",
    address,
  });

  delete ctx.session.registration;
  await ctx.reply(`Registration complete. Welcome, ${customer.fullName}!`, mainMenuKeyboard());
  return true;
}
