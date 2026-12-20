import { NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import { isAdmin, sameOrigin } from '../../../../lib/auth';
import { sanitizeContent } from '../../../../lib/content';
import { defaultContent } from '../../../../lib/default-content';
import { CONTENT_TAG, saveContent } from '../../../../lib/storage';

export const dynamic = 'force-dynamic';

// Saves everything edited in the admin.
export async function PUT(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: 'Not allowed.' }, { status: 403 });
  if (!(await isAdmin())) return NextResponse.json({ error: 'Please log in again.' }, { status: 401 });

  const body = await req.json().catch(() => null);

  let clean;
  try {
    clean = sanitizeContent(body?.content, defaultContent);
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Some of the content is not valid.' }, { status: 400 });
  }

  try {
    await saveContent(clean);
  } catch (e: any) {
    console.error('Save failed:', e);
    return NextResponse.json({ error: e?.message || 'Could not save.' }, { status: 500 });
  }

  revalidateTag(CONTENT_TAG);
  revalidatePath('/', 'layout');
  return NextResponse.json({ ok: true, content: clean });
}
