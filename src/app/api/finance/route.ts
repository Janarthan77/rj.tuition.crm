import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { verifyAuth } from '@/lib/auth';

export async function GET(request: Request) {
  try {
    const decoded = await verifyAuth(request);
    const transactions = await prisma.transaction.findMany({
      orderBy: { date: 'desc' }
    });
    return NextResponse.json(transactions);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 401 });
  }
}
