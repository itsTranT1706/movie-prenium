import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
    const h = await prisma.searchHistory.findMany();
    console.log(h);
}

main().catch(console.error).finally(() => prisma.$disconnect());
