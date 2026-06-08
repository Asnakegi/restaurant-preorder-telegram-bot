import type { Meal } from "@prisma/client";
import { prisma } from "../prisma/client";

export interface CreateMealInput {
  name: string;
  description: string;
  priceCents: number;
  category: string;
  preparationMinutes: number;
  photoFileId?: string;
}

export async function createMeal(input: CreateMealInput): Promise<Meal> {
  return prisma.meal.create({ data: input });
}

export async function getAvailableMeals(): Promise<Meal[]> {
  return prisma.meal.findMany({
    where: { isAvailable: true },
    orderBy: [{ category: "asc" }, { name: "asc" }],
  });
}

export async function getAllMeals(): Promise<Meal[]> {
  return prisma.meal.findMany({
    orderBy: [{ isAvailable: "desc" }, { category: "asc" }, { name: "asc" }],
  });
}

export async function getMealById(id: string): Promise<Meal | null> {
  return prisma.meal.findUnique({ where: { id } });
}

export async function setMealAvailability(id: string, isAvailable: boolean): Promise<Meal> {
  return prisma.meal.update({
    where: { id },
    data: { isAvailable },
  });
}

export async function updateMeal(
  id: string,
  data: Partial<CreateMealInput> & { isAvailable?: boolean },
): Promise<Meal> {
  return prisma.meal.update({
    where: { id },
    data,
  });
}
