import { NextResponse } from 'next/server';
import { verifyAuth, resolveOwnerId } from '@/lib/auth';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import crypto from 'crypto';

const s3Client = new S3Client({
  region: 'auto',
  endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID || '',
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY || '',
  },
});

export async function POST(request: Request) {
  try {
    let decoded;
    try {
      decoded = await verifyAuth(request);
    } catch (e) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (!['admin', 'teacher', 'superadmin'].includes(decoded.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const ownerId = resolveOwnerId(decoded) || decoded.id;
    if (!ownerId) {
      return NextResponse.json({ error: 'Owner ID not found' }, { status: 400 });
    }

    const formData = await request.formData();
    const file = formData.get('file') as File;
    const customFolder = (formData.get('folder') as string) || 'documents';

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    
    // Clean original filename and generate key under ownerId folder in Cloudflare R2
    const cleanOriginalName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
    const fileName = `${ownerId}/${customFolder}/${Date.now()}_${crypto.randomBytes(4).toString('hex')}_${cleanOriginalName}`;

    const command = new PutObjectCommand({
      Bucket: process.env.R2_BUCKET_NAME,
      Key: fileName,
      Body: buffer,
      ContentType: file.type,
    });

    await s3Client.send(command);

    // Return the public Cloudflare R2 URL link to be stored in the DB table
    const publicUrl = `${process.env.R2_PUBLIC_URL}/${fileName}`;

    return NextResponse.json({ url: publicUrl, key: fileName });
  } catch (error) {
    console.error('Error uploading file to Cloudflare R2:', error);
    return NextResponse.json({ error: 'Failed to upload file to Cloudflare R2' }, { status: 500 });
  }
}
