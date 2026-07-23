import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { verifyAuth } from '@/lib/auth';

export async function GET(request: Request) {
  try {
    let decoded;
    try { decoded = await verifyAuth(request); } catch (e) { return NextResponse.json({ error: 'Unauthorized' }, { status: 401 }); }
    const role = decoded.role as string;
    const where: any = {};

    if (role === 'student') {
      const student = await prisma.student.findFirst({ where: { userId: decoded.id as string }, include: { Batches: { select: { id: true } } } });
      if (!student) return NextResponse.json({ assignments: [] });
      where.batchId = { in: student.Batches.map(b => b.id) };
    } else if (role === 'parent') {
      const parent = await prisma.parent.findFirst({ where: { userId: decoded.id as string }, include: { students: { include: { Batches: { select: { id: true } } } } } });
      if (!parent) return NextResponse.json({ assignments: [] });
      const batchIds = parent.students.flatMap(s => s.Batches.map(b => b.id));
      where.batchId = { in: batchIds };
    } else if (role === 'teacher') {
      where.assignedBy = decoded.id as string;
    }
    // owner/admin see all

    const assignments = await prisma.homeworkAssignment.findMany({
      where,
      include: {
        Batch: { select: { name: true } },
        Submissions: { select: { id: true, studentId: true, status: true, score: true } }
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
    if (!['owner', 'teacher', 'admin'].includes(role)) {
      return NextResponse.json({ error: 'Forbidden: Only owners and teachers can assign homework.' }, { status: 403 });
    }

    const body = await request.json();
    const { title, subject, dueDate, instructions, batchId } = body;
    if (!title || !subject || !dueDate) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const assignment = await prisma.homeworkAssignment.create({
      data: { title, subject, dueDate, instructions, batchId: batchId || null, assignedBy: decoded.id as string },
      include: { Batch: { select: { name: true } } }
    });

    return NextResponse.json({ assignment }, { status: 201 });
  } catch (error) {
    console.error('Error creating homework:', error);
    return NextResponse.json({ error: 'Failed to create homework' }, { status: 500 });
  }
}
