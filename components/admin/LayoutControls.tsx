'use client';

import { DEFAULT_LAYOUT, type LayoutPrefs } from './layoutPrefs';

/* The "Customize layout" panel: shown while layout editing is on. Changes apply live and are remembered in this browser. */

export default function LayoutControls({
  prefs,
  onChange,
  onDone,
}: {
  prefs: LayoutPrefs;
  onChange: (p: LayoutPrefs) => void;
  onDone: () => void;
}) {
  const set = (patch: Partial<LayoutPrefs>) => onChange({ ...prefs, ...patch });

  return (
    <section className="admin-layout-panel" aria-label="Customize layout">
      <div className="admin-layout-head">
        <div>
          <h2>Customize layout</h2>
          <p className="admin-muted">
            Drag the menu pages and buttons by their grips (⋮⋮) to put them where you want. Use the controls below to resize
            things. Changes apply instantly and are remembered on this device.
          </p>
        </div>
        <div className="admin-row">
          <button type="button" className="admin-btn ghost" onClick={() => onChange(DEFAULT_LAYOUT)}>Reset layout</button>
          <button type="button" className="admin-btn primary" onClick={onDone}>Done</button>
        </div>
      </div>

      <div className="admin-layout-grid">
        <label>
          <span>Menu width <b>{prefs.sideWidth}px</b></span>
          <input type="range" min={200} max={400} step={4} value={prefs.sideWidth} onChange={(e) => set({ sideWidth: Number(e.target.value) })} />
        </label>

        <label>
          <span>Editing area width <b>{prefs.pageWidth === 0 ? 'Full screen' : `${prefs.pageWidth}px`}</b></span>
          <input
            type="range"
            min={900}
            max={2400}
            step={20}
            value={prefs.pageWidth === 0 ? 2400 : prefs.pageWidth}
            disabled={prefs.pageWidth === 0}
            onChange={(e) => set({ pageWidth: Number(e.target.value) })}
          />
          <span className="admin-check-line">
            <input type="checkbox" checked={prefs.pageWidth === 0} onChange={(e) => set({ pageWidth: e.target.checked ? 0 : 1700 })} />
            Use the full screen width
          </span>
        </label>

        <label>
          <span>Text and button size <b>{prefs.scale}%</b></span>
          <input type="range" min={85} max={135} step={5} value={prefs.scale} onChange={(e) => set({ scale: Number(e.target.value) })} />
        </label>

        <div className="admin-seg-block">
          <span>Menu position</span>
          <div className="admin-seg" role="group" aria-label="Menu position">
            <button type="button" className={prefs.side === 'left' ? 'on' : ''} onClick={() => set({ side: 'left' })}>Left</button>
            <button type="button" className={prefs.side === 'right' ? 'on' : ''} onClick={() => set({ side: 'right' })}>Right</button>
          </div>
        </div>

        <div className="admin-seg-block">
          <span>Save button</span>
          <div className="admin-seg" role="group" aria-label="Save button position">
            <button type="button" className={!prefs.saveFloat ? 'on' : ''} onClick={() => set({ saveFloat: false })}>In the menu</button>
            <button type="button" className={prefs.saveFloat ? 'on' : ''} onClick={() => set({ saveFloat: true })}>Floating</button>
          </div>
        </div>
      </div>
    </section>
  );
}
