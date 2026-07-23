import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { verifyAuth } from '@/lib/auth';

export async function GET(request: Request) {
  try {
    let decoded;
    try { decoded = await verifyAuth(request); } catch (e) { return NextResponse.json({ error: 'Unauthorized' }, { status: 401 }); }

    const role = decoded.role as string;
    const where: any = {};

    if (role === 'student') {
      const student = await prisma.student.findFirst({ where: { userId: decoded.id as string }, include: { Batches: { select: { id: true } } } });
      if (!student) return NextResponse.json({ notes: [] });
      where.batchId = { in: student.Batches.map(b => b.id) };
    } else if (role === 'parent') {
      const parent = await prisma.parent.findFirst({ where: { userId: decoded.id as string }, include: { students: { include: { Batches: { select: { id: true } } } } } });
      if (!parent) return NextResponse.json({ notes: [] });
      const batchIds = parent.students.flatMap(s => s.Batches.map(b => b.id));
      where.batchId = { in: batchIds };
    } else if (role === 'teacher') {
      const batches = await prisma.batch.findMany({ where: { teacherId: decoded.id as string }, select: { id: true } });
      where.batchId = { in: batches.map(b => b.id) };
    }
    // owner/admin see all

    const notes = await prisma.note.findMany({
      where,
      include: { Batch: { select: { name: true } }, Uploader: { select: { name: true } } },
      orderBy: { createdAt: 'desc' }
    });

    return NextResponse.json({ notes });
  } catch (error) {
    console.error('Error fetching notes:', error);
    return NextResponse.json({ error: 'Failed to fetch notes' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    let decoded;
    try { decoded = await verifyAuth(request); } catch (e) { return NextResponse.json({ error: 'Unauthorized' }, { status: 401 }); }

    const role = decoded.role as string;
    if (!['owner', 'teacher', 'admin'].includes(role)) {
      return NextResponse.json({ error: 'Forbidden: Only owners and teachers can upload notes.' }, { status: 403 });
    }

    const body = await request.json();
    const { title, type, url, description, batchId } = body;
    if (!title || !type || !url) {
      return NextResponse.json({ error: 'Missing required fields: title, type, url' }, { status: 400 });
    }

    const note = await prisma.note.create({
      data: { title, type, url, description, batchId: batchId || null, uploadedBy: decoded.id as string },
      include: { Batch: { select: { name: true } }, Uploader: { select: { name: true } } }
    });

    return NextResponse.json({ note }, { status: 201 });
  } catch (error) {
    console.error('Error creating note:', error);
    return NextResponse.json({ error: 'Failed to create note' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    let decoded;
    try { decoded = await verifyAuth(request); } catch (e) { return NextResponse.json({ error: 'Unauthorized' }, { status: 401 }); }

    const role = decoded.role as string;
    if (!['owner', 'teacher', 'admin'].includes(role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Missing note id' }, { status: 400 });

    await prisma.note.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting note:', error);
    return NextResponse.json({ error: 'Failed to delete note' }, { status: 500 });
  }
}
