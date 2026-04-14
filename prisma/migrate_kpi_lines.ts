import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🔄 Migrating existing KPIs to all active lines...');

  const activeLines = await prisma.productionLine.findMany({
    where: { isActive: true },
    select: { code: true }
  });
  const lineCodes = activeLines.map(l => l.code);
  const targetLinesJson = JSON.stringify(lineCodes);

  const kpis = await prisma.kPIDefinition.findMany();
  
  for (const kpi of kpis) {
    // If targetLines is null or empty, assign to all current lines
    if (!kpi.targetLines || kpi.targetLines === '[]') {
      await prisma.kPIDefinition.update({
        where: { id: kpi.id },
        data: {
          targetLines: targetLinesJson,
          comparisonMode: 'NONE'
        }
      });
      console.log(` - Migrated KPI: ${kpi.name} to lines ${lineCodes.join(', ')}`);
    }
  }

  console.log('✅ Migration complete.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
