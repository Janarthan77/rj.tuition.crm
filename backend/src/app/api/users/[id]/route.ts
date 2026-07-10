import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { verifyAuth } from '@/lib/auth';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    try { await verifyAuth(request); } catch (e) { return NextResponse.json({ error: 'Unauthorized' }, { status: 401 }); }

    const { id } = await context.params;

    const user = await prisma.user.findUnique({
      where: { id },
      include: {
        features: true,
        _count: {
          select: { students: true, teachers: true }
        }
      }
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const { password: _, ...userWithoutPassword } = user;
    return NextResponse.json({ user: userWithoutPassword });
  } catch (error) {
    console.error('Error fetching user:', error);
    return NextResponse.json({ error: 'Failed to fetch user' }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    try { await verifyAuth(request); } catch (e) { return NextResponse.json({ error: 'Unauthorized' }, { status: 401 }); }

    const { id } = await context.params;
    const body = await request.json();
    const { role, isActive, plan, mobile } = body;

    const dataToUpdate: any = {};
    if (role !== undefined) dataToUpdate.role = role;
    if (isActive !== undefined) dataToUpdate.isActive = isActive;
    if (plan !== undefined) {
      dataToUpdate.plan = plan;

      const existingUser = await prisma.user.findUnique({ where: { id } });
      // If the plan is changed, reset the validity to 30 days from now
      if (existingUser && existingUser.plan !== plan) {
        const startDate = new Date();
        const endDate = new Date(startDate.getTime() + 30 * 24 * 60 * 60 * 1000);
        dataToUpdate.planStartDate = startDate;
        dataToUpdate.planEndDate = endDate;
      }
    }
    if (mobile !== undefined) dataToUpdate.mobile = mobile;

    const updatedUser = await prisma.user.update({
      where: { id },
      data: dataToUpdate,
    });

    const { password: _, ...userWithoutPassword } = updatedUser;
    return NextResponse.json({ user: userWithoutPassword });
  } catch (error) {
    console.error('Error updating user:', error);
    return NextResponse.json({ error: 'Failed to update user' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    try { await verifyAuth(request); } catch (e) { return NextResponse.json({ error: 'Unauthorized' }, { status: 401 }); }

    const { id } = await context.params;

    // ── Step 1: Resolve the target user and check role ──────────────────────
    const targetUser = await prisma.user.findUnique({
      where: { id },
      select: { id: true, role: true }
    });

    if (!targetUser) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const isOwner = targetUser.role === 'owner';

    // ── Step 2: Collect ALL user IDs to delete ──────────────────────────────
    // For owner: the owner + all sub-users (teachers, staff) linked via ownerId.
    // For non-owner: only the single user.
    const usersToDelete = await prisma.user.findMany({
      where: isOwner
        ? { OR: [{ id }, { ownerId: id }] }
        : { id },
      select: { id: true }
    });
    const userIds = usersToDelete.map(u => u.id);

    // ── Step 3: Collect ALL batch IDs belonging to this owner ───────────────
    const batches = await prisma.batch.findMany({
      where: { ownerId: id },
      select: { id: true }
    });
    const batchIds = batches.map(b => b.id);

    // ── Step 4: Collect ALL student IDs ────────────────────────────────────
    // For owner: every student enrolled in any of their batches, or taught by any
    // of their sub-users, or linked via userId.
    // For non-owner: only students with userId matching this user.
    let allStudentIds: string[] = [];
    if (isOwner) {
      const [byBatch, byTeacher, byUserId] = await Promise.all([
        batchIds.length > 0
          ? prisma.student.findMany({
              where: { Batches: { some: { id: { in: batchIds } } } },
              select: { id: true }
            })
          : [],
        prisma.student.findMany({
          where: { teacherId: { in: userIds } },
          select: { id: true }
        }),
        prisma.student.findMany({
          where: { userId: { in: userIds } },
          select: { id: true }
        }),
      ]);
      const seen = new Set<string>();
      for (const s of [...byBatch, ...byTeacher, ...byUserId]) seen.add(s.id);
      allStudentIds = Array.from(seen);
    } else {
      const students = await prisma.student.findMany({
        where: { userId: { in: userIds } },
        select: { id: true }
      });
      allStudentIds = students.map(s => s.id);
    }

    // ── Step 5: Collect parent IDs ──────────────────────────────────────────
    const parentWhere = isOwner
      ? {
          OR: [
            { userId: { in: userIds } },
            ...(allStudentIds.length > 0
              ? [{ students: { some: { id: { in: allStudentIds } } } }]
              : [])
          ]
        }
      : { userId: { in: userIds } };

    const parents = await prisma.parent.findMany({
      where: parentWhere,
      select: { id: true }
    });
    const parentIds = parents.map(p => p.id);

    // ── Step 6: Collect exam IDs for owned batches ──────────────────────────
    let examIds: string[] = [];
    if (batchIds.length > 0) {
      const exams = await prisma.exam.findMany({
        where: { batchId: { in: batchIds } },
        select: { id: true }
      });
      examIds = exams.map(e => e.id);
    }

    // ── Step 7: Build ordered Prisma transaction ────────────────────────────
    const ops: any[] = [];

    // --- 7a. Student child records ---
    if (allStudentIds.length > 0) {
      ops.push(prisma.fee.deleteMany({ where: { student_id: { in: allStudentIds } } }));
      ops.push(prisma.testResult.deleteMany({ where: { student_id: { in: allStudentIds } } }));
      ops.push(prisma.attendance.deleteMany({ where: { student_id: { in: allStudentIds } } }));
      ops.push(prisma.homework.deleteMany({ where: { student_id: { in: allStudentIds } } }));
      ops.push(prisma.homeworkSubmission.deleteMany({ where: { studentId: { in: allStudentIds } } }));
      ops.push(prisma.document.deleteMany({ where: { student_id: { in: allStudentIds } } }));
    }

    // --- 7b. Batch child records ---
    if (batchIds.length > 0) {
      if (examIds.length > 0) {
        ops.push(prisma.testResult.deleteMany({ where: { test_id: { in: examIds } } }));
        ops.push(prisma.exam.deleteMany({ where: { id: { in: examIds } } }));
      }
      ops.push(prisma.note.deleteMany({ where: { batchId: { in: batchIds } } }));
      // HomeworkAssignment cascades to HomeworkSubmission via schema onDelete: Cascade
      ops.push(prisma.homeworkAssignment.deleteMany({ where: { batchId: { in: batchIds } } }));
      ops.push(prisma.attendance.deleteMany({ where: { batchId: { in: batchIds } } }));
    }

    // --- 7c. Detach references before deleting profiles ---

    // Detach parent → student link
    if (parentIds.length > 0) {
      ops.push(prisma.student.updateMany({
        where: { parentId: { in: parentIds } },
        data: { parentId: null }
      }));
    }

    // Detach teacher → student links
    ops.push(prisma.student.updateMany({
      where: { teacherId: { in: userIds } },
      data: { teacherId: null }
    }));

    // Detach teacher → batch links
    ops.push(prisma.batch.updateMany({
      where: { teacherId: { in: userIds } },
      data: { teacherId: null }
    }));

    // Disconnect students from batches (M2M implicit join table) before deleting batches
    if (batchIds.length > 0 && allStudentIds.length > 0) {
      for (const batchId of batchIds) {
        ops.push(prisma.batch.update({
          where: { id: batchId },
          data: { Students: { set: [] } }
        }));
      }
    }

    // Break self-referencing ownerId chain so sub-users can be deleted
    ops.push(prisma.user.updateMany({
      where: { ownerId: { in: userIds } },
      data: { ownerId: null }
    }));

    // --- 7d. Delete profiles ---
    if (allStudentIds.length > 0) {
      ops.push(prisma.student.deleteMany({ where: { id: { in: allStudentIds } } }));
    }
    if (parentIds.length > 0) {
      ops.push(prisma.parent.deleteMany({ where: { id: { in: parentIds } } }));
    }
    if (batchIds.length > 0) {
      ops.push(prisma.batch.deleteMany({ where: { id: { in: batchIds } } }));
    }

    // --- 7e. User-level records ---
    ops.push(prisma.tuitionSettings.deleteMany({ where: { ownerId: { in: userIds } } }));
    ops.push(prisma.transaction.deleteMany({ where: { userId: { in: userIds } } }));
    ops.push(prisma.note.deleteMany({ where: { uploadedBy: { in: userIds } } }));
    ops.push(prisma.notification.deleteMany({ where: { user_id: { in: userIds } } }));
    ops.push(prisma.userFeature.deleteMany({ where: { userId: { in: userIds } } }));

    // --- 7f. Finally delete the user records ---
    ops.push(prisma.user.deleteMany({ where: { id: { in: userIds } } }));

    await prisma.$transaction(ops);

    return NextResponse.json({
      success: true,
      deleted: {
        users: userIds.length,
        students: allStudentIds.length,
        batches: batchIds.length,
        parents: parentIds.length,
      }
    });
  } catch (error) {
    console.error('Error deleting user:', error);
    return NextResponse.json({ error: 'Failed to delete user' }, { status: 500 });
  }
}
