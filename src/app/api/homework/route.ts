import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { verifyAuth, resolveOwnerId } from '@/lib/auth';

export async function GET(request: Request) {
  try {
    let decoded;
    try { decoded = await verifyAuth(request); } catch (e) { return NextResponse.json({ error: 'Unauthorized' }, { status: 401 }); }
    const role = decoded.role as string;
    const ownerId = resolveOwnerId(decoded);
    const where: any = {};

    if (role === 'student') {
      const student = await prisma.student.findFirst({ where: { userId: decoded.id as string }, include: { Batches: { select: { id: true } } } });
      if (!student) return NextResponse.json({ assignments: [] });
      where.batchId = { in: student.Batches.map(b => b.id) };
    } else if (role === 'parent') {
      const parent = await prisma.parent.findFirst({
        where: {
          OR: [
            { userId: decoded.id as string },
            { id: decoded.id as string },
            { User: { id: decoded.id as string } }
          ]
        },
        include: { students: { include: { Batches: { select: { id: true } } } } }
      });
      if (!parent || !parent.students.length) return NextResponse.json({ assignments: [] });
      const batchIds = parent.students.flatMap(s => s.Batches.map(b => b.id));
      where.batchId = { in: batchIds };
    } else if (role === 'teacher') {
      where.assignedBy = decoded.id as string;
    } else if (role === 'admin' && ownerId) {
      where.OR = [
        { Batch: { ownerId } },
        { batchId: null }
      ];
    }

    const assignments = await prisma.homeworkAssignment.findMany({
      where,
      include: {
        Batch: { select: { id: true, name: true } },
        Submissions: { select: { id: true, studentId: true, status: true, score: true, submittedAt: true } }
      },
      orderBy: { createdAt: 'desc' }
    });

    return NextResponse.json({ assignments });
  } catch (error) {
    console.error('Error fetching homework:', error);
    return NextResponse.json({ error: 'Failed to fetch homework' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    let decoded;
    try { decoded = await verifyAuth(request); } catch (e) { return NextResponse.json({ error: 'Unauthorized' }, { status: 401 }); }

    const role = decoded.role as string;
    if (!['admin', 'teacher', 'superadmin'].includes(role)) {
      return NextResponse.json({ error: 'Forbidden: Only admins and teachers can assign homework.' }, { status: 403 });
    }

    const body = await request.json();
    const { title, subject, dueDate, instructions, batchId } = body;
    if (!title || !dueDate) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const assignment = await prisma.homeworkAssignment.create({
      data: { 
        title, 
        subject: subject || 'General', 
        dueDate, 
        instructions: instructions || null, 
        batchId: batchId || null, 
        assignedBy: decoded.id as string 
      },
      include: { Batch: { select: { id: true, name: true } } }
    });

    return NextResponse.json({ assignment }, { status: 201 });
  } catch (error) {
    console.error('Error creating homework:', error);
    return NextResponse.json({ error: 'Failed to create homework' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    let decoded;
    try { decoded = await verifyAuth(request); } catch (e) { return NextResponse.json({ error: 'Unauthorized' }, { status: 401 }); }

    const role = decoded.role as string;
    if (!['admin', 'teacher', 'superadmin'].includes(role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Missing homework assignment id' }, { status: 400 });
    }

    await prisma.homeworkSubmission.deleteMany({
      where: { assignmentId: id }
    });

    await prisma.homeworkAssignment.delete({
      where: { id }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting homework assignment:', error);
    return NextResponse.json({ error: 'Failed to delete homework' }, { status: 500 });
  }
}
