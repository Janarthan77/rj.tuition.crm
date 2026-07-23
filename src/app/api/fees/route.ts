import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { verifyAuth } from '@/lib/auth';
import { sendWhatsAppMessage } from '@/lib/whatsapp';

export async function GET(request: Request) {
  try {
    let decoded;
    try { decoded = await verifyAuth(request); } catch (e) { return NextResponse.json({ error: 'Unauthorized' }, { status: 401 }); }

    const role = decoded.role as string;
    const where: any = {};

    if (role === 'student') {
      const student = await prisma.student.findFirst({ where: { userId: decoded.id as string } });
      if (!student) return NextResponse.json({ fees: [] });
      where.student_id = student.id;
    } else if (role === 'parent') {
      const parent = await prisma.parent.findFirst({ where: { userId: decoded.id as string }, include: { students: { select: { id: true } } } });
      if (!parent) return NextResponse.json({ fees: [] });
      where.student_id = { in: parent.students.map((s: any) => s.id) };
    } else if (role === 'teacher') {
      const batches = await prisma.batch.findMany({ where: { teacherId: decoded.id as string }, include: { Students: { select: { id: true } } } });
      const studentIds = batches.flatMap((b: any) => b.Students.map((s: any) => s.id));
      where.student_id = { in: studentIds };
    }
    // owner/admin see all

    const fees = await prisma.fee.findMany({
      where,
      include: { Student: true },
      orderBy: { payment_date: 'desc' }
    });

    return NextResponse.json({ fees });
  } catch (error) {
    console.error('Error fetching fees:', error);
    return NextResponse.json({ error: 'Failed to fetch fees' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    let decoded;
    try { decoded = await verifyAuth(request); } catch (e) { return NextResponse.json({ error: 'Unauthorized' }, { status: 401 }); }

    const role = decoded.role as string;
    if (!['owner', 'admin'].includes(role)) {
      return NextResponse.json({ error: 'Forbidden: Only owners can manage fees.' }, { status: 403 });
    }

    const body = await request.json();
    const { student_id, amount, paid_amount, due_amount, payment_date } = body;

    if (!student_id || amount === undefined || paid_amount === undefined || due_amount === undefined) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const fee = await prisma.fee.create({
      data: { student_id, amount, paid_amount, due_amount, payment_date },
      include: { Student: { include: { Parent: true } } }
    });

    if (fee.Student?.Parent?.mobile) {
      const message = `Vanakkam. This is a fee update for ${fee.Student.student_name}. Total: ₹${amount}, Paid: ₹${paid_amount}, Due: ₹${due_amount}. Thank you.`;
      sendWhatsAppMessage(fee.Student.Parent.mobile, message).catch(console.error);
    }

    return NextResponse.json({ fee }, { status: 201 });
  } catch (error) {
    console.error('Error creating fee:', error);
    return NextResponse.json({ error: 'Failed to create fee' }, { status: 500 });
  }
}
