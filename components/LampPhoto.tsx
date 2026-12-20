'use client';

import { useEffect, useRef } from 'react';

/*
  Me-page photo: a black and white picture with a lamp swinging above it. Wherever the lamp's light falls, the
  colour picture shows through, so the body turns to light and back to grey as the lamp moves.
  On a computer, moving the mouse over the photo aims the lamp; otherwise it swings by itself.

  The numbers match the default pictures (1122 x 1402): the lamp's cord hangs from x = 558 at the top edge.
*/

const PIVOT_X = 49.73; // % of the width where the cord is fixed
const SPRITE = { left: 39.75, width: 20.32, height: 14.12, originX: 49.1 }; // lamp picture position, in % of the photo

export default function LampPhoto({
  bw,
  color,
  lamp,
  alt,
}: {
  bw: string;
  color: string;
  lamp: string;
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
