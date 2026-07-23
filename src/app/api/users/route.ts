import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { verifyAuth } from '@/lib/auth';

export async function GET(request: Request) {
  try {
    let decoded;
    try {
      decoded = await verifyAuth(request);
    } catch (e) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const whereClause: any = {
      role: {
        not: 'admin'
      }
    };

    if (decoded.role === 'owner') {
      whereClause.ownerId = decoded.id;
    } else if (decoded.role === 'teacher' || decoded.role === 'parent' || decoded.role === 'student') {
      whereClause.ownerId = decoded.ownerId;
    }

    const users = await prisma.user.findMany({
      where: whereClause,
      include: {
        features: true,
        _count: {
          select: { students: true, teachers: true }
        }
      },
    });

    return NextResponse.json({ users });
  } catch (error) {
    console.error('Error fetching users:', error);
    return NextResponse.json(
      { error: 'Failed to fetch users' },
      { status: 500 }
    );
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

    console.log("decoded:", decoded);

    const body = await request.json();
    const { name, email, mobile, password, role, plan } = body;

    if (!name || !email || !mobile || !password || !role) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return NextResponse.json({ error: 'User with this email already exists' }, { status: 409 });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    // Calculate plan end date (30 days from now)
    const startDate = new Date();
    const endDate = new Date(startDate.getTime() + 30 * 24 * 60 * 60 * 1000);

    let assignedOwnerId = null;
    if (decoded.role === 'owner') {
      assignedOwnerId = decoded.id;
    } else if (decoded.role === 'teacher' || decoded.role === 'admin') {
      // If a teacher creates a student/parent, they belong to the teacher's owner
      assignedOwnerId = decoded.ownerId || null;
    }

    const newUser = await prisma.user.create({
      data: {
        name,
        email,
        mobile,
        password: hashedPassword,
        role,
        ownerId: assignedOwnerId,
        plan: plan || 'Pro Plan',
        planStartDate: startDate,
        planEndDate: endDate,
      },
    });

    // Don't return the hashed password
    const { password: _, ...userWithoutPassword } = newUser;

    return NextResponse.json({ user: userWithoutPassword }, { status: 201 });
  } catch (error) {
    console.error('Error creating user:', error);
    return NextResponse.json({ error: 'Failed to create user' }, { status: 500 });
  }
}
