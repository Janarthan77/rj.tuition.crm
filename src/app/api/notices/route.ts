import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { verifyAuth } from '@/lib/auth';
import { PrismaClient } from '@prisma/client';
import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';

function getNoticeModel() {
  if ((prisma as any).notice) {
    return (prisma as any).notice;
  }
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const adapter = new PrismaPg(pool);
  const freshClient = new PrismaClient({ adapter });
  return (freshClient as any).notice;
}

export async function GET(request: Request) {
  try {
    let decoded: any = null;
    try { decoded = await verifyAuth(request); } catch (e) { decoded = null; }

    const userRole = decoded?.role || '';
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');

    let filter: any = {};
    if (category && category !== 'All') filter.category = category;

    // Filter target audience based on role
    if (userRole === 'student') {
      filter.target = { in: ['All', 'Students', 'Students & Parents'] };
    } else if (userRole === 'parent') {
      filter.target = { in: ['All', 'Parents', 'Students & Parents'] };
    } else if (userRole === 'teacher') {
      filter.target = { in: ['All', 'Teachers', 'Teachers Only'] };
    }

    const noticeModel = getNoticeModel();
    const notices = await noticeModel.findMany({
      where: filter,
      orderBy: { createdAt: 'desc' }
    });

    return NextResponse.json({ notices });
  } catch (error: any) {
    console.error('Error fetching notices:', error);
    return NextResponse.json({ error: error.message || 'Failed to fetch notices' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    let decoded;
    try { decoded = await verifyAuth(request); } catch (e) { return NextResponse.json({ error: 'Unauthorized' }, { status: 401 }); }

    const role = decoded.role as string;
    if (!['admin', 'superadmin', 'teacher'].includes(role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const { title, content, category, target } = body;

    if (!title || !content) {
      return NextResponse.json({ error: 'Title and Content are required' }, { status: 400 });
    }

    const noticeModel = getNoticeModel();
    const newNotice = await noticeModel.create({
      data: {
        title,
        content,
        category: category || 'General',
        target: target || 'All',
        author: decoded.name || role.toUpperCase()
      }
    });

    return NextResponse.json({ notice: newNotice });
  } catch (error: any) {
    console.error('Error creating notice:', error);
    return NextResponse.json({ error: error.message || 'Failed to create notice' }, { status: 500 });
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

    if (!id) {
      return NextResponse.json({ error: 'Notice ID is required' }, { status: 400 });
    }

    const noticeModel = getNoticeModel();
    await noticeModel.delete({
      where: { id }
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting notice:', error);
    return NextResponse.json({ error: error.message || 'Failed to delete notice' }, { status: 500 });
  }
}
