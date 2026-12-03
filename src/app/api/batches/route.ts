import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { verifyAuth, resolveOwnerId } from '@/lib/auth';

export async function GET(request: Request) {
  try {
    let decoded;
    try { decoded = await verifyAuth(request); } catch (e) { return NextResponse.json({ error: 'Unauthorized' }, { status: 401 }); }

    const role = decoded.role as string;
    const ownerId = resolveOwnerId(decoded);
    const where: any = {};

    if (role === 'admin') {
      if (ownerId) {
        where.OR = [
          { ownerId: ownerId },
          { ownerId: null }
        ];
      }
    } else if (role === 'teacher') {
      where.teacherId = decoded.id as string;
      if (ownerId) {
        where.OR = [
          { ownerId: ownerId },
          { ownerId: null }
        ];
      }
    } else if (role === 'student') {
      const student = await prisma.student.findFirst({
        where: { userId: decoded.id as string },
        include: { Batches: { select: { id: true } } }
      });
      if (!student) return NextResponse.json({ batches: [] });
      where.id = { in: student.Batches.map((b: any) => b.id) };
    } else if (role === 'parent') {
      const parent = await prisma.parent.findFirst({
        where: {
          OR: [
            { userId: decoded.id as string },
            { id: decoded.id as string },
            { User: { id: decoded.id as string } }
          ]
        },
        include: { students: { include: { Batches: { select: { id: true } } } } }
      });
      if (!parent) return NextResponse.json({ batches: [] });
      const batchIds = parent.students.flatMap((s: any) => s.Batches.map((b: any) => b.id));
      where.id = { in: batchIds };
    } else if (role === 'superadmin') {
      const { searchParams } = new URL(request.url);
      const queryOwnerId = searchParams.get('ownerId');
      if (queryOwnerId) {
        where.ownerId = queryOwnerId;
      }
    }

    const batches = await prisma.batch.findMany({
      where,
      include: {
        Teacher: { select: { id: true, name: true } },
        Subject: { select: { id: true, name: true } },
        Students: { select: { id: true, student_name: true } },
        _count: { select: { Students: true } }
      },
      orderBy: { name: 'asc' }
    });

    // Directly fetch fee column values from PostgreSQL DB to ensure fee is always included
    let feeMap = new Map<string, number>();
    try {
      const batchFees = await prisma.$queryRawUnsafe<any[]>(`SELECT "id", "fee" FROM "Batch"`);
      batchFees.forEach((bf: any) => {
        if (bf.id) feeMap.set(bf.id, bf.fee ?? 1500);
      });
    } catch (err) {
      console.error('Error fetching raw fees:', err);
    }

    const enrichedBatches = batches.map((b: any) => ({
      ...b,
      fee: feeMap.has(b.id) ? feeMap.get(b.id) : (b.fee ?? 1500)
    }));

    return NextResponse.json({ batches: enrichedBatches });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    let decoded;
    try { decoded = await verifyAuth(request); } catch (e) { return NextResponse.json({ error: 'Unauthorized' }, { status: 401 }); }

    const role = decoded.role as string;
    if (!['admin', 'superadmin'].includes(role)) {
      return NextResponse.json({ error: 'Forbidden: Only admins can create batches.' }, { status: 403 });
    }

    const body = await request.json();
    const { name, timings, capacity, teacherId, subjectId, fee } = body;

    if (!name || !timings) {
      return NextResponse.json({ error: 'Missing required fields: name, timings' }, { status: 400 });
    }

    const ownerId = resolveOwnerId(decoded) || (decoded.id as string);
    const numericFee = fee !== undefined ? (parseFloat(fee) || 1500) : 1500;

    const batch = await prisma.batch.create({
      data: { 
        name, 
        timings, 
        capacity: capacity || 30, 
        teacherId, 
        subjectId, 
        ownerId
      },
      include: { Teacher: { select: { name: true } }, Subject: { select: { name: true } } }
    }) as any;

    try {
      await prisma.$executeRawUnsafe(`UPDATE "Batch" SET "fee" = $1 WHERE "id" = $2`, numericFee, batch.id);
    } catch (e) {
      console.error('Error setting fee on create:', e);
    }

    batch.fee = numericFee;
    return NextResponse.json({ batch }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    let decoded;
    try { decoded = await verifyAuth(request); } catch (e) { return NextResponse.json({ error: 'Unauthorized' }, { status: 401 }); }

    const role = decoded.role as string;
    if (!['admin', 'superadmin'].includes(role)) {
      return NextResponse.json({ error: 'Forbidden: Only admins can edit batches.' }, { status: 403 });
    }

    const body = await request.json();
    const { id, name, timings, capacity, teacherId, subjectId, fee } = body;
    if (!id) return NextResponse.json({ error: 'Missing batch id' }, { status: 400 });

    const ownerId = resolveOwnerId(decoded) || (decoded.id as string);
    const existing = await prisma.batch.findUnique({ where: { id } });
    if (!existing || (role !== 'superadmin' && existing.ownerId && existing.ownerId !== ownerId)) {
      return NextResponse.json({ error: 'Batch not found or unauthorized' }, { status: 404 });
    }

    const dataToUpdate: any = {};
    if (name !== undefined) dataToUpdate.name = name;
    if (timings !== undefined) dataToUpdate.timings = timings;
    if (capacity !== undefined) dataToUpdate.capacity = Number(capacity);
    if (teacherId !== undefined) dataToUpdate.teacherId = teacherId || null;
    if (subjectId !== undefined) dataToUpdate.subjectId = subjectId || null;
    if (!existing.ownerId) dataToUpdate.ownerId = ownerId;

    if (Object.keys(dataToUpdate).length > 0) {
      await prisma.batch.update({
        where: { id },
        data: dataToUpdate
      });
    }

    let numericFee = 1500;
    if (fee !== undefined) {
      numericFee = parseFloat(fee) || 0;
      await prisma.$executeRawUnsafe(`UPDATE "Batch" SET "fee" = $1 WHERE "id" = $2`, numericFee, id);
    } else {
      try {
        const [feeRow] = await prisma.$queryRawUnsafe<any[]>(`SELECT "fee" FROM "Batch" WHERE "id" = $1`, id);
        if (feeRow && feeRow.fee !== undefined) numericFee = feeRow.fee;
      } catch (e) {}
    }

    const updatedBatch = await prisma.batch.findUnique({
      where: { id },
      include: { Teacher: { select: { name: true } }, Subject: { select: { name: true } } }
    }) as any;

    if (updatedBatch) {
      updatedBatch.fee = numericFee;
    }

    return NextResponse.json({ batch: updatedBatch });
  } catch (error: any) {
    console.error('Error updating batch:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    let decoded;
    try { decoded = await verifyAuth(request); } catch (e) { return NextResponse.json({ error: 'Unauthorized' }, { status: 401 }); }

    const role = decoded.role as string;
    if (!['admin', 'superadmin'].includes(role)) {
      return NextResponse.json({ error: 'Forbidden: Only admins can delete batches.' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Missing batch id' }, { status: 400 });

    const ownerId = resolveOwnerId(decoded) || (decoded.id as string);
    const existing = await prisma.batch.findUnique({ where: { id } });
    if (!existing || (role !== 'superadmin' && existing.ownerId && existing.ownerId !== ownerId)) {
      return NextResponse.json({ error: 'Batch not found or unauthorized' }, { status: 404 });
    }

    await prisma.batch.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
