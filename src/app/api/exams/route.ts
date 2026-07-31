import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { verifyAuth, resolveOwnerId } from '@/lib/auth';

export async function GET(request: Request) {
  try {
    let decoded;
    try {
      decoded = await verifyAuth(request);
    } catch (e) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const role = decoded.role as string;
    const ownerId = resolveOwnerId(decoded);
    const where: any = {};

    if (role === 'student') {
      const student = await prisma.student.findFirst({
        where: { userId: decoded.id as string },
        include: { Batches: { select: { id: true } } }
      });
      if (!student) return NextResponse.json({ exams: [] });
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
      if (!parent || !parent.students.length) return NextResponse.json({ exams: [] });
      const batchIds = parent.students.flatMap(s => s.Batches.map(b => b.id));
      where.batchId = { in: batchIds };
    } else if (role === 'teacher') {
      const batches = await prisma.batch.findMany({
        where: { teacherId: decoded.id as string },
        select: { id: true }
      });
      where.batchId = { in: batches.map(b => b.id) };
    } else if (role === 'admin' && ownerId) {
      where.OR = [
        { Subject: { ownerId } },
        { subjectId: null }
      ];
    }

    const exams = await prisma.exam.findMany({
      where,
      include: {
        Subject: true,
        TestResult: {
          include: {
            Student: true
          }
        }
      },
      orderBy: {
        test_date: 'desc'
      }
    });

    return NextResponse.json({ exams });
  } catch (error) {
    console.error('Error fetching exams:', error);
    return NextResponse.json({ error: 'Failed to fetch exams' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    let decoded;
    try {
      decoded = await verifyAuth(request);
    } catch (e) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const role = decoded.role as string;
    if (!['admin', 'teacher', 'superadmin'].includes(role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const exam = await prisma.exam.create({
      data: {
        title: body.title,
        subjectId: body.subjectId || null,
        batchId: body.batchId || null,
        total_marks: Number(body.total_marks) || 100,
        test_date: body.test_date,
        isPublished: body.isPublished || false,
      },
      include: {
        Subject: true,
        TestResult: { include: { Student: true } }
      }
    });

    return NextResponse.json({ exam }, { status: 201 });
  } catch (error) {
    console.error('Error creating exam:', error);
    return NextResponse.json({ error: 'Failed to create exam' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    let decoded;
    try {
      decoded = await verifyAuth(request);
    } catch (e) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const role = decoded.role as string;
    if (!['admin', 'teacher', 'superadmin'].includes(role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const { id, title, subjectId, batchId, total_marks, test_date, isPublished, results } = body;

    if (!id) {
      return NextResponse.json({ error: 'Missing exam id' }, { status: 400 });
    }

    const updateData: any = {};
    if (title !== undefined) updateData.title = title;
    if (subjectId !== undefined) updateData.subjectId = subjectId || null;
    if (batchId !== undefined) updateData.batchId = batchId || null;
    if (total_marks !== undefined) updateData.total_marks = Number(total_marks);
    if (test_date !== undefined) updateData.test_date = test_date;
    if (isPublished !== undefined) updateData.isPublished = Boolean(isPublished);

    if (Object.keys(updateData).length > 0) {
      await prisma.exam.update({
        where: { id },
        data: updateData
      });
    }

    if (Array.isArray(results) && results.length > 0) {
      for (const resItem of results) {
        const { student_id, marks } = resItem;
        if (!student_id || marks === undefined) continue;

        const existingRes = await prisma.testResult.findFirst({
          where: { test_id: id, student_id }
        });

        if (existingRes) {
          await prisma.testResult.update({
            where: { id: existingRes.id },
            data: { marks: Number(marks) }
          });
        } else {
          await prisma.testResult.create({
            data: {
              test_id: id,
              student_id,
              marks: Number(marks)
            }
          });
        }
      }
    }

    const fullExam = await prisma.exam.findUnique({
      where: { id },
      include: {
        Subject: true,
        TestResult: { include: { Student: true } }
      }
    });

    return NextResponse.json({ exam: fullExam });
  } catch (error) {
    console.error('Error updating exam:', error);
    return NextResponse.json({ error: 'Failed to update exam' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    let decoded;
    try {
      decoded = await verifyAuth(request);
    } catch (e) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const role = decoded.role as string;
    if (!['admin', 'superadmin'].includes(role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Missing exam id' }, { status: 400 });
    }

    await prisma.testResult.deleteMany({
      where: { test_id: id }
    });

    await prisma.exam.delete({
      where: { id }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting exam:', error);
    return NextResponse.json({ error: 'Failed to delete exam' }, { status: 500 });
  }
}
