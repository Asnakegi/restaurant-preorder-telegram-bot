import { Markup } from "telegraf";

export function mainMenuKeyboard() {
  return Markup.keyboard([
    ["View Menu", "Place Order"],
    ["My Orders", "Contact Restaurant"],
    ["Help"],
  ]).resize();
}

export function skipKeyboard() {
  return Markup.keyboard([["Skip"]]).resize();
}

export function removeKeyboard() {
  return Markup.removeKeyboard();
}
