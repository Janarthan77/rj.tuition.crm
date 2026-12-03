import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { verifyAuth, resolveOwnerId } from '@/lib/auth';

export async function GET(request: Request) {
  try {
    let decoded;
    try {
      decoded = await verifyAuth(request);
    } catch (e) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const ownerId = resolveOwnerId(decoded);

    const subjects = await prisma.subject.findMany({
      where: ownerId ? { OR: [{ ownerId }, { ownerId: null }] } : {},
      orderBy: { name: 'asc' }
    });

    return NextResponse.json({ subjects });
  } catch (error: any) {
    console.error('Error fetching subjects:', error);
    return NextResponse.json({ error: error.message || 'Failed to fetch subjects' }, { status: 500 });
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

    if (!['admin', 'superadmin'].includes(decoded.role as string)) {
      return NextResponse.json({ error: 'Forbidden. Only admins can create subjects.' }, { status: 403 });
    }

    const body = await request.json();
    const { name, description } = body;

    if (!name) {
      return NextResponse.json({ error: 'Subject name is required' }, { status: 400 });
    }

    const subject = await prisma.subject.create({
      data: {
        name,
        description: description || null,
        ownerId: decoded.id
      }
    });

    return NextResponse.json({ subject }, { status: 201 });
  } catch (error: any) {
    console.error('Error creating subject:', error);
    return NextResponse.json({ error: error.message || 'Failed to create subject' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    let decoded;
    try {
      decoded = await verifyAuth(request);
    } catch (e) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (!['admin', 'superadmin'].includes(decoded.role as string)) {
      return NextResponse.json({ error: 'Forbidden. Only admins can update subjects.' }, { status: 403 });
    }

    const body = await request.json();
    const { id, name, description } = body;

    if (!id || !name) {
      return NextResponse.json({ error: 'Missing id or name' }, { status: 400 });
    }

    const existing = await prisma.subject.findUnique({ where: { id } });
    if (!existing || (decoded.role !== 'superadmin' && existing.ownerId && existing.ownerId !== decoded.id)) {
      return NextResponse.json({ error: 'Subject not found or access denied' }, { status: 404 });
    }

    const subject = await prisma.subject.update({
      where: { id },
      data: {
        name,
        description: description || null
      }
    });

    return NextResponse.json({ subject });
  } catch (error: any) {
    console.error('Error updating subject:', error);
    return NextResponse.json({ error: error.message || 'Failed to update subject' }, { status: 500 });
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

    if (!['admin', 'superadmin'].includes(decoded.role as string)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Missing subject id' }, { status: 400 });
    }

    const existing = await prisma.subject.findUnique({ where: { id } });
    if (!existing || (decoded.role !== 'superadmin' && existing.ownerId && existing.ownerId !== decoded.id)) {
      return NextResponse.json({ error: 'Subject not found or access denied' }, { status: 404 });
    }

    await prisma.subject.delete({
      where: { id }
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting subject:', error);
    return NextResponse.json({ error: error.message || 'Failed to delete subject' }, { status: 500 });
  }
}
