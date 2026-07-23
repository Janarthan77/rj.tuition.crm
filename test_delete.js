const { PrismaClient } = require('@prisma/client');
const { Pool } = require('pg');
const { PrismaPg } = require('@prisma/adapter-pg');
require('dotenv').config();

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function executeDelete() {
  const id = 'cmr96zwiq0000fww4icbjrfr2';
  try {
    const usersToDelete = await prisma.user.findMany({
      where: { OR: [{ id }, { ownerId: id }] },
      select: { id: true }
    });
    const userIds = usersToDelete.map(u => u.id);
    if (userIds.length === 0) return console.log('User not found');

    const students = await prisma.student.findMany({ where: { userId: { in: userIds } }, select: { id: true } });
    const studentIds = students.map(s => s.id);

    const parents = await prisma.parent.findMany({ where: { userId: { in: userIds } }, select: { id: true } });
    const parentIds = parents.map(p => p.id);

    const batches = await prisma.batch.findMany({ where: { ownerId: { in: userIds } }, select: { id: true } });
    const batchIds = batches.map(b => b.id);

    let examIds = [];
    if (batchIds.length > 0) {
      const exams = await prisma.exam.findMany({ where: { batchId: { in: batchIds } }, select: { id: true } });
      examIds = exams.map(e => e.id);
    }

    const operations = [];

    if (studentIds.length > 0) {
      operations.push(prisma.fee.deleteMany({ where: { student_id: { in: studentIds } } }));
      operations.push(prisma.testResult.deleteMany({ where: { student_id: { in: studentIds } } }));
      operations.push(prisma.attendance.deleteMany({ where: { student_id: { in: studentIds } } }));
      operations.push(prisma.homework.deleteMany({ where: { student_id: { in: studentIds } } }));
      operations.push(prisma.homeworkSubmission.deleteMany({ where: { studentId: { in: studentIds } } }));
      operations.push(prisma.document.deleteMany({ where: { student_id: { in: studentIds } } }));
    }

    if (batchIds.length > 0) {
      if (examIds.length > 0) {
        operations.push(prisma.testResult.deleteMany({ where: { test_id: { in: examIds } } }));
        operations.push(prisma.exam.deleteMany({ where: { id: { in: examIds } } }));
      }
      operations.push(prisma.note.deleteMany({ where: { batchId: { in: batchIds } } }));
      operations.push(prisma.homeworkAssignment.deleteMany({ where: { batchId: { in: batchIds } } }));
      operations.push(prisma.attendance.deleteMany({ where: { batchId: { in: batchIds } } }));
    }

    if (parentIds.length > 0) {
      operations.push(prisma.student.updateMany({ where: { parentId: { in: parentIds } }, data: { parentId: null } }));
    }
    operations.push(prisma.student.updateMany({ where: { teacherId: { in: userIds } }, data: { teacherId: null } }));
    operations.push(prisma.batch.updateMany({ where: { teacherId: { in: userIds } }, data: { teacherId: null } }));
    operations.push(prisma.user.updateMany({ where: { ownerId: { in: userIds } }, data: { ownerId: null } }));

    if (studentIds.length > 0) operations.push(prisma.student.deleteMany({ where: { id: { in: studentIds } } }));
    if (parentIds.length > 0) operations.push(prisma.parent.deleteMany({ where: { id: { in: parentIds } } }));
    if (batchIds.length > 0) operations.push(prisma.batch.deleteMany({ where: { id: { in: batchIds } } }));

    operations.push(prisma.tuitionSettings.deleteMany({ where: { ownerId: { in: userIds } } }));
    operations.push(prisma.transaction.deleteMany({ where: { userId: { in: userIds } } }));
    operations.push(prisma.note.deleteMany({ where: { uploadedBy: { in: userIds } } }));
    operations.push(prisma.notification.deleteMany({ where: { user_id: { in: userIds } } }));
    operations.push(prisma.userFeature.deleteMany({ where: { userId: { in: userIds } } }));
    operations.push(prisma.user.deleteMany({ where: { id: { in: userIds } } }));

    console.log("Executing transaction...");
    await prisma.$transaction(operations);
    console.log("Success!");
  } catch (error) {
    console.error("Prisma Error:", error.message);
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}
executeDelete();
