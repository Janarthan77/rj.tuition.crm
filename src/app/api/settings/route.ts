import { NextResponse } from 'next/server';
import { verifyAuth, resolveOwnerId, AuthTokenPayload } from '@/lib/auth';
import prisma from '@/lib/prisma';

async function resolveSettingsOwnerId(decoded: AuthTokenPayload) {
  const role = decoded.role || '';
  if (role === 'superadmin') {
    const existing = await prisma.tuitionSettings.findFirst({ select: { ownerId: true } });
    return existing?.ownerId || decoded.id || null;
  }
  return resolveOwnerId(decoded);
}

export async function GET(request: Request) {
  try {
    let decoded;
    try {
      decoded = await verifyAuth(request);
    } catch {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const ownerId = await resolveSettingsOwnerId(decoded);
    if (!ownerId) {
      return NextResponse.json({ error: 'Owner ID not found for this user' }, { status: 400 });
    }

    let settings = await prisma.tuitionSettings.findUnique({
      where: { ownerId },
    });

    if (!settings) {
      settings = await prisma.tuitionSettings.create({
        data: {
          ownerId,
          name: 'My Tuition Center',
          academicYear: '2026-2027',
          classDuration: '60',
          operatingHours: '08:00-20:00',
          termStartDate: '2026-07-01',
          termEndDate: '2026-12-31',
        },
      });
    }

    return NextResponse.json({ settings });
  } catch (error) {
    console.error('Error fetching settings:', error);
    return NextResponse.json({ error: 'Failed to fetch settings' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    let decoded;
    try {
      decoded = await verifyAuth(request);
    } catch {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (!['admin', 'superadmin'].includes(decoded.role as string)) {
      return NextResponse.json({ error: 'Forbidden. Only admins can update settings.' }, { status: 403 });
    }

    const ownerId = await resolveSettingsOwnerId(decoded);
    if (!ownerId) {
      return NextResponse.json({ error: 'Owner ID not found for this user' }, { status: 400 });
    }

    const body = await request.json();
    const { name, logoUrl, academicYear, termStartDate, termEndDate, classDuration, operatingHours, holidays } = body;

    const settings = await prisma.tuitionSettings.upsert({
      where: { ownerId },
      update: {
        name: name !== undefined ? name : undefined,
        logoUrl: logoUrl !== undefined ? logoUrl : undefined,
        academicYear: academicYear !== undefined ? academicYear : undefined,
        termStartDate: termStartDate !== undefined ? termStartDate : undefined,
        termEndDate: termEndDate !== undefined ? termEndDate : undefined,
        classDuration: classDuration !== undefined ? classDuration : undefined,
        operatingHours: operatingHours !== undefined ? operatingHours : undefined,
        holidays: holidays !== undefined ? holidays : undefined,
      },
      create: {
        ownerId,
        name: name || 'My Tuition Center',
        logoUrl,
        academicYear: academicYear || '2026-2027',
        termStartDate: termStartDate || '2026-07-01',
        termEndDate: termEndDate || '2026-12-31',
        classDuration: classDuration || '60',
        operatingHours: operatingHours || '08:00-20:00',
        holidays,
      },
    });

    return NextResponse.json({ settings });
  } catch (error) {
    console.error('Error updating settings:', error);
    return NextResponse.json({ error: 'Failed to update settings' }, { status: 500 });
  }
}
