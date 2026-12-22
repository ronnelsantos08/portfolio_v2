// Your ParticleCutout scatter effect, adapted to work on a LIVE image (the 3D render)
// instead of a static PNG. Same knobs, same physics.

const RES = 768;        // canvas resolution (width); height follows the card shape
const STEP_DESKTOP = 3; // particle size in canvas px on desktop (smaller = finer dust)
const STEP_PHONE = 4;   // phones get bigger pieces to stay smooth
const RADIUS = 100;     // how close the cursor must be to scatter pixels (scaled with RES)
const SPARKS = false;   // true = scattered pieces turn orange instead of keeping their colors

interface Particle {
  idx: number;
  ox: number;
  oy: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  c: string;
}

export type ParticleLayer = {
  resize(): void;
  draw(src: HTMLCanvasElement): void; // call once per frame, right after the 3D render
  pointer(clientX: number, clientY: number): void;
  release(): void;
};

export function createParticleLayer(cv: HTMLCanvasElement, disabled: boolean): ParticleLayer | null {
  const ctx = cv.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;

  const STEP = window.innerWidth < 768 ? STEP_PHONE : STEP_DESKTOP;
  const s = RES / 320; // keeps the feel the same at any resolution
  const R = RADIUS * (RES / 512);

  let H = RES;
  let cols = 1;
  let flags = new Uint8Array(1); // which grid cells currently have a loose piece
  let parts: Particle[] = [];
  let mx = -9999;
  let my = -9999;
  let pointerIn = false;

  // Pieces are created lazily, only for pixels the cursor actually touches,
  // taking their color from the current 3D frame.
  const spawn = () => {
    const x0 = Math.max(0, Math.floor((mx - R) / STEP) * STEP);
    const y0 = Math.max(0, Math.floor((my - R) / STEP) * STEP);
    const x1 = Math.min(RES, Math.ceil((mx + R) / STEP) * STEP);
    const y1 = Math.min(H, Math.ceil((my + R) / STEP) * STEP);
    const w = x1 - x0;
    const h = y1 - y0;
    if (w <= 0 || h <= 0) return;
    const d = ctx.getImageData(x0, y0, w, h).data;
    for (let y = y0; y < y1; y += STEP) {
      for (let x = x0; x < x1; x += STEP) {
        const idx = (y / STEP) * cols + x / STEP;
        if (flags[idx] || Math.hypot(x - mx, y - my) >= R) continue;
        const i = ((y - y0) * w + (x - x0)) * 4;
        if (d[i + 3] > 128) {
          flags[idx] = 1;
          parts.push({ idx, ox: x, oy: y, x, y, vx: 0, vy: 0, c: `rgb(${d[i]},${d[i + 1]},${d[i + 2]})` });
        }
      }
    }
  };

  return {
    resize() {
      const w = cv.offsetWidth || 1;
      const h = cv.offsetHeight || 1;
      H = Math.max(1, Math.round((RES * h) / w));
      cv.width = RES;
      cv.height = H;
      cols = Math.ceil(RES / STEP);
      flags = new Uint8Array(cols * Math.ceil(H / STEP));
      parts = [];
    },

    draw(src) {
      ctx.clearRect(0, 0, RES, H);
      ctx.drawImage(src, 0, 0, RES, H);
      if (disabled) return; // reduced motion: just show the 3D render
      if (pointerIn) spawn();
      if (!parts.length) return;

      const moved: Particle[] = [];
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        const dx = p.x - mx;
        const dy = p.y - my;
        const dist = Math.hypot(dx, dy);
        if (dist < R) {
          const f = (1 - dist / R) * 3.2 * s;
          p.vx += (dx / (dist + 1)) * f + (Math.random() - 0.4) * 1.4 * s;
          p.vy += (dy / (dist + 1)) * f - Math.random() * 1.2 * s;
        }
        p.vx += (p.ox - p.x) * 0.035;
        p.vy += (p.oy - p.y) * 0.035;
        p.vx *= 0.9;
        p.vy *= 0.9;
        p.x += p.vx;
        p.y += p.vy;
        const off = Math.hypot(p.x - p.ox, p.y - p.oy);
        if (off <= 1.2 && Math.hypot(p.vx, p.vy) < 0.2) {
          // Back home: let the 3D render show through again
          flags[p.idx] = 0;
          parts[i] = parts[parts.length - 1];
          parts.pop();
        } else if (off > 1.2) {
          moved.push(p);
        }
      }

      // Cut a hole in the render where each piece used to be, then draw the loose pieces
      for (let i = 0; i < moved.length; i++) ctx.clearRect(moved[i].ox, moved[i].oy, STEP, STEP);
      for (let i = 0; i < moved.length; i++) {
        const p = moved[i];
        const off = Math.hypot(p.x - p.ox, p.y - p.oy);
        ctx.globalAlpha = Math.max(0.25, 1 - off / (90 * s));
        ctx.fillStyle = SPARKS ? "#fb923c" : p.c;
        ctx.fillRect(p.x, p.y, STEP, STEP);
      }
      ctx.globalAlpha = 1;
    },

    pointer(clientX, clientY) {
      const r = cv.getBoundingClientRect();
      const x = ((clientX - r.left) * RES) / r.width;
      const y = ((clientY - r.top) * H) / r.height;
      if (x >= 0 && x <= RES && y >= 0 && y <= H) {
        mx = x;
        my = y;
        pointerIn = true;
      } else {
        mx = my = -9999;
        pointerIn = false;
      }
    },

    release() {
      mx = my = -9999;
      pointerIn = false;
    },
  };
}
