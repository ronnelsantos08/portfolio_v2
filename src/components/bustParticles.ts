// The loader's artwork: a bust built from square particles that fly in from below as loading
// progresses (bottom first, hair last). It reuses the idea of your photo's scatter effect,
// so moving the cursor over it pushes the dots around.

const W = 320; // logical size = the card's 4:5 shape
const H = 400;
const STEP = 7; // spacing between particles
const RADIUS = 46; // cursor push radius

const INK: [number, number, number] = [17, 24, 39];
const ORANGE: [number, number, number] = [251, 146, 60];
const PURPLE: [number, number, number] = [168, 85, 247];
const INDIGO: [number, number, number] = [99, 102, 241];

interface Dot {
  tx: number; // where it ends up
  ty: number;
  sx: number; // where it starts
  sy: number;
  t: number; // when (0..1 of progress) it starts flying
  ox: number; // cursor push offset
  oy: number;
  vx: number;
  vy: number;
  c: string;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const rgb = (a: [number, number, number], b: [number, number, number], t: number) =>
  `rgb(${Math.round(lerp(a[0], b[0], t))},${Math.round(lerp(a[1], b[1], t))},${Math.round(lerp(a[2], b[2], t))})`;

function paintShape(c: CanvasRenderingContext2D) {
  c.beginPath(); // head
  c.ellipse(160, 150, 64, 78, 0, 0, Math.PI * 2);
  c.fill();
  c.fillRect(134, 205, 52, 70); // neck
  c.beginPath(); // shoulders
  c.moveTo(16, H);
  c.bezierCurveTo(16, 318, 70, 268, 160, 268);
  c.bezierCurveTo(250, 268, 304, 318, 304, H);
  c.closePath();
  c.fill();
}

export type Bust = {
  draw(progress: number): void;
  pointer(clientX: number, clientY: number): void;
  release(): void;
};

export function createBust(canvas: HTMLCanvasElement, reduce: boolean): Bust | null {
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = W * dpr;
  canvas.height = H * dpr;

  // Sample the silhouette into a grid of particles
  const off = document.createElement("canvas");
  off.width = W;
  off.height = H;
  const o = off.getContext("2d", { willReadFrequently: true });
  if (!o) return null;
  o.fillStyle = "#000";
  paintShape(o);
  const data = o.getImageData(0, 0, W, H).data;

  const dots: Dot[] = [];
  for (let y = STEP / 2; y < H; y += STEP) {
    for (let x = STEP / 2; x < W; x += STEP) {
      if (data[(Math.floor(y) * W + Math.floor(x)) * 4 + 3] <= 128) continue;
      const tx = x + (Math.random() - 0.5) * 1.5;
      const ty = y + (Math.random() - 0.5) * 1.5;
      // Hair is ink, face and neck are orange, the shirt fades purple to indigo
      const c =
        ty < 114 ? rgb(INK, INK, 0) : ty < 262 ? rgb(ORANGE, ORANGE, 0) : rgb(PURPLE, INDIGO, Math.min(1, (ty - 262) / 138));
      dots.push({
        tx,
        ty,
        sx: tx + (Math.random() - 0.5) * 240,
        sy: ty + 150 + Math.random() * 280,
        t: 0.04 + 0.78 * (1 - (ty - 72) / (H - 72)) + Math.random() * 0.1,
        ox: 0,
        oy: 0,
        vx: 0,
        vy: 0,
        c,
      });
    }
  }

  let mx = -9999;
  let my = -9999;
  const size = STEP * 0.66;

  return {
    draw(progress) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);

      for (let i = 0; i < dots.length; i++) {
        const d = dots[i];
        const q = Math.min(1, Math.max(0, (progress * 1.15 - d.t) / 0.2));
        if (q <= 0) continue;
        const e = reduce ? 1 : 1 - Math.pow(1 - q, 3);

        if (!reduce && q >= 1) {
          // Settled: let the cursor push it around, then spring back
          const dx = d.tx + d.ox - mx;
          const dy = d.ty + d.oy - my;
          const dist = Math.hypot(dx, dy);
          if (dist < RADIUS) {
            const f = (1 - dist / RADIUS) * 2.6;
            d.vx += (dx / (dist + 1)) * f + (Math.random() - 0.5) * 0.7;
            d.vy += (dy / (dist + 1)) * f + (Math.random() - 0.5) * 0.7;
          }
          d.vx += -d.ox * 0.05;
          d.vy += -d.oy * 0.05;
          d.vx *= 0.88;
          d.vy *= 0.88;
          d.ox += d.vx;
          d.oy += d.vy;
        }

        const x = lerp(d.sx, d.tx, e) + d.ox;
        const y = lerp(d.sy, d.ty, e) + d.oy;
        ctx.globalAlpha = reduce ? 1 : Math.min(1, q * 2);
        ctx.fillStyle = d.c;
        ctx.fillRect(x - size / 2, y - size / 2, size, size);
      }

      // Glasses fade in at the very end
      if (progress > 0.9) {
        ctx.globalAlpha = Math.min(1, (progress - 0.9) / 0.1);
        ctx.strokeStyle = "#111827";
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(133, 152, 19, 0, Math.PI * 2);
        ctx.moveTo(206, 152);
        ctx.arc(187, 152, 19, 0, Math.PI * 2);
        ctx.moveTo(152, 148);
        ctx.lineTo(168, 148);
        ctx.moveTo(114, 148);
        ctx.lineTo(100, 145);
        ctx.moveTo(206, 148);
        ctx.lineTo(220, 145);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    },

    pointer(clientX, clientY) {
      const r = canvas.getBoundingClientRect();
      const x = ((clientX - r.left) / r.width) * W;
      const y = ((clientY - r.top) / r.height) * H;
      if (x >= 0 && x <= W && y >= 0 && y <= H) {
        mx = x;
        my = y;
      } else {
        mx = my = -9999;
      }
    },

    release() {
      mx = my = -9999;
    },
  };
}
