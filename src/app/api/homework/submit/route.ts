import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { verifyAuth } from '@/lib/auth';

export async function POST(request: Request) {
  try {
    let decoded;
    try { decoded = await verifyAuth(request); } catch (e) { return NextResponse.json({ error: 'Unauthorized' }, { status: 401 }); }

    const role = decoded.role as string;
    if (!['student', 'admin', 'teacher', 'superadmin'].includes(role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const { assignmentId, studentId, status, score } = body;
    if (!assignmentId || !studentId) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // If student role, ensure they can only submit for themselves
    if (role === 'student') {
      const student = await prisma.student.findFirst({ where: { userId: decoded.id as string } });
      if (!student || student.id !== studentId) {
        return NextResponse.json({ error: 'Forbidden: Cannot submit for another student.' }, { status: 403 });
      }
    }

    const existing = await prisma.homeworkSubmission.findFirst({
      where: { assignmentId, studentId }
    });

    let submission;
    if (existing) {
      submission = await prisma.homeworkSubmission.update({
        where: { id: existing.id },
        data: {
          status: status || 'Completed',
          score: score !== undefined ? Number(score) : existing.score,
          submittedAt: new Date()
        }
      });
    } else {
      submission = await prisma.homeworkSubmission.create({
        data: {
          assignmentId,
          studentId,
          status: status || 'Completed',
          score: score !== undefined ? Number(score) : null,
          submittedAt: new Date()
        }
      });
    }

    return NextResponse.json({ submission }, { status: 201 });
  } catch (error) {
    console.error('Error submitting homework:', error);
    return NextResponse.json({ error: 'Failed to submit homework' }, { status: 500 });
  }
}
