/* How the admin screen is arranged. Saved in this browser only (it is a personal view setting, not site content). */

export type LayoutPrefs = {
  sideWidth: number; // side menu width in px
  pageWidth: number; // widest the editing area may be in px; 0 = use the whole screen
  scale: number; // text and button size in percent
  side: 'left' | 'right'; // which side the menu sits on
  navOrder: string[]; // order of the menu pages
  footOrder: string[]; // order of the Save / View site / Log out buttons
  saveFloat: boolean; // Save button floats at the bottom right instead of sitting in the menu
};

export const NAV_IDS = ['home', 'me', 'brands', 'projects', 'tags', 'enquiries', 'settings'];
export const FOOT_IDS = ['save', 'view', 'logout'];

export const DEFAULT_LAYOUT: LayoutPrefs = {
  sideWidth: 260,
  pageWidth: 1700,
  scale: 100,
  side: 'left',
  navOrder: NAV_IDS,
  footOrder: FOOT_IDS,
  saveFloat: false,
};

const KEY = 'admin-layout-v1';

function clamp(n: unknown, min: number, max: number, fallback: number) {
  const v = Number(n);
  return Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : fallback;
}

// keep only known ids, in the saved order, and add any that are missing
function order(saved: unknown, all: string[]): string[] {
  const list = Array.isArray(saved) ? saved.filter((x): x is string => typeof x === 'string' && all.includes(x)) : [];
  const unique = list.filter((x, i) => list.indexOf(x) === i);
  return [...unique, ...all.filter((x) => !unique.includes(x))];
}

export function normalizeLayout(raw: unknown): LayoutPrefs {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const d = DEFAULT_LAYOUT;
  return {
    sideWidth: clamp(r.sideWidth, 200, 400, d.sideWidth),
    pageWidth: r.pageWidth === 0 ? 0 : clamp(r.pageWidth, 900, 2400, d.pageWidth),
    scale: clamp(r.scale, 85, 135, d.scale),
    side: r.side === 'right' ? 'right' : 'left',
    navOrder: order(r.navOrder, NAV_IDS),
    footOrder: order(r.footOrder, FOOT_IDS),
    saveFloat: r.saveFloat === true,
  };
}

export function loadLayout(): LayoutPrefs {
  try {
    return normalizeLayout(JSON.parse(localStorage.getItem(KEY) || 'null'));
  } catch {
    return DEFAULT_LAYOUT;
  }
}

export function saveLayout(p: LayoutPrefs) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* private mode or full storage: the layout just won't be remembered */
  }
}
