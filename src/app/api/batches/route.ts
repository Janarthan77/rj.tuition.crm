import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { verifyAuth } from '@/lib/auth';

export async function GET(request: Request) {
  try {
    let decoded;
    try { decoded = await verifyAuth(request); } catch (e) { return NextResponse.json({ error: 'Unauthorized' }, { status: 401 }); }

    const role = decoded.role as string;
    const where: any = {};

    if (role === 'teacher') {
      // Teachers see only their own batches
      where.teacherId = decoded.id as string;
    } else if (role === 'student') {
      // Students see batches they are enrolled in
      const student = await prisma.student.findFirst({
        where: { userId: decoded.id as string },
        include: { Batches: { select: { id: true } } }
      });
      if (!student) return NextResponse.json({ batches: [] });
      where.id = { in: student.Batches.map((b: any) => b.id) };
    } else if (role === 'parent') {
      // Parents: blocked from batch management view (❌ per matrix)
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    // owner/admin see all

    const batches = await prisma.batch.findMany({
      where,
      include: {
        Teacher: { select: { id: true, name: true } },
        Subject: { select: { id: true, name: true } },
        Students: { select: { id: true, student_name: true } },
        _count: { select: { Students: true } }
      },
      orderBy: { name: 'asc' }
    });

    return NextResponse.json({ batches });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    let decoded;
    try { decoded = await verifyAuth(request); } catch (e) { return NextResponse.json({ error: 'Unauthorized' }, { status: 401 }); }

    const role = decoded.role as string;
    if (!['owner', 'admin'].includes(role)) {
      return NextResponse.json({ error: 'Forbidden: Only owners can create batches.' }, { status: 403 });
    }

    const body = await request.json();
    const { name, timings, capacity, teacherId, subjectId } = body;

    if (!name || !timings) {
      return NextResponse.json({ error: 'Missing required fields: name, timings' }, { status: 400 });
    }

    const ownerId = decoded.id as string;
    const batch = await prisma.batch.create({
      data: { name, timings, capacity: capacity || 30, teacherId, subjectId, ownerId },
      include: { Teacher: { select: { name: true } }, Subject: { select: { name: true } } }
    });

    return NextResponse.json({ batch }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    let decoded;
    try { decoded = await verifyAuth(request); } catch (e) { return NextResponse.json({ error: 'Unauthorized' }, { status: 401 }); }

    const role = decoded.role as string;
    if (!['owner', 'admin'].includes(role)) {
      return NextResponse.json({ error: 'Forbidden: Only owners can edit batches.' }, { status: 403 });
    }

    const body = await request.json();
    const { id, ...data } = body;
    if (!id) return NextResponse.json({ error: 'Missing batch id' }, { status: 400 });

    const batch = await prisma.batch.update({ where: { id }, data });
    return NextResponse.json({ batch });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
