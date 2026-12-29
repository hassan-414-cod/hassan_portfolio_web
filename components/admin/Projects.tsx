'use client';

import { useEffect, useRef, useState } from 'react';
import { upload } from '@vercel/blob/client';
import type { Project, SiteContent } from '../../lib/content';
import { MAX_VIDEO_BYTES, embedFor } from '../../lib/video';
import { sized } from '../../lib/img';
import { Field, ImageField, uploadImage } from './fields';
import { Grip, SortableItem, SortableList } from './Sortable';

type Edit = (fn: (d: SiteContent) => void) => void;
type Mode = 'blob' | 'local' | 'none';

const titleFrom = (name: string) =>
  name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim().slice(0, 80) || 'Untitled';

/** A still from the video, used as its picture until you choose another, and the video's shape.
    Missing either one is not a problem. */
async function stillFrom(file: File): Promise<{ image: string; ratio: number }> {
  const src = URL.createObjectURL(file);
  let ratio = 0;
  try {
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';
    video.src = src;
    await new Promise<void>((ok, fail) => {
      video.onloadeddata = () => ok();
      video.onerror = () => fail(new Error('unreadable'));
      setTimeout(() => fail(new Error('timeout')), 15000);
    });
    ratio = video.videoHeight ? video.videoWidth / video.videoHeight : 0;
    const at = Math.min(1, (Number.isFinite(video.duration) ? video.duration : 0) / 4);
    if (at > 0) {
      await new Promise<void>((ok) => {
        video.onseeked = () => ok();
        setTimeout(ok, 5000);
        video.currentTime = at;
      });
    }
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d')!.drawImage(video, 0, 0);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/webp', 0.82));
    if (!blob) return { image: '', ratio };
    const ext = blob.type === 'image/webp' ? 'webp' : 'png';
    return { image: await uploadImage(new File([blob], `still.${ext}`, { type: blob.type })), ratio };
  } catch {
    return { image: '', ratio };
  } finally {
    URL.revokeObjectURL(src);
  }
}

async function uploadVideo(file: File, mode: Mode, onProgress: (pct: number) => void): Promise<string> {
  if (file.type !== 'video/mp4' && file.type !== 'video/webm') {
    throw new Error(`"${file.name}" is not an MP4 or WebM video. Export it as MP4, or paste a YouTube link instead.`);
  }
  if (file.size > MAX_VIDEO_BYTES) {
    throw new Error(`"${file.name}" is over 30 MB. Make it smaller, or put it on YouTube and paste the link.`);
  }
  if (mode === 'local') {
    const form = new FormData();
    form.append('file', file);
    const res = await fetch('/api/admin/upload-video', { method: 'POST', body: form });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.url) throw new Error(json.error || 'Upload failed.');
    return json.url as string;
  }
  if (mode !== 'blob') throw new Error('Uploading is not set up on this site yet.');
  const ext = file.type === 'video/webm' ? 'webm' : 'mp4';
  const blob = await upload(`uploads/video-${Date.now().toString(36)}.${ext}`, file, {
    access: 'public',
    handleUploadUrl: '/api/admin/upload-video',
    contentType: file.type,
    onUploadProgress: (p) => onProgress(Math.round(p.percentage)),
  });
  return blob.url;
}

/* The "Projects" page of the admin: add videos, pictures and website links, tag them and drag them into order. */
export default function ProjectsPanel({
  data,
  edit,
  mode,
  addTag,
}: {
  data: SiteContent;
  edit: Edit;
  mode: Mode;
  addTag: (name: string) => boolean;
}) {
  const files = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [newTag, setNewTag] = useState('');
  const full = data.projects.length >= 100;

  const blank = (title: string): Project => ({ title, text: '', details: '', categories: [], video: '', image: '', link: '', ratio: 0 });

  // The Projects page shapes each window before anything has loaded, so note the shape of pictures that have none yet.
  const unmeasured = data.projects.filter((p) => !p.ratio && p.image).map((p) => p.image).join('\n');
  useEffect(() => {
    for (const url of unmeasured ? unmeasured.split('\n') : []) {
      const img = new Image();
      img.onload = () => {
        if (!img.naturalHeight) return;
        edit((d) => {
          for (const p of d.projects) if (p.image === url && !p.ratio) p.ratio = img.naturalWidth / img.naturalHeight;
        });
      };
      img.src = sized(url, 640);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unmeasured]);

  /** New projects go to the top, so the newest work is seen first. */
  async function addFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(e.target.files || []);
    e.target.value = '';
    setError('');
    const problems: string[] = [];
    for (const [i, file] of picked.entries()) {
      const label = `${i + 1} of ${picked.length}: ${file.name}`;
      setBusy(`Uploading ${label}`);
      try {
        const project = blank(titleFrom(file.name));
        if (file.type.startsWith('video/')) {
          project.video = await uploadVideo(file, mode, (pct) => setBusy(`Uploading ${label} (${pct}%)`));
          Object.assign(project, await stillFrom(file));
        } else {
          project.image = await uploadImage(file);
        }
        edit((d) => { d.projects.unshift(project); });
      } catch (err: any) {
        problems.push(err?.message || `Could not upload ${file.name}.`);
      }
    }
    setBusy('');
    setError(problems.join(' '));
  }

  return (
    <section className="admin-panel">
      <h2>Projects</h2>
      <p className="admin-muted">
        Everything here shows on the Projects page. Upload videos or pictures, or add a website or YouTube link.
        Videos: MP4 or WebM, up to 30 MB each. Longer ones are better on YouTube, which does not use your storage.
      </p>

      <div className="admin-row">
        <button type="button" className="admin-btn primary" disabled={!!busy || full} onClick={() => files.current?.click()}>
          {busy ? 'Uploading…' : '+ Upload videos or pictures'}
        </button>
        <button type="button" className="admin-btn" disabled={full} onClick={() => edit((d) => { d.projects.unshift(blank('New project')); })}>
          + Add a link
        </button>
        <input
          ref={files}
          type="file"
          multiple
          accept="video/mp4,video/webm,image/jpeg,image/png,image/webp,image/avif,image/gif"
          hidden
          onChange={addFiles}
        />
      </div>
      {busy && <p className="admin-muted" role="status">{busy}</p>}
      {error && <p className="admin-error" role="alert">{error}</p>}
      {data.projects.length === 0 && <p className="admin-muted">No projects yet.</p>}
      {data.projects.length > 0 && <p className="admin-muted">Drag by the grip (⋮⋮) to change the order. Press Save when you are done.</p>}

      <SortableList
        ids={data.projects.map((_, i) => String(i))}
        onMove={(from, to) =>
          edit((d) => {
            const [item] = d.projects.splice(from, 1);
            d.projects.splice(to, 0, item);
          })
        }
      >
        {data.projects.map((p, i) => (
          <SortableItem key={i} id={String(i)} className="admin-item">
            {(handle) => (
              <>
                <div className="admin-item-head">
                  <Grip handle={handle} label={`Drag ${p.title}`} />
                  <span className="admin-num">{i + 1}</span>
                  <strong>{p.title || 'Untitled'}</strong>
                  <button type="button" className="admin-btn danger small" onClick={() => edit((d) => { d.projects.splice(i, 1); })}>
                    Delete
                  </button>
                </div>

                <Field label="Title" value={p.title} onChange={(v) => edit((d) => { d.projects[i].title = v; })} />
                <Field label="One line about it (optional)" value={p.text} onChange={(v) => edit((d) => { d.projects[i].text = v; })} />
                <Field
                  label="Details (optional)"
                  multiline
                  rows={4}
                  value={p.details || ''}
                  placeholder="What the video is, your role, the results…"
                  hint="Visitors see this when they press the ⋮ button on this project. Up to 800 characters."
                  onChange={(v) => edit((d) => { d.projects[i].details = v; })}
                />
                {p.video && (
                  <div className="admin-field">
                    <span>Video</span>
                    <video className="admin-video" src={p.video} poster={p.image || undefined} controls preload="none" />
                    <button type="button" className="admin-btn ghost small" onClick={() => edit((d) => { d.projects[i].video = ''; d.projects[i].ratio = 0; })}>
                      Remove video
                    </button>
                  </div>
                )}
                <Field
                  label="Link (website, YouTube or Vimeo)"
                  value={p.link}
                  placeholder="https://…"
                  hint={
                    p.link && !/^https?:\/\//.test(p.link)
                      ? 'Start the link with https://'
                      : embedFor(p.link)
                        ? 'This video will play on the Projects page, with a link to it underneath.'
                        : undefined
                  }
                  onChange={(v) => edit((d) => { d.projects[i].link = v.trim(); })}
                />
                <ImageField
                  label={p.video ? 'Still picture (shown before the video plays)' : 'Picture'}
                  value={p.image}
                  onChange={(v) => edit((d) => { d.projects[i].image = v; if (!d.projects[i].video) d.projects[i].ratio = 0; })}
                />
                <div className="admin-field">
                  <span>Categories (the drop-down on the Projects page)</span>
                  <div className="admin-checks">
                    {data.categories.map((c) => (
                      <label key={c.slug} className="admin-check">
                        <input
                          type="checkbox"
                          checked={p.categories.includes(c.slug)}
                          onChange={(e) =>
                            edit((d) => {
                              const list = d.projects[i].categories;
                              if (e.target.checked) list.push(c.slug);
                              else d.projects[i].categories = list.filter((x) => x !== c.slug);
                            })
                          }
                        />
                        {c.name}
                      </label>
                    ))}
                  </div>
                </div>
              </>
            )}
          </SortableItem>
        ))}
      </SortableList>

      {data.projects.length > 0 && (
        <form
          className="admin-addtag"
          onSubmit={(e) => {
            e.preventDefault();
            if (addTag(newTag)) setNewTag('');
          }}
        >
          <input
            type="text"
            value={newTag}
            maxLength={40}
            placeholder="New category, for example Web"
            aria-label="New category name"
            onChange={(e) => setNewTag(e.target.value)}
          />
          <button type="submit" className="admin-btn" disabled={!newTag.trim()}>+ Add category</button>
        </form>
      )}
    </section>
  );
}
