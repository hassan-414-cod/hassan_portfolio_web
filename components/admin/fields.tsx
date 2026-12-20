'use client';

import { useRef, useState } from 'react';

/* Small form pieces used by the admin editor. */

export function Field({
  label,
  hint,
  value,
  onChange,
  multiline = false,
  rows = 3,
  placeholder,
}: {
  label: string;
  hint?: string;
  value: string;
  onChange: (v: string) => void;
  multiline?: boolean;
  rows?: number;
  placeholder?: string;
}) {
  return (
    <label className="admin-field">
      <span>{label}</span>
      {multiline ? (
        <textarea value={value} rows={rows} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input type="text" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      )}
      {hint && <small>{hint}</small>}
    </label>
  );
}

// Big pictures are shrunk in the browser first (to at most 2400 px) so they upload fast and stay under the size limit.
async function prepare(file: File): Promise<File> {
  if (!file.type.startsWith('image/') || file.type === 'image/gif') return file;
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 2400 / Math.max(bmp.width, bmp.height));
    if (scale === 1 && file.size < 1.5 * 1024 * 1024) return file;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/webp', 0.86));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.webp', { type: 'image/webp' });
  } catch {
    return file;
  }
}

export async function uploadImage(file: File): Promise<string> {
  const ready = await prepare(file);
  const form = new FormData();
  form.append('file', ready);
  const res = await fetch('/api/admin/upload', { method: 'POST', body: form });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.url) throw new Error(json.error || 'Upload failed.');
  return json.url as string;
}

/* Live preview with zoom and position sliders. It uses the same rules as the home page hero,
   so what you see here is how the picture is framed on the site. You can also drag the picture. */
export function FrameField({
  image,
  zoom,
  x,
  y,
  onChange,
  defaults,
}: {
  image: string;
  zoom: number;
  x: number;
  y: number;
  onChange: (v: { zoom: number; x: number; y: number }) => void;
  defaults: { zoom: number; x: number; y: number };
}) {
  const frame = useRef<HTMLDivElement>(null);
  const drag = useRef<{ px: number; py: number; x: number; y: number } | null>(null);
  const clamp = (n: number) => Math.min(100, Math.max(0, Math.round(n)));
  const s = zoom / 100;

  function down(e: React.PointerEvent<HTMLDivElement>) {
    if (s <= 1) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { px: e.clientX, py: e.clientY, x, y };
  }
  function move(e: React.PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    const box = frame.current?.getBoundingClientRect();
    if (!d || !box || s <= 1) return;
    // dragging the picture right shows more of its left side
    onChange({
      zoom,
      x: clamp(d.x - ((e.clientX - d.px) / box.width / (s - 1)) * 100),
      y: clamp(d.y - ((e.clientY - d.py) / box.height / (s - 1)) * 100),
    });
  }
  function up() {
    drag.current = null;
  }

  if (!image) return null;

  return (
    <div className="admin-field">
      <span>Zoom and position</span>
      <div
        ref={frame}
        className={`admin-frame${s > 1 ? ' movable' : ''}`}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={image}
          alt=""
          draggable={false}
          style={{ transform: `scale(${s})`, transformOrigin: `${x}% ${y}%`, objectPosition: `${x}% ${y}%` }}
        />
        <div className="admin-frame-fade" />
      </div>
      <div className="admin-sliders">
        <label>
          <span>Zoom <b>{zoom}%</b></span>
          <input type="range" min={100} max={300} step={1} value={zoom} onChange={(e) => onChange({ zoom: Number(e.target.value), x, y })} />
        </label>
        <label>
          <span>Left ↔ Right <b>{x}</b></span>
          <input type="range" min={0} max={100} step={1} value={x} disabled={s <= 1} onChange={(e) => onChange({ zoom, x: Number(e.target.value), y })} />
        </label>
        <label>
          <span>Up ↕ Down <b>{y}</b></span>
          <input type="range" min={0} max={100} step={1} value={y} disabled={s <= 1} onChange={(e) => onChange({ zoom, x, y: Number(e.target.value) })} />
        </label>
        <button type="button" className="admin-btn ghost" onClick={() => onChange(defaults)}>Reset</button>
      </div>
      <small>
        The whole picture is always shown. Zoom in to enlarge it, then move it with the sliders or by dragging the preview.
        On phones the picture fills a taller box, so Left ↔ Right decides which part stays in view.
      </small>
    </div>
  );
}

export function ImageField({
  label,
  hint,
  value,
  onChange,
  fallback,
}: {
  label: string;
  hint?: string;
  value: string;
  onChange: (v: string) => void;
  fallback?: string; // shown in the preview when there is no picture
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      onChange(await uploadImage(file));
    } catch (err: any) {
      setError(err?.message || 'Upload failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="admin-field">
      <span>{label}</span>
      <div className="admin-image">
        <div
          className="admin-thumb"
          style={{ background: value ? `center / cover no-repeat url(${value})` : fallback || '#0b1220' }}
          aria-hidden
        >
          {!value && !fallback && <em>No picture</em>}
        </div>
        <div className="admin-image-side">
          <div className="admin-row">
            <button type="button" className="admin-btn" disabled={busy} onClick={() => input.current?.click()}>
              {busy ? 'Uploading…' : value ? 'Replace picture' : 'Upload picture'}
            </button>
            {value && (
              <button type="button" className="admin-btn ghost" disabled={busy} onClick={() => onChange('')}>
                Remove
              </button>
            )}
          </div>
          <input
            type="text"
            className="admin-small-input"
            value={value}
            placeholder="or paste a picture link (https://…)"
            onChange={(e) => onChange(e.target.value)}
          />
          {error && <p className="admin-error" role="alert">{error}</p>}
        </div>
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/gif" hidden onChange={pick} />
      </div>
      {hint && <small>{hint}</small>}
    </div>
  );
}
