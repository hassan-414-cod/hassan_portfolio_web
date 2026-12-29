'use client';

import { useEffect, useRef, useState } from 'react';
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

function FileVideo({ project }: { project: Project }) {
  const [ref, on] = useOnScreen<HTMLVideoElement>();
  const [muted, setMuted] = useState(true);
  const [still, setStill] = useState(false); // the visitor's device asks for less movement: play only when pressed

  useEffect(() => {
    setStill(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }, []);

  useEffect(() => {
    const video = ref.current;
    if (!video || still) return;
    if (on) video.play().catch(() => {});
    else video.pause();
  }, [on, still, ref]);

  return (
    <div className="project-media">
      <video
        ref={ref}
        src={project.video}
        poster={project.image ? sized(project.image, 1080) : undefined}
        muted={muted}
        loop
        playsInline
        controls={still}
        preload={project.image ? 'none' : 'metadata'}
        aria-label={project.title}
      />
      {!still && (
        <button type="button" className="project-sound" aria-pressed={!muted} onClick={() => setMuted((m) => !m)}>
          {muted ? 'Sound on' : 'Sound off'}
        </button>
      )}
    </div>
  );
}

function EmbeddedVideo({ project, embed }: { project: Project; embed: Embed }) {
  const [ref, on] = useOnScreen<HTMLDivElement>();
  return (
    <div ref={ref} className={`project-media project-embed${embed.vertical ? ' vertical' : ''}`}>
      {on ? (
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
    </div>
  );
}

function Media({ project }: { project: Project }) {
  if (project.video) return <FileVideo project={project} />;
  const embed = embedFor(project.link);
  if (embed) return <EmbeddedVideo project={project} embed={embed} />;

  const picture = project.image ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={sized(project.image, 1080)} alt={project.title} loading="lazy" />
  ) : (
    <div className="project-blank" style={{ background: DEFAULT_COVER }}>
      {project.title}
    </div>
  );
  return project.link ? (
    <a className="project-media" href={project.link} target="_blank" rel="noopener noreferrer" aria-label={`Open ${project.title}`}>
      {picture}
    </a>
  ) : (
    <div className="project-media">{picture}</div>
  );
}

/* The Projects page: a drop-down of categories over everything you have added. */
export default function ProjectGrid({ projects, categories }: { projects: Project[]; categories: Category[] }) {
  const [filter, setFilter] = useState('all');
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
          {shown.map((p) => (
            <article key={`${p.title}|${p.video}|${p.image}|${p.link}`} className="project">
              <Media project={p} />
              <div className="project-foot">
                <div>
                  <h2>{p.title}</h2>
                  {p.text && <p>{p.text}</p>}
                </div>
                {p.link && (
                  <a href={p.link} target="_blank" rel="noopener noreferrer" aria-label={`Visit ${p.title}`}>
                    <ArrowUpRight size={20} />
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
