import type { Meal, Order, OrderItem, OrderStatus } from "@prisma/client";
import { prisma } from "../prisma/client";

export type OrderWithDetails = Order & {
  customer: {
    telegramId: bigint;
    username: string | null;
    fullName: string;
    phone: string;
  };
  items: Array<OrderItem & { meal: Meal }>;
};

export interface CreateOrderInput {
  customerId: string;
  mealId: string;
  quantity: number;
  pickupTime: Date;
  note?: string;
}

export async function createOrder(input: CreateOrderInput): Promise<OrderWithDetails> {
  const meal = await prisma.meal.findFirst({
    where: { id: input.mealId, isAvailable: true },
  });

  if (!meal) {
    throw new Error("Meal is not available.");
  }

  const totalCents = meal.priceCents * input.quantity;

  return prisma.order.create({
    data: {
      customerId: input.customerId,
      pickupTime: input.pickupTime,
      note: input.note,
      totalCents,
      items: {
        create: {
          mealId: meal.id,
          quantity: input.quantity,
          unitPriceCents: meal.priceCents,
        },
      },
    },
    include: orderInclude,
  });
}

export async function getCustomerOrders(customerId: string): Promise<OrderWithDetails[]> {
  return prisma.order.findMany({
    where: { customerId },
    orderBy: { createdAt: "desc" },
    take: 10,
    include: orderInclude,
  });
}

export async function getPendingOrders(): Promise<OrderWithDetails[]> {
  return prisma.order.findMany({
    where: { status: "PENDING" },
    orderBy: { createdAt: "asc" },
    include: orderInclude,
  });
}

export async function updateOrderStatus(
  orderId: string,
  status: OrderStatus,
): Promise<OrderWithDetails> {
  return prisma.order.update({
    where: { id: orderId },
    data: { status },
    include: orderInclude,
  });
}

export async function getOrderById(orderId: string): Promise<OrderWithDetails | null> {
  return prisma.order.findUnique({
    where: { id: orderId },
    include: orderInclude,
  });
}

const orderInclude = {
  customer: {
    select: {
      telegramId: true,
      username: true,
      fullName: true,
      phone: true,
    },
  },
  items: {
    include: {
      meal: true,
    },
  },
} as const;
