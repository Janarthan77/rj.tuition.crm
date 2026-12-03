import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { verifyAuth } from '@/lib/auth';
import { getDefaultDashboardForRole } from '@/lib/auth-routes';

export async function GET(request: Request) {
  try {
    let decoded;
    try {
      decoded = await verifyAuth(request);
    } catch {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: decoded.id as string },
      select: {
        id: true,
        name: true,
        email: true,
        mobile: true,
        role: true,
        plan: true,
        isActive: true,
        ownerId: true,
      },
    });

    if (!user || !user.isActive) {
      return NextResponse.json({ error: 'Account inactive or not found' }, { status: 401 });
    }

    const normalizedRole = user.role.toLowerCase();

    return NextResponse.json({
      user: {
        ...user,
        role: normalizedRole,
      },
      redirectTo: getDefaultDashboardForRole(normalizedRole),
    });
  } catch (error) {
    console.error('Error fetching current user:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
