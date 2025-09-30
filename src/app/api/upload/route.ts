
import { NextRequest, NextResponse } from 'next/server';
import path from 'path';
import fs from 'fs/promises';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json({ success: false, message: 'No file provided.' }, { status: 400 });
    }

    // Basic validation
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/svg+xml', 'application/pdf'];
    const maxSize = 10 * 1024 * 1024; // 10MB

    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json({ success: false, message: `Invalid file type: ${file.type}.` }, { status: 400 });
    }
    if (file.size > maxSize) {
      return NextResponse.json({ success: false, message: `File size exceeds ${maxSize / 1024 / 1024}MB.` }, { status: 400 });
    }

    const fileBuffer = Buffer.from(await file.arrayBuffer());
    const uploadDir = path.join(process.cwd(), 'public', 'uploads');
    
    // Ensure the upload directory exists
    await fs.mkdir(uploadDir, { recursive: true });

    // Sanitize filename
    const sanitizedName = file.name.replace(/[^a-z0-9_.\-]/gi, '_');
    const filename = `${Date.now()}-${sanitizedName}`;
    const filePath = path.join(uploadDir, filename);

    await fs.writeFile(filePath, fileBuffer);

    const fileUrl = `/uploads/${filename}`;

    return NextResponse.json({ success: true, url: fileUrl });

  } catch (error) {
    console.error('File upload failed:', error);
    const message = error instanceof Error ? error.message : 'Unknown error during file upload.';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
