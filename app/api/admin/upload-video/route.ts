import { NextResponse } from 'next/server';
import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import { isAdmin, sameOrigin } from '../../../../lib/auth';
import { saveLocalVideo, storageMode } from '../../../../lib/storage';
import { MAX_VIDEO_BYTES } from '../../../../lib/video';

export const dynamic = 'force-dynamic';

/*
  Videos are too big to pass through the site, so on the live site this only hands a logged-in admin a short-lived
  permit, and the browser sends the file straight to the Blob store. On your computer the file is saved here instead.
*/
export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: 'Not allowed.' }, { status: 403 });
  if (!(await isAdmin())) return NextResponse.json({ error: 'Please log in again.' }, { status: 401 });

  try {
    if (storageMode() === 'local') {
      const form = await req.formData().catch(() => null);
      const file = form?.get('file');
      if (!(file instanceof File)) throw new Error('No video was sent.');
      return NextResponse.json({ ok: true, url: await saveLocalVideo(file) });
    }

    const body = (await req.json()) as HandleUploadBody;
    const result = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async (pathname) => {
        if (!/^uploads\/[a-z0-9-]+\.(mp4|webm)$/.test(pathname)) throw new Error('That file name is not allowed.');
        return {
          allowedContentTypes: ['video/mp4', 'video/webm'],
          maximumSizeInBytes: MAX_VIDEO_BYTES,
          addRandomSuffix: true,
        };
      },
    });
    return NextResponse.json(result);
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Upload failed.' }, { status: 400 });
  }
}
