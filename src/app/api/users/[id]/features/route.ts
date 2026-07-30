import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { verifyAuth } from '@/lib/auth';

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    let decoded;
    try { decoded = await verifyAuth(request); } catch (e) { return NextResponse.json({ error: 'Unauthorized' }, { status: 401 }); }

    const role = decoded.role as string;
    if (role !== 'superadmin' && role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Await the params object before accessing properties (Next.js 15+ requirement)
    const { id } = await context.params;
    const body = await request.json();
    const { featureName, isEnabled } = body;

    if (!featureName || typeof isEnabled !== 'boolean') {
      return NextResponse.json(
        { error: 'Missing or invalid fields: featureName, isEnabled' },
        { status: 400 }
      );
    }

    // Upsert the feature for the user
    const userFeature = await prisma.userFeature.upsert({
      where: {
        userId_featureName: {
          userId: id,
          featureName: featureName,
        },
      },
      update: {
        isEnabled: isEnabled,
      },
      create: {
        userId: id,
        featureName: featureName,
        isEnabled: isEnabled,
      },
    });

    return NextResponse.json({ userFeature });
  } catch (error) {
    console.error('Error updating user feature:', error);
    return NextResponse.json(
      { error: 'Failed to update feature' },
      { status: 500 }
    );
  }
}
