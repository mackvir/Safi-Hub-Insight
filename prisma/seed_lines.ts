import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding production lines...');

  const lines = [
    { name: 'Sulfurique 3', code: 'PS3', description: 'Unité de production de soufre liquide 3' },
    { name: 'Sulfurique 4', code: 'PS4', description: 'Unité de production de soufre liquide 4' },
  ];

  for (const line of lines) {
    await prisma.productionLine.upsert({
      where: { code: line.code },
      update: {},
      create: line,
    });
    console.log(` - Line seeded: ${line.code}`);
  }

  console.log('✅ Seeding complete.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
