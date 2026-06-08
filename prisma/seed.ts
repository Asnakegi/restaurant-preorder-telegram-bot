import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  await prisma.meal.createMany({
    data: [
      {
        name: "House Burger",
        description: "Beef patty, cheese, lettuce, tomato, and house sauce.",
        priceCents: 850,
        category: "Burgers",
        preparationMinutes: 15,
      },
      {
        name: "Chicken Wrap",
        description: "Grilled chicken, fresh vegetables, and garlic sauce.",
        priceCents: 700,
        category: "Wraps",
        preparationMinutes: 12,
      },
      {
        name: "Vegetable Pasta",
        description: "Pasta with seasonal vegetables and tomato basil sauce.",
        priceCents: 900,
        category: "Pasta",
        preparationMinutes: 20,
      },
    ],
    skipDuplicates: true,
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
