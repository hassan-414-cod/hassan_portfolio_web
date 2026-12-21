import { NextResponse } from 'next/server';
import { isAdmin, sameOrigin } from '../../../../lib/auth';
import { deleteEnquiry, listEnquiries } from '../../../../lib/storage';

export const dynamic = 'force-dynamic';

// The messages sent from the contact form, newest first. Admin only.
export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Please log in again.' }, { status: 401 });
  try {
    return NextResponse.json({ enquiries: await listEnquiries() });
  } catch (e: any) {
    console.error('Could not read enquiries:', e);
    return NextResponse.json({ error: 'Could not load the messages.' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: 'Not allowed.' }, { status: 403 });
  if (!(await isAdmin())) return NextResponse.json({ error: 'Please log in again.' }, { status: 401 });
  const body = await req.json().catch(() => null);
  const id = typeof body?.id === 'string' ? body.id : '';
  if (!id) return NextResponse.json({ error: 'Nothing to delete.' }, { status: 400 });
  try {
    await deleteEnquiry(id);
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Could not delete.' }, { status: 400 });
  }
}
