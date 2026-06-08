import type { Customer } from "@prisma/client";
import { prisma } from "../prisma/client";

export interface RegisterCustomerInput {
  telegramId: number;
  username?: string;
  fullName: string;
  phone: string;
  address?: string;
}

export async function findCustomerByTelegramId(telegramId: number): Promise<Customer | null> {
  return prisma.customer.findUnique({
    where: { telegramId: BigInt(telegramId) },
  });
}

export async function registerCustomer(input: RegisterCustomerInput): Promise<Customer> {
  return prisma.customer.upsert({
    where: { telegramId: BigInt(input.telegramId) },
    update: {
      username: input.username,
      fullName: input.fullName,
      phone: input.phone,
      address: input.address,
    },
    create: {
      telegramId: BigInt(input.telegramId),
      username: input.username,
      fullName: input.fullName,
      phone: input.phone,
      address: input.address,
    },
  });
}
