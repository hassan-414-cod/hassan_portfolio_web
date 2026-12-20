'use client';

import { useEffect, useRef } from 'react';

/*
  Me-page photo: a black and white picture with a lamp swinging above it. Wherever the lamp's light falls, the
  colour picture shows through, so the body turns to light and back to grey as the lamp moves.
  On a computer, moving the mouse over the photo aims the lamp; otherwise it swings by itself.

  The numbers match the default pictures (1122 x 1402): the lamp's cord hangs from x = 558 at the top edge.
*/

const PIVOT_X = 49.73; // % of the width where the cord is fixed
/*
  Floor shadow, worked out from the geometry. The bulb hangs about 150 px (of the 1122 px wide picture) below the cord and
  sits about 1180 px above the floor; the part of the body that casts the shadow is about 600 px above the floor.
  A point 600 px up is projected onto the floor from the bulb, so it lands at  bulb + (point - bulb) * 1180 / (1180 - 600).
  When the bulb moves sideways by d, the shadow therefore moves by  d * (1 - 1180 / 580) = -1.03 * d  (the other way).
  d = 150 * sin(angle), so the shadow moves  -155 * sin(angle)  px, which is  -13.8 * sin(angle)  % of the width.
*/
const SHADOW_SHIFT = 9; // calculated value is 13.8; it is shown at about two thirds so the slide stays gentle and unobtrusive
const SHADOW_TOP = 82.74; // the shadow picture covers the bottom part of the photo, from y = 1160 of 1402

const SPRITE = { left: 39.75, width: 20.32, height: 14.12, originX: 49.1 }; // lamp picture position, in % of the photo

export default function LampPhoto({
  bw,
  color,
  lamp,
  shadow,
  alt,
}: {
  bw: string;
  color: string;
  lamp: string;
  shadow: string;
  alt: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const set = (phi: number) => {
      // phi: which way the light points, in degrees. 0 = straight down, positive = to the right
      el.style.setProperty('--phi', `${phi.toFixed(2)}deg`);
      el.style.setProperty('--dir', `${(180 - phi).toFixed(2)}deg`);
      el.style.setProperty('--shx', `${(-SHADOW_SHIFT * Math.sin((phi * Math.PI) / 180)).toFixed(3)}%`);
    };

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      set(6); // no movement: the lamp rests slightly to one side
      return;
    }

    const AMPLITUDE = 17; // how far it swings each way
    const PERIOD = 5900; // ms for one full swing there and back
    let raf = 0;
    let phi = 0;
    let aim: number | null = null; // set while the mouse is over the photo
    let visible = true;
    const t0 = performance.now();

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (!visible) return;
      const auto = AMPLITUDE * Math.sin(((now - t0) / PERIOD) * Math.PI * 2);
      const goal = aim ?? auto;
      phi += (goal - phi) * (aim === null ? 0.1 : 0.14); // eases toward the goal so it never jumps
      set(phi);
    };
    raf = requestAnimationFrame(frame);

    const move = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const r = el.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * 100 - PIVOT_X; // % from the cord
      const y = ((e.clientY - r.top) / r.height) * 125; // same units (the photo is 1.25 times taller than wide)
      aim = Math.max(-34, Math.min(34, (Math.atan2(x, Math.max(y, 4)) * 180) / Math.PI));
    };
    const leave = () => {
      aim = null;
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    io.observe(el);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', leave);
    };
  }, []);

  return (
    <div className="lp" ref={ref} style={{ ['--pivot' as string]: `${PIVOT_X}%` }}>
      <img className="lp-layer" src={bw} alt={alt} />
      {/* the light only exists below the lamp's cover: a clip edge that swings with the lamp */}
      <div className="lp-clip" aria-hidden>
        <div className="lp-clip-in">
          <div className="lp-fade">
            <div className="lp-cone">
              <img className="lp-layer" src={color} alt="" aria-hidden />
            </div>
          </div>
          <div className="lp-shaft" />
        </div>
      </div>
      {shadow && (
        <>
          {/* one picture, two halves: the shadow on top (it moves), the shoes and chair legs below (they stay and cover the shadow) */}
          <div className="lp-shadow" aria-hidden style={{ top: `${SHADOW_TOP}%`, backgroundImage: `url(${shadow})` }} />
          <div className="lp-front" aria-hidden style={{ top: `${SHADOW_TOP}%`, backgroundImage: `url(${shadow})` }} />
        </>
      )}
      {lamp && (
        <img
          className="lp-lamp"
          src={lamp}
          alt=""
          aria-hidden
          style={{
            left: `${SPRITE.left}%`,
            width: `${SPRITE.width}%`,
            height: `${SPRITE.height}%`,
            transformOrigin: `${SPRITE.originX}% 0`,
          }}
        />
      )}
    </div>
  );
}
