import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { verifyAuth } from '@/lib/auth';

export async function GET(request: Request) {
  try {
    let decoded;
    try {
      decoded = await verifyAuth(request);
    } catch (e) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    let settings = null;
    const ownerId = decoded.role === 'admin' ? decoded.id : decoded.ownerId;

    if (ownerId) {
      settings = await prisma.tuitionSettings.findUnique({
        where: { ownerId }
      });
    }

    if (!settings) {
      settings = await prisma.tuitionSettings.findFirst();
    }

    let holidays: any[] = [];
    if (settings?.holidays) {
      try {
        holidays = JSON.parse(settings.holidays);
      } catch (e) {
        holidays = [];
      }
    }

    return NextResponse.json({ holidays });
  } catch (error: any) {
    console.error('Error fetching holidays:', error);
    return NextResponse.json({ error: error.message || 'Failed to fetch holidays' }, { status: 500 });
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

    if (!['admin', 'superadmin'].includes(decoded.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const { name, date } = body;

    if (!name || !date) {
      return NextResponse.json({ error: 'Name and date are required' }, { status: 400 });
    }

    let ownerId = decoded.role === 'admin' ? (decoded.id as string) : (decoded.ownerId as string | null);
    if (!ownerId) {
      const existingSettings = await prisma.tuitionSettings.findFirst({ select: { ownerId: true } });
      ownerId = existingSettings?.ownerId || (decoded.id as string);
    }
    let settings = await prisma.tuitionSettings.findUnique({
      where: { ownerId }
    });

    let holidays: any[] = [];
    if (settings?.holidays) {
      try { holidays = JSON.parse(settings.holidays); } catch (e) { holidays = []; }
    }

    const newHoliday = { id: Date.now().toString(), name, date };
    holidays.push(newHoliday);

    settings = await prisma.tuitionSettings.upsert({
      where: { ownerId },
      update: { holidays: JSON.stringify(holidays) },
      create: {
        ownerId,
        name: 'My Tuition Center',
        academicYear: '2026-2027',
        holidays: JSON.stringify(holidays)
      }
    });

    return NextResponse.json({ holiday: newHoliday, holidays }, { status: 201 });
  } catch (error: any) {
    console.error('Error adding holiday:', error);
    return NextResponse.json({ error: error.message || 'Failed to add holiday' }, { status: 500 });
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

    if (!['admin', 'superadmin'].includes(decoded.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Missing holiday id' }, { status: 400 });
    }

    let ownerId = decoded.role === 'admin' ? (decoded.id as string) : (decoded.ownerId as string | null);
    if (!ownerId) {
      const existingSettings = await prisma.tuitionSettings.findFirst({ select: { ownerId: true } });
      ownerId = existingSettings?.ownerId || (decoded.id as string);
    }
    const settings = await prisma.tuitionSettings.findUnique({
      where: { ownerId }
    });

    let holidays: any[] = [];
    if (settings?.holidays) {
      try { holidays = JSON.parse(settings.holidays); } catch (e) { holidays = []; }
    }

    holidays = holidays.filter((h: any) => h.id !== id);

    await prisma.tuitionSettings.update({
      where: { ownerId },
      data: { holidays: JSON.stringify(holidays) }
    });

    return NextResponse.json({ success: true, holidays });
  } catch (error: any) {
    console.error('Error deleting holiday:', error);
    return NextResponse.json({ error: error.message || 'Failed to delete holiday' }, { status: 500 });
  }
}
