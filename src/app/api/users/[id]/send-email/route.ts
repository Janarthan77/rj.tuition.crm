import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { verifyAuth } from '@/lib/auth';

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    let decoded;
    try {
      decoded = await verifyAuth(request);
    } catch (e) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const role = decoded.role as string;
    if (role !== 'superadmin' && role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    const { id } = await context.params;

    const user = await prisma.user.findUnique({
      where: { id },
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    if (!user.planEndDate) {
      return NextResponse.json({ error: 'User does not have a plan end date' }, { status: 400 });
    }

    // Dummy email sending logic
    console.log(`\n======================================================`);
    console.log(`📧 DUMMY EMAIL SENT`);
    console.log(`To: ${user.email} (${user.name})`);
    console.log(`Subject: Your ${user.plan} is expiring soon!`);
    console.log(`Body: Hello ${user.name},\nThis is a reminder that your ${user.plan} will expire on ${user.planEndDate.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}. Please renew to continue enjoying our services.`);
    console.log(`======================================================\n`);

    return NextResponse.json({ success: true, message: 'Email sent successfully (dummy)' });
  } catch (error: any) {
    console.error('Send email error:', error);
    if (error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.json({ error: 'Failed to send email' }, { status: 500 });
  }
}
