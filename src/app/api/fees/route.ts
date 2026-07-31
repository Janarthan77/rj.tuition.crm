import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { verifyAuth, resolveOwnerId } from '@/lib/auth';
import { sendWhatsAppMessage } from '@/lib/whatsapp';

export async function GET(request: Request) {
  try {
    let decoded;
    try { decoded = await verifyAuth(request); } catch (e) { return NextResponse.json({ error: 'Unauthorized' }, { status: 401 }); }

    const role = decoded.role as string;
    const ownerId = resolveOwnerId(decoded);

    const ownerFilter = ownerId ? [
      { User: { id: ownerId } },
      { User: { ownerId: ownerId } }
    ] : [];

    const where: any = {};

    if (role === 'student') {
      const student = await prisma.student.findFirst({
        where: {
          OR: [
            { userId: decoded.id as string },
            { id: decoded.id as string }
          ]
        }
      });
      if (!student) return NextResponse.json({ fees: [] });
      where.student_id = student.id;
    } else if (role === 'parent') {
      const parent = await prisma.parent.findFirst({
        where: {
          OR: [
            { userId: decoded.id as string },
            { id: decoded.id as string },
            { User: { id: decoded.id as string } }
          ]
        },
        include: { students: { select: { id: true } } }
      });
      if (!parent || !parent.students.length) return NextResponse.json({ fees: [] });
      where.student_id = { in: parent.students.map((s: any) => s.id) };
    } else if (role === 'teacher') {
      const batches = await prisma.batch.findMany({ where: { teacherId: decoded.id as string }, include: { Students: { select: { id: true } } } });
      const studentIds = batches.flatMap((b: any) => b.Students.map((s: any) => s.id));
      where.student_id = { in: studentIds };
    } else if (ownerFilter.length > 0) {
      where.Student = { OR: ownerFilter };
    }

    const fees = await prisma.fee.findMany({
      where,
      include: { 
        Student: { 
          include: { 
            Parent: true,
            Batches: { select: { name: true } }
          } 
        } 
      },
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
    if (!['admin', 'superadmin'].includes(role)) {
      return NextResponse.json({ error: 'Forbidden: Only admins can manage fees.' }, { status: 403 });
    }

    const body = await request.json();

    // Support bulk invoice creation
    if (body.bulk && Array.isArray(body.invoices)) {
      const createdFees = [];
      for (const inv of body.invoices) {
        if (!inv.student_id || inv.amount === undefined) continue;
        const due = inv.due_amount !== undefined ? Number(inv.due_amount) : Math.max(0, Number(inv.amount) - Number(inv.paid_amount || 0));
        const paymentDateStr = inv.payment_date || new Date().toISOString().split('T')[0];
        const newFee = await prisma.fee.create({
          data: {
            student_id: inv.student_id,
            amount: Number(inv.amount),
            paid_amount: Number(inv.paid_amount || 0),
            due_amount: due,
            payment_date: paymentDateStr
          }
        });
        createdFees.push(newFee);
      }
      return NextResponse.json({ success: true, count: createdFees.length, fees: createdFees }, { status: 201 });
    }

    const { student_id, amount, paid_amount, due_amount, payment_date } = body;

    if (!student_id || amount === undefined || paid_amount === undefined) {
      return NextResponse.json({ error: 'Missing required fields: student_id, amount, paid_amount' }, { status: 400 });
    }

    const calculatedDue = due_amount !== undefined ? Number(due_amount) : Math.max(0, Number(amount) - Number(paid_amount));
    const paymentDateStr = payment_date || new Date().toISOString().split('T')[0];

    const fee = await prisma.fee.create({
      data: { 
        student_id, 
        amount: Number(amount), 
        paid_amount: Number(paid_amount), 
        due_amount: calculatedDue, 
        payment_date: paymentDateStr 
      },
      include: { 
        Student: { 
          include: { 
            Parent: true,
            Batches: { select: { name: true } }
          } 
        } 
      }
    });

    // Send WhatsApp notification if parent mobile is available
    if (fee.Student?.Parent?.mobile) {
      const message = `Vanakkam. Fee payment recorded for ${fee.Student.student_name}. Total: ₹${amount}, Paid: ₹${paid_amount}, Due: ₹${calculatedDue}. Thank you.`;
      sendWhatsAppMessage(fee.Student.Parent.mobile, message).catch(console.error);
    }

    return NextResponse.json({ fee }, { status: 201 });
  } catch (error) {
    console.error('Error creating fee:', error);
    return NextResponse.json({ error: 'Failed to create fee' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    let decoded;
    try { decoded = await verifyAuth(request); } catch (e) { return NextResponse.json({ error: 'Unauthorized' }, { status: 401 }); }

    const role = decoded.role as string;
    if (!['admin', 'superadmin'].includes(role)) {
      return NextResponse.json({ error: 'Forbidden: Only admins can edit fee payments.' }, { status: 403 });
    }

    const body = await request.json();
    const { id, amount, paid_amount, due_amount, payment_date } = body;
    if (!id) return NextResponse.json({ error: 'Missing fee id' }, { status: 400 });

    const calculatedDue = due_amount !== undefined ? Number(due_amount) : Math.max(0, Number(amount) - Number(paid_amount));

    const updatedFee = await prisma.fee.update({
      where: { id },
      data: {
        ...(amount !== undefined && { amount: Number(amount) }),
        ...(paid_amount !== undefined && { paid_amount: Number(paid_amount) }),
        due_amount: calculatedDue,
        ...(payment_date && { payment_date })
      },
      include: { 
        Student: { 
          include: { 
            Parent: true,
            Batches: { select: { name: true } }
          } 
        } 
      }
    });

    return NextResponse.json({ fee: updatedFee });
  } catch (error) {
    console.error('Error updating fee:', error);
    return NextResponse.json({ error: 'Failed to update fee' }, { status: 500 });
  }
}
