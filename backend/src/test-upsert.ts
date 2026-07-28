import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
    const userId = "test-user-id";
    const query = "test-query";
    const normalized = query.toLowerCase();

    try {
      await prisma.searchHistory.upsert({
        where: {
          userId_query: {
            userId,
            query,
          },
        },
        update: {
          updatedAt: new Date(),
        },
        create: {
          userId,
          query,
        },
      });
      console.log("Upsert 1 successful");

      await prisma.popularSearchKeyword.upsert({
        where: {
          keyword: query,
        },
        update: {
          searchCount: { increment: 1 },
          lastSearched: new Date(),
        },
        create: {
          keyword: query,
          normalized,
          searchCount: 1,
        },
      });
      console.log("Upsert 2 successful");

      const histories = await prisma.searchHistory.findMany();
      console.log("Histories:", histories);
    } catch (error) {
      console.error("Error:", error);
    }
}

main().catch(console.error).finally(() => prisma.$disconnect());
