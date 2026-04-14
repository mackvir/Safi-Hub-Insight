import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding Safi Hub Insight...');

  // 1. Create Default Admin
  const admin = await prisma.user.upsert({
    where: { openId: 'admin-user' },
    update: {},
    create: {
      openId: 'admin-user',
      name: 'Admin Safi',
      email: 'admin@ocp.ma',
      role: 'ADMIN',
    },
  });
  console.log('Admin user created:', admin.name);

  // 2. Create Default ADF
  const adf = await prisma.user.upsert({
    where: { openId: 'adf-user' },
    update: {},
    create: {
      openId: 'adf-user',
      name: 'ADF PS3',
      email: 'adf@ocp.ma',
      role: 'ADF',
    },
  });
  console.log('ADF user created:', adf.name);

  // 3. Create Basic KPIs
  const kpis = [
    {
      name: 'TRG',
      description: 'Taux de Rendement Global',
      unit: '%',
      formula: '(production_realisee / production_nominale) * 100',
      warningThreshold: 85,
      criticalThreshold: 75,
    },
    {
      name: 'Consommation_Specifique',
      description: 'Consommation de soufre par tonne de produit',
      unit: 'T/T',
      formula: 'soufre_entree / production_realisee',
      warningThreshold: 0.35,
      criticalThreshold: 0.40,
    },
  ];

  for (const kpi of kpis) {
    await prisma.kPIDefinition.upsert({
      where: { name: kpi.name },
      update: kpi,
      create: kpi,
    });
  }
  console.log('KPIs seeded.');

  // 4. Create Initial Counters for today
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const counters = [
    { name: 'production_realisee', value: 2150, line: 'PS3', date: today },
    { name: 'production_nominale', value: 2300, line: 'PS3', date: today },
    { name: 'soufre_entree', value: 720, line: 'PS3', date: today },
    { name: 'production_realisee', value: 2280, line: 'PS4', date: today },
    { name: 'production_nominale', value: 2300, line: 'PS4', date: today },
    { name: 'soufre_entree', value: 752, line: 'PS4', date: today },
  ];

  for (const counter of counters) {
    await prisma.counter.upsert({
      where: {
        name_line_date: {
          name: counter.name,
          line: counter.line,
          date: counter.date,
        },
      },
      update: { value: counter.value },
      create: counter,
    });
  }
  console.log('Initial counters seeded.');

  console.log('Seeding completed successfully.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
