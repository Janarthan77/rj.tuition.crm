import { NextResponse } from 'next/server';
import { verifyAuth } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function GET(request: Request) {
  try {
    let decoded;
    try {
      decoded = await verifyAuth(request);
    } catch (e) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const ownerId = decoded.role === 'owner' ? decoded.id : decoded.ownerId;
    
    if (!ownerId) {
      return NextResponse.json({ error: 'Owner ID not found for this user' }, { status: 400 });
    }

    let settings = await prisma.tuitionSettings.findUnique({
      where: { ownerId }
    });

    if (!settings) {
      settings = await prisma.tuitionSettings.create({
        data: {
          ownerId,
          name: 'My Tuition Center',
          academicYear: '2026-2027'
        }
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
    } catch (e) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (decoded.role !== 'owner') {
      return NextResponse.json({ error: 'Forbidden. Only owners can update settings.' }, { status: 403 });
    }

    const body = await request.json();
    const { name, logoUrl, academicYear, holidays } = body;

    const settings = await prisma.tuitionSettings.upsert({
      where: { ownerId: decoded.id },
      update: {
        name: name !== undefined ? name : undefined,
        logoUrl: logoUrl !== undefined ? logoUrl : undefined,
        academicYear: academicYear !== undefined ? academicYear : undefined,
        holidays: holidays !== undefined ? holidays : undefined,
      },
      create: {
        ownerId: decoded.id,
        name: name || 'My Tuition Center',
        logoUrl,
        academicYear: academicYear || '2026-2027',
        holidays
      }
    });

    return NextResponse.json({ settings });
  } catch (error) {
    console.error('Error updating settings:', error);
    return NextResponse.json({ error: 'Failed to update settings' }, { status: 500 });
  }
}
