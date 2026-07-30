import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { verifyAuth, resolveOwnerId } from '@/lib/auth';

export async function GET(request: Request) {
  try {
    let decoded;
    try { decoded = await verifyAuth(request); } catch (e) { return NextResponse.json({ error: 'Unauthorized' }, { status: 401 }); }

    const role = decoded.role as string;
    if (!['admin', 'superadmin'].includes(role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const ownerId = resolveOwnerId(decoded);

    // Fetch transactions
    const ownerFilter = ownerId ? [
      { ownerId: ownerId },
      { userId: ownerId },
      { User: { ownerId: ownerId } }
    ] : [];

    const where: any = ownerFilter.length > 0 ? { OR: ownerFilter } : {};

    const transactions = await prisma.transaction.findMany({
      where,
      orderBy: { date: 'desc' }
    });

    // Also fetch Fee collections to include as income
    const feeFilter = ownerId ? {
      Student: {
        OR: [
          { User: { id: ownerId } },
          { User: { ownerId: ownerId } }
        ]
      }
    } : {};

    const fees = await prisma.fee.findMany({
      where: feeFilter,
      select: { amount: true, paid_amount: true, payment_date: true }
    });

    const teachers = await prisma.user.findMany({
      where: { role: 'teacher', ...(ownerId ? { ownerId } : {}) },
      select: { id: true, name: true, mobile: true, baseSalary: true, qualification: true }
    });

    return NextResponse.json({ transactions, fees, teachers });
  } catch (error: any) {
    console.error('Error fetching finance data:', error);
    return NextResponse.json({ error: error.message || 'Failed to fetch finance data' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    let decoded;
    try { decoded = await verifyAuth(request); } catch (e) { return NextResponse.json({ error: 'Unauthorized' }, { status: 401 }); }

    const role = decoded.role as string;
    if (!['admin', 'superadmin'].includes(role)) {
      return NextResponse.json({ error: 'Forbidden: Only admins can manage finance records.' }, { status: 403 });
    }

    const body = await request.json();
    const { type, category, amount, description, date } = body;

    if (!type || amount === undefined) {
      return NextResponse.json({ error: 'Missing required fields: type, amount' }, { status: 400 });
    }

    const ownerId = resolveOwnerId(decoded) || (decoded.id as string);
    const transactionDate = date ? new Date(date) : new Date();

    const transaction = await prisma.transaction.create({
      data: {
        type,
        category: category || 'General',
        amount: Number(amount),
        description: description || '',
        date: transactionDate,
        userId: decoded.id as string,
        ownerId
      }
    });

    return NextResponse.json({ transaction }, { status: 201 });
  } catch (error: any) {
    console.error('Error creating financial record:', error);
    return NextResponse.json({ error: error.message || 'Failed to create financial record' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    let decoded;
    try { decoded = await verifyAuth(request); } catch (e) { return NextResponse.json({ error: 'Unauthorized' }, { status: 401 }); }

    const role = decoded.role as string;
    if (!['admin', 'superadmin'].includes(role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Missing transaction id' }, { status: 400 });

    await prisma.transaction.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting financial record:', error);
    return NextResponse.json({ error: error.message || 'Failed to delete record' }, { status: 500 });
  }
}
