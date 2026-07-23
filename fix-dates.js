const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  const users = await prisma.user.findMany({
    where: {
      planEndDate: null,
    },
  });

  console.log(`Found ${users.length} users with missing planEndDate.`);

  for (const user of users) {
    const endDate = new Date(user.planStartDate.getTime() + 30 * 24 * 60 * 60 * 1000);
    await prisma.user.update({
      where: { id: user.id },
      data: { planEndDate: endDate },
    });
    console.log(`Updated user ${user.name} with planEndDate: ${endDate}`);
  }
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
