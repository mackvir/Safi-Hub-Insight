import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding administrative structure...');

  const pages = [
    { title: 'Process', slug: 'process', order: 1, icon: 'Settings2' },
    { title: 'Managérial', slug: 'managerial', order: 2, icon: 'BarChart' },
    { title: 'Opérationnel', slug: 'operational-view', order: 3, icon: 'Activity' },
  ];

  for (const page of pages) {
    await prisma.dashboardPage.upsert({
      where: { slug: page.slug },
      update: {},
      create: page,
    });
    console.log(` - Page Created: ${page.title}`);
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
