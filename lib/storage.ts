import { cache } from 'react';
import { unstable_cache } from 'next/cache';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { put, get, list, del } from '@vercel/blob';
import { sanitizeContent, type SiteContent } from './content';
import { defaultContent } from './default-content';
import type { Enquiry, EnquiryInput } from './enquiry';
import { MAX_VIDEO_BYTES } from './video';

/*
  Where your edits are kept:
  - On your computer (npm run dev): in data/content.json, and uploaded pictures in public/uploads.
  - On the live site: in a Vercel Blob store. It turns on when the BLOB_READ_WRITE_TOKEN
    environment variable exists (Vercel adds it when you connect a Blob store to the project).
  - On the live site with no Blob store yet: the site shows the built-in content and saving is refused.
*/

const CONTENT_FILE = path.join(process.cwd(), 'data', 'content.json');
const UPLOAD_DIR = path.join(process.cwd(), 'public', 'uploads');
const BLOB_CONTENT_PATH = 'site/content.json';

export type StorageMode = 'blob' | 'local' | 'none';

export function storageMode(): StorageMode {
  if (process.env.BLOB_READ_WRITE_TOKEN) return 'blob';
  if (process.env.VERCEL) return 'none';
  return 'local';
}

/** Tag cleared on every save, so edits show up straight away. */
export const CONTENT_TAG = 'site-content';

async function readBlob(): Promise<string | null> {
  const res = await get(BLOB_CONTENT_PATH, { access: 'public', useCache: false });
  if (!res) return null;
  return await new Response(res.stream).text();
}

// Blob reads are limited on the free plan, so the saved content is remembered by the site for up to an hour
// and forgotten immediately whenever you save in /admin. A visit then costs no Blob read.
const readBlobCached = unstable_cache(readBlob, ['site-content-raw'], { tags: [CONTENT_TAG], revalidate: 3600 });

async function readRaw(): Promise<string | null> {
  const mode = storageMode();
  if (mode === 'blob') return readBlobCached();
  if (mode === 'local') {
    try {
      return await fs.readFile(CONTENT_FILE, 'utf8');
    } catch (e: any) {
      if (e?.code === 'ENOENT') return null;
      throw e;
    }
  }
  return null;
}

/** The current content. Falls back to the built-in content if nothing has been saved yet. Read once per request. */
export const getContent = cache(async (): Promise<SiteContent> => {
  try {
    const raw = await readRaw();
    if (!raw) return defaultContent;
    return sanitizeContent(JSON.parse(raw), defaultContent);
  } catch (e) {
    console.error('Could not read saved content, showing the built-in content instead:', e);
    return defaultContent;
  }
});

export async function saveContent(content: SiteContent): Promise<void> {
  const mode = storageMode();
  const json = JSON.stringify(content, null, 2);
  if (mode === 'blob') {
    await put(BLOB_CONTENT_PATH, json, {
      access: 'public',
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: 'application/json',
      cacheControlMaxAge: 60,
    });
    return;
  }
  if (mode === 'local') {
    await fs.mkdir(path.dirname(CONTENT_FILE), { recursive: true });
    await fs.writeFile(CONTENT_FILE, json, 'utf8');
    return;
  }
  throw new Error(
    'Saving is not set up on the live site yet. Connect a Vercel Blob store to this project, then redeploy.',
  );
}

const ALLOWED: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif',
  'image/gif': 'gif',
};

export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024; // the hosting limit for one request is about 4.5 MB

/** Stores one uploaded picture and returns the address the website should use for it. */
export async function saveUpload(file: File): Promise<string> {
  const ext = ALLOWED[file.type];
  if (!ext) throw new Error('Only JPG, PNG, WebP, AVIF or GIF pictures can be uploaded.');
  if (file.size > MAX_UPLOAD_BYTES) throw new Error('That picture is over 4 MB. Please use a smaller one.');

  const base =
    file.name
      .replace(/\.[^.]+$/, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'image';
  const name = `${base}-${Date.now().toString(36)}.${ext}`;

  const mode = storageMode();
  if (mode === 'blob') {
    const res = await put(`uploads/${name}`, file, { access: 'public', addRandomSuffix: false, contentType: file.type });
    return res.url;
  }
  if (mode === 'local') {
    await fs.mkdir(UPLOAD_DIR, { recursive: true });
    await fs.writeFile(path.join(UPLOAD_DIR, name), Buffer.from(await file.arrayBuffer()));
    return `/uploads/${name}`;
  }
  throw new Error('Uploading is not set up on the live site yet. Connect a Vercel Blob store to this project, then redeploy.');
}

// ---------- videos ----------
// On the live site the browser sends a video straight to the Blob store (see app/api/admin/upload-video), because one
// request to the site cannot carry more than about 4.5 MB. On your computer it is written to public/uploads here.

export async function saveLocalVideo(file: File): Promise<string> {
  const ext = file.type === 'video/mp4' ? 'mp4' : file.type === 'video/webm' ? 'webm' : '';
  if (!ext) throw new Error('Only MP4 or WebM videos can be uploaded.');
  if (file.size > MAX_VIDEO_BYTES) throw new Error('That video is over 30 MB. Make it smaller, or paste a YouTube link instead.');
  const name = `video-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}.${ext}`;
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  await fs.writeFile(path.join(UPLOAD_DIR, name), Buffer.from(await file.arrayBuffer()));
  return `/uploads/${name}`;
}

// ---------- enquiries from the contact form ----------
// Local: data/enquiries.json. Live: one small file per enquiry in the Blob store under enquiries/, with a long random
// name so the address cannot be guessed. Only the admin can list them.

const ENQUIRY_FILE = path.join(process.cwd(), 'data', 'enquiries.json');
const ENQUIRY_PREFIX = 'enquiries/';
const MAX_ENQUIRIES = 200;

async function readLocalEnquiries(): Promise<Enquiry[]> {
  try {
    const list = JSON.parse(await fs.readFile(ENQUIRY_FILE, 'utf8'));
    return Array.isArray(list) ? list : [];
  } catch (e: any) {
    if (e?.code === 'ENOENT') return [];
    throw e;
  }
}

export async function saveEnquiry(input: EnquiryInput): Promise<void> {
  const mode = storageMode();
  const enquiry: Enquiry = { ...input, id: crypto.randomUUID(), createdAt: new Date().toISOString() };
  if (mode === 'blob') {
    await put(`${ENQUIRY_PREFIX}${Date.now()}.json`, JSON.stringify(enquiry), {
      access: 'public',
      addRandomSuffix: true,
      contentType: 'application/json',
    });
    return;
  }
  if (mode === 'local') {
    const all = await readLocalEnquiries();
    all.unshift(enquiry);
    await fs.mkdir(path.dirname(ENQUIRY_FILE), { recursive: true });
    await fs.writeFile(ENQUIRY_FILE, JSON.stringify(all.slice(0, MAX_ENQUIRIES), null, 2), 'utf8');
    return;
  }
  throw new Error('Messages cannot be saved right now.');
}

/** Newest first. On the live site each enquiry's id is the address of its stored file. */
export async function listEnquiries(): Promise<Enquiry[]> {
  const mode = storageMode();
  if (mode === 'local') return readLocalEnquiries();
  if (mode !== 'blob') return [];
  const { blobs } = await list({ prefix: ENQUIRY_PREFIX, limit: MAX_ENQUIRIES });
  const items = await Promise.all(
    blobs.map(async (b) => {
      try {
        const res = await fetch(b.url, { cache: 'no-store' });
        if (!res.ok) return null;
        const e = (await res.json()) as Enquiry;
        return { ...e, id: b.url } as Enquiry;
      } catch {
        return null;
      }
    }),
  );
  return items.filter((e): e is Enquiry => Boolean(e)).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function deleteEnquiry(id: string): Promise<void> {
  const mode = storageMode();
  if (mode === 'local') {
    const all = await readLocalEnquiries();
    await fs.writeFile(ENQUIRY_FILE, JSON.stringify(all.filter((e) => e.id !== id), null, 2), 'utf8');
    return;
  }
  if (mode === 'blob') {
    // only files inside our own enquiries folder may be removed
    let u: URL;
    try { u = new URL(id); } catch { throw new Error('Unknown message.'); }
    if (u.protocol !== 'https:' || !u.hostname.endsWith('.blob.vercel-storage.com') || !u.pathname.startsWith('/' + ENQUIRY_PREFIX)) {
      throw new Error('Unknown message.');
    }
    await del(id);
    return;
  }
  throw new Error('Nothing to delete.');
}
