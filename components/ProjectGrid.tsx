'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowUpRight } from './Icons';
import { DEFAULT_COVER, type Category, type Project } from '../lib/content';
import { embedFor, type Embed } from '../lib/video';
import { sized } from '../lib/img';

/* True while the box is on screen. Videos load and play only then, which keeps the page quick and saves storage traffic. */
function useOnScreen<T extends Element>() {
  const ref = useRef<T>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const watch = new IntersectionObserver(([entry]) => setOn(entry.isIntersecting), { threshold: 0.25 });
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  return [ref, on] as const;
}

type MediaProps = {
  project: Project;
  onOpen: () => void;
  resting: boolean;
  sound: boolean; // this window is the one with sound on
  onSound: () => void;
};

/* Speaker with a cross when muted, with sound waves when on. */
function Speaker({ on }: { on: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M11 5 6 9H3v6h3l5 4z" />
      <path d={on ? 'M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14' : 'm16 9 6 6m0-6-6 6'} />
    </svg>
  );
}

/* The three dots on a window: opens what you wrote about the work, over the window. */
function About({ project, className = '' }: { project: Project; className?: string }) {
  const [open, setOpen] = useState(false);
  if (!project.details) return null;
  return (
    <>
      <button
        type="button"
        className={`project-more ${className}`}
        aria-expanded={open}
        aria-label={`Details about ${project.title}`}
        title="Details"
        onClick={() => setOpen((o) => !o)}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <circle cx="12" cy="5" r="2" />
          <circle cx="12" cy="12" r="2" />
          <circle cx="12" cy="19" r="2" />
        </svg>
      </button>
      {open && (
        <div className="project-about">
          <button type="button" className="project-about-close" aria-label="Close details" onClick={() => setOpen(false)}>
            ✕
          </button>
          <h3>{project.title}</h3>
          <p>{project.details}</p>
        </div>
      )}
    </>
  );
}

/* The corner button on every window. */
function Expand({ title, onOpen }: { title: string; onOpen: () => void }) {
  return (
    <button type="button" className="project-expand" aria-label={`View ${title} full screen`} title="View full screen" onClick={onOpen}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
      </svg>
    </button>
  );
}

function FileVideo({ project, onShape, onOpen, resting, sound, onSound }: MediaProps & { onShape: (ratio: number) => void }) {
  const [ref, on] = useOnScreen<HTMLVideoElement>();
  const [still, setStill] = useState(false); // the visitor's device asks for less movement: play only when pressed

  useEffect(() => {
    setStill(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }, []);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (resting) video.pause();
    else if (still) return;
    else if (on) video.play().catch(() => {});
    else video.pause();
  }, [on, still, resting, ref]);

  return (
    <div className="project-media">
      <video
        ref={ref}
        src={project.video}
        poster={project.image ? sized(project.image, 1080) : undefined}
        muted={!sound}
        loop
        playsInline
        controls={still}
        preload={project.image ? 'none' : 'metadata'}
        aria-label={project.title}
        onClick={still ? undefined : onOpen}
        // with the browser's own controls, starting one video stops the rest
        onPlay={
          still
            ? (e) => {
                const me = e.currentTarget;
                document.querySelectorAll<HTMLVideoElement>('.project video').forEach((v) => v !== me && v.pause());
              }
            : undefined
        }
        onLoadedMetadata={(e) => {
          const v = e.currentTarget;
          if (v.videoHeight) onShape(v.videoWidth / v.videoHeight);
        }}
      />
      {!still && (
        <button
          type="button"
          className="project-sound"
          aria-pressed={sound}
          aria-label={sound ? `Mute ${project.title}` : `Turn on sound for ${project.title}`}
          title={sound ? 'Mute' : 'Turn sound on'}
          onClick={onSound}
        >
          <Speaker on={sound} />
        </button>
      )}
      <Expand title={project.title} onOpen={onOpen} />
    </div>
  );
}

function EmbeddedVideo({ project, embed, onOpen, resting }: MediaProps & { embed: Embed }) {
  const [ref, on] = useOnScreen<HTMLDivElement>();
  return (
    <div ref={ref} className={`project-media project-embed${embed.vertical ? ' vertical' : ''}`}>
      {on && !resting ? (
        <iframe
          src={embed.src}
          title={project.title}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      ) : (
        project.image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={sized(project.image, 1080)} alt="" loading="lazy" />
        )
      )}
      <Expand title={project.title} onOpen={onOpen} />
    </div>
  );
}

function Media(props: MediaProps & { onShape: (ratio: number) => void }) {
  const { project, onOpen } = props;
  if (project.video) return <FileVideo {...props} />;
  const embed = embedFor(project.link);
  if (embed) return <EmbeddedVideo {...props} embed={embed} />;

  const picture = project.image ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={sized(project.image, 1080)} alt={project.title} loading="lazy" />
  ) : (
    <div className="project-blank" style={{ background: DEFAULT_COVER }}>
      {project.title}
    </div>
  );
  // a website's picture leads to the website; any other picture opens large
  return (
    <div className="project-media">
      {project.link ? (
        <a className="project-open" href={project.link} target="_blank" rel="noopener noreferrer" aria-label={`Open ${project.title}`}>
          {picture}
        </a>
      ) : project.image ? (
        <button type="button" className="project-open" aria-label={`View ${project.title} full screen`} onClick={onOpen}>
          {picture}
        </button>
      ) : (
        picture
      )}
      {project.image && <Expand title={project.title} onOpen={onOpen} />}
    </div>
  );
}

/* The full screen view: the same work, large and in its own shape, with sound. Esc, the cross or a click outside closes it. */
function Preview({ project, ratio, onClose }: { project: Project; ratio: number; onClose: () => void }) {
  const box = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const embed = project.video ? null : embedFor(project.link);

  useEffect(() => {
    if (!box.current?.open) box.current?.showModal();
    const v = video.current;
    // if the browser refuses to start with sound, start silent; the controls turn sound back on
    v?.play().catch(() => {
      v.muted = true;
      v.play().catch(() => {});
    });
  }, []);

  return (
    <dialog
      ref={box}
      className="lightbox"
      aria-label={project.title}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
    >
      <div className="lightbox-box" style={{ '--r': ratio } as CSSProperties}>
        <div className="lightbox-head">
          <h2>{project.title}</h2>
          <button type="button" className="lightbox-close" onClick={() => box.current?.close()}>
            Close ✕
          </button>
        </div>
        <div className="lightbox-stage">
          <About project={project} />
          {project.video ? (
            <video ref={video} src={project.video} poster={project.image ? sized(project.image, 1920) : undefined} controls loop playsInline />
          ) : embed ? (
            <iframe
              src={embed.src.replace('mute=1', 'mute=0').replace('muted=1', 'muted=0')}
              title={project.title}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={sized(project.image, 1920)} alt={project.title} />
          )}
        </div>
      </div>
    </dialog>
  );
}

const linkLabel = (link: string) => {
  const src = embedFor(link)?.src;
  return !src ? 'Visit website' : src.includes('youtube') ? 'Watch on YouTube' : 'Watch on Vimeo';
};

/* One window, shaped like what it shows: wide for horizontal work, tall for portrait work. */
function Card({ project, onOpen, resting, sound, onSound }: Omit<MediaProps, 'onOpen'> & { onOpen: (ratio: number) => void }) {
  const [measured, setMeasured] = useState(0);
  const embed = project.video ? null : embedFor(project.link);

  // older entries have no saved shape: read it from the picture
  useEffect(() => {
    if (project.ratio || embed || !project.image) return;
    const img = new Image();
    img.onload = () => img.naturalHeight && setMeasured(img.naturalWidth / img.naturalHeight);
    img.src = sized(project.image, 1080);
  }, [project.ratio, project.image, embed]);

  const ratio = embed
    ? embed.vertical ? 9 / 16 : 16 / 9
    : project.ratio || measured || (project.video ? 9 / 16 : 16 / 10);

  return (
    <article className="project" style={{ '--r': ratio } as CSSProperties}>
      <div className="project-window">
        <Media project={project} onShape={setMeasured} onOpen={() => onOpen(ratio)} resting={resting} sound={sound} onSound={onSound} />
        <About project={project} className={project.video || embed || project.image ? 'after' : ''} />
      </div>
      <div className="project-foot">
        <h2>{project.title}</h2>
        {project.text && <p>{project.text}</p>}
        {project.link && (
          <a href={project.link} target="_blank" rel="noopener noreferrer">
            {linkLabel(project.link)} <ArrowUpRight size={14} />
          </a>
        )}
      </div>
    </article>
  );
}

/* The Projects page: a drop-down of categories over everything you have added. */
export default function ProjectGrid({ projects, categories }: { projects: Project[]; categories: Category[] }) {
  const [filter, setFilter] = useState('all');
  const [open, setOpen] = useState<{ project: Project; ratio: number } | null>(null);
  const [sounding, setSounding] = useState(''); // only one window has sound at a time

  // YouTube and Vimeo players have their own sound: quieten them when another video is turned up
  useEffect(() => {
    if (!sounding) return;
    document.querySelectorAll<HTMLIFrameElement>('.project iframe').forEach((f) => {
      const vimeo = f.src.includes('vimeo');
      f.contentWindow?.postMessage(JSON.stringify(vimeo ? { method: 'setMuted', value: true } : { event: 'command', func: 'mute', args: [] }), '*');
    });
  }, [sounding]);
  const used = categories.filter((c) => projects.some((p) => p.categories.includes(c.slug)));
  const shown = filter === 'all' ? projects : projects.filter((p) => p.categories.includes(filter));

  return (
    <main className="projects">
      <div className="projects-head">
        <h1 className="work-title">
          Projects
          {shown.length > 0 && <sup>{String(shown.length).padStart(2, '0')}</sup>}
        </h1>
        {used.length > 0 && (
          <label className="projects-filter">
            <span>Show</span>
            <select value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="all">All projects</option>
              {used.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {shown.length === 0 ? (
        <p className="work-empty">Projects are coming soon.</p>
      ) : (
        <div className="projects-wall">
          {shown.map((p) => {
            const id = `${p.title}|${p.video}|${p.image}|${p.link}`;
            return (
              <Card
                key={id}
                project={p}
                resting={open !== null}
                sound={sounding === id}
                onSound={() => setSounding((s) => (s === id ? '' : id))}
                onOpen={(ratio) => {
                  setSounding('');
                  setOpen({ project: p, ratio });
                }}
              />
            );
          })}
        </div>
      )}
      {open && <Preview project={open.project} ratio={open.ratio} onClose={() => setOpen(null)} />}
    </main>
  );
}
