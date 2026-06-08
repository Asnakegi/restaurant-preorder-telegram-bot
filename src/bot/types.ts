import type { Context, SessionFlavor } from "telegraf";

export type RegistrationStep = "fullName" | "phone" | "address";
export type AddMealStep =
  | "name"
  | "description"
  | "price"
  | "category"
  | "preparationMinutes"
  | "photo";
export type OrderStep = "quantity" | "pickupTime" | "note" | "confirm";

export interface SessionData {
  registration?: {
    step: RegistrationStep;
    fullName?: string;
    phone?: string;
  };
  addMeal?: {
    step: AddMealStep;
    name?: string;
    description?: string;
    priceCents?: number;
    category?: string;
    preparationMinutes?: number;
  };
  order?: {
    step: OrderStep;
    mealId?: string;
    quantity?: number;
    pickupTime?: string;
    note?: string;
  };
}

export type BotContext = Context & SessionFlavor<SessionData>;
