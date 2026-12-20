import { NextResponse } from 'next/server';
import { isAdmin, sameOrigin } from '../../../../lib/auth';
import { saveUpload } from '../../../../lib/storage';

export const dynamic = 'force-dynamic';

// Stores one picture and returns its address.
export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: 'Not allowed.' }, { status: 403 });
  if (!(await isAdmin())) return NextResponse.json({ error: 'Please log in again.' }, { status: 401 });

  const form = await req.formData().catch(() => null);
  const file = form?.get('file');
  if (!(file instanceof File)) return NextResponse.json({ error: 'No picture was sent.' }, { status: 400 });

  try {
    const url = await saveUpload(file);
    return NextResponse.json({ ok: true, url });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Upload failed.' }, { status: 400 });
  }
}
