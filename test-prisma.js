const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  try {
    console.log('Testing HomeworkAssignment query...');
    const assignments = await prisma.homeworkAssignment.findMany({
      include: {
        Batch: { select: { name: true } },
        Submissions: { select: { id: true, studentId: true, status: true, score: true } }
      },
      orderBy: { createdAt: 'desc' },
      take: 5
    });
    console.log('Query successful. Found:', assignments.length);
  } catch (err) {
    console.error('Error in HomeworkAssignment query:', err);
  } finally {
    await prisma.$disconnect();
  }
}

main();
