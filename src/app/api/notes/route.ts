import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { verifyAuth, resolveOwnerId } from '@/lib/auth';

export async function GET(request: Request) {
  try {
    let decoded;
    try { decoded = await verifyAuth(request); } catch (e) { return NextResponse.json({ error: 'Unauthorized' }, { status: 401 }); }

    const role = decoded.role as string;
    const ownerId = resolveOwnerId(decoded);

    // Matching notes uploaded by the owner user OR any sub-users (teachers) under that owner
    const uploaderFilter = ownerId ? [
      { Uploader: { id: ownerId } },
      { Uploader: { ownerId: ownerId } }
    ] : [];

    let where: any = {};
    if (uploaderFilter.length > 0) {
      where.OR = uploaderFilter;
    }

    if (role === 'student') {
      const student = await prisma.student.findFirst({ 
        where: { userId: decoded.id as string }, 
        include: { Batches: { select: { id: true } } } 
      });
      const studentBatchIds = student ? student.Batches.map(b => b.id) : [];

      where = {
        AND: [
          uploaderFilter.length > 0 ? { OR: uploaderFilter } : {},
          {
            OR: [
              { batchId: null },
              { batchId: { in: studentBatchIds } }
            ]
          }
        ]
      };
    } else if (role === 'parent') {
      const parent = await prisma.parent.findFirst({ 
        where: { userId: decoded.id as string }, 
        include: { students: { include: { Batches: { select: { id: true } } } } } 
      });
      const parentBatchIds = parent ? parent.students.flatMap(s => s.Batches.map(b => b.id)) : [];

      where = {
        AND: [
          uploaderFilter.length > 0 ? { OR: uploaderFilter } : {},
          {
            OR: [
              { batchId: null },
              { batchId: { in: parentBatchIds } }
            ]
          }
        ]
      };
    } else if (role === 'teacher') {
      const batches = await prisma.batch.findMany({ 
        where: { teacherId: decoded.id as string }, 
        select: { id: true } 
      });
      const teacherBatchIds = batches.map(b => b.id);

      if (teacherBatchIds.length > 0) {
        where = {
          AND: [
            uploaderFilter.length > 0 ? { OR: uploaderFilter } : {},
            {
              OR: [
                { batchId: null },
                { batchId: { in: teacherBatchIds } }
              ]
            }
          ]
        };
      }
    }

    const notes = await prisma.note.findMany({
      where,
      include: { Batch: { select: { id: true, name: true } }, Uploader: { select: { id: true, name: true } } },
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
    if (!['admin', 'teacher', 'superadmin'].includes(role)) {
      return NextResponse.json({ error: 'Forbidden: Only admins and teachers can upload notes.' }, { status: 403 });
    }

    const body = await request.json();
    const { title, type, url, description, batchId } = body;
    if (!title || !type || !url) {
      return NextResponse.json({ error: 'Missing required fields: title, type, url' }, { status: 400 });
    }

    const note = await prisma.note.create({
      data: { title, type, url, description, batchId: batchId || null, uploadedBy: decoded.id as string },
      include: { Batch: { select: { id: true, name: true } }, Uploader: { select: { id: true, name: true } } }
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
    if (!['admin', 'teacher', 'superadmin'].includes(role)) {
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
