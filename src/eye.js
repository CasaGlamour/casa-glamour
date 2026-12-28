// Ojo dibujado en canvas 2D. level 0..3 = efecto de extensiones; zoom 0..1 = entrar por la pupila.
const TAU = Math.PI * 2;
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const bez = (p, t) => {
  const m = 1 - t, f = (i) => m * m * m * p[0][i] + 3 * m * m * t * p[1][i] + 3 * m * t * t * p[2][i] + t * t * t * p[3][i];
  return [f(0), f(1)];
};
const rnd = (n) => { const x = Math.sin(n * 91.7 + 1.3) * 43758.5453; return x - Math.floor(x); };
const FANS = [1, 3, 5, 8];
const PUPIL = '#04100a';

export function drawEye(ctx, w, h, { level, zoom, blink, lx, ly }) {
  const narrow = w < 800;
  const unit = narrow ? w * 0.42 : Math.min(w * 0.25, h * 0.43);
  const cx0 = narrow ? w * 0.5 : w * 0.66, cy0 = narrow ? h * 0.36 : h * 0.57;
  const S = unit * Math.pow(Math.hypot(w, h) / unit / 0.14, zoom * zoom * (3 - 2 * zoom));
  const ix = lx * 0.13 * (1 - zoom), iy = -0.07 + ly * 0.07 * (1 - zoom);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  const dpr = ctx.canvas.width / w;
  const cx = mix(cx0, w / 2, clamp(zoom * 1.6)), cy = mix(cy0, h / 2, clamp(zoom * 1.6));
  ctx.setTransform(S * dpr, 0, 0, S * dpr, (cx - ix * S * zoom) * dpr, (cy - iy * S * zoom) * dpr);

  const o = 1 - blink;
  const up = [[-1, 0.14], [-0.5, mix(0.42, -0.72, o)], [0.35, mix(0.46, -0.76, o)], [1, -0.1]];
  const lo = [[1, -0.1], [0.55, 0.46], [-0.45, 0.52], [-1, 0.14]];
  const lid = () => { ctx.beginPath(); ctx.moveTo(...up[0]); ctx.bezierCurveTo(...up[1], ...up[2], ...up[3]); ctx.bezierCurveTo(...lo[1], ...lo[2], ...lo[3]); };

  // Sombra de párpado
  let g = ctx.createRadialGradient(0.15, -0.35, 0.1, 0.1, -0.3, 1.25);
  g.addColorStop(0, 'rgba(155,17,56,.42)');
  g.addColorStop(1, 'rgba(155,17,56,0)');
  ctx.fillStyle = g;
  ctx.fillRect(-1.6, -1.9, 3.4, 3.4);
  // Pliegue
  ctx.strokeStyle = 'rgba(90,16,34,.55)';
  ctx.lineWidth = 0.014;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-0.92, -0.12); ctx.bezierCurveTo(-0.5, -0.86, 0.4, -0.94, 1.08, -0.28); ctx.stroke();

  ctx.save();
  lid(); ctx.clip();
  g = ctx.createRadialGradient(0, 0, 0.1, 0, 0, 1.05);
  g.addColorStop(0, '#fffdfb'); g.addColorStop(0.7, '#fbeeea'); g.addColorStop(1, '#e2a9a4');
  ctx.fillStyle = g; ctx.fillRect(-1.2, -1, 2.4, 2);
  // Iris verde musgo con anillo de oro
  const r = 0.42, pr = 0.17;
  g = ctx.createRadialGradient(ix, iy, pr, ix, iy, r);
  g.addColorStop(0, '#e2c068'); g.addColorStop(0.22, '#4f8f5a'); g.addColorStop(0.7, '#12603e'); g.addColorStop(1, '#06281a');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(ix, iy, r, 0, TAU); ctx.fill();
  ctx.lineWidth = 0.005;
  for (let i = 0; i < 110; i++) {
    const a = (i / 110) * TAU + rnd(i) * 0.05, r0 = pr + rnd(i + 5) * 0.05, r1 = r * (0.72 + rnd(i + 9) * 0.25);
    ctx.strokeStyle = i % 3 ? 'rgba(240,214,130,.38)' : 'rgba(3,30,18,.5)';
    ctx.beginPath(); ctx.moveTo(ix + Math.cos(a) * r0, iy + Math.sin(a) * r0); ctx.lineTo(ix + Math.cos(a + 0.04) * r1, iy + Math.sin(a + 0.04) * r1); ctx.stroke();
  }
  ctx.fillStyle = PUPIL; ctx.beginPath(); ctx.arc(ix, iy, pr, 0, TAU); ctx.fill();
  // Sombra del párpado sobre el ojo
  g = ctx.createLinearGradient(0, -0.6, 0, -0.1);
  g.addColorStop(0, 'rgba(60,10,24,.55)'); g.addColorStop(1, 'rgba(60,10,24,0)');
  ctx.fillStyle = g; ctx.fillRect(-1.2, -1, 2.4, 1);
  // Reflejo: la puerta en arco del salón
  const glint = clamp(1 - zoom * 3);
  if (glint > 0) {
    ctx.fillStyle = `rgba(255,255,255,${0.95 * glint})`;
    const dx = ix - 0.17, dy = iy - 0.2;
    ctx.beginPath(); ctx.moveTo(dx - 0.055, dy + 0.11); ctx.lineTo(dx - 0.055, dy); ctx.arc(dx, dy, 0.055, Math.PI, 0); ctx.lineTo(dx + 0.055, dy + 0.11); ctx.fill();
  }
  ctx.restore();

  // Línea superior
  ctx.strokeStyle = '#1c070d'; ctx.lineWidth = 0.035;
  ctx.beginPath(); ctx.moveTo(...up[0]); ctx.bezierCurveTo(...up[1], ...up[2], ...up[3]); ctx.stroke();
  ctx.strokeStyle = 'rgba(120,30,48,.5)'; ctx.lineWidth = 0.012;
  ctx.beginPath(); ctx.moveTo(...lo[0]); ctx.bezierCurveTo(...lo[1], ...lo[2], ...lo[3]); ctx.stroke();

  const lash = (x, y, a, len, width, curl) => {
    const nx = Math.cos(a), ny = Math.sin(a), tx = x + nx * len, ty = y + ny * len - curl * len;
    const mx = x + nx * len * 0.55, my = y + ny * len * 0.42 + curl * len * 0.12;
    ctx.beginPath(); ctx.moveTo(x - width, y); ctx.quadraticCurveTo(mx - width * 0.6, my, tx, ty); ctx.quadraticCurveTo(mx + width * 0.6, my, x + width, y); ctx.fill();
  };
  ctx.fillStyle = '#16060b';
  const li = Math.floor(level), lf = level - li, fans = mix(FANS[li], FANS[Math.min(3, li + 1)], lf);
  const roots = 40, grow = 1 + level * 0.13, flip = mix(1, -0.35, blink);
  for (let i = 0; i < roots; i++) {
    const t = 0.05 + (i / (roots - 1)) * 0.94, [x, y] = bez(up, t);
    const lean = mix(-2.35, -0.55, t) + (rnd(i) - 0.5) * 0.12;
    const len = (0.2 + 0.24 * Math.sin(Math.pow(t, 1.5) * Math.PI * 0.86)) * grow;
    for (let k = 0; k < Math.ceil(fans); k++) {
      const on = clamp(fans - k), side = k ? (k % 2 ? 1 : -1) * Math.ceil(k / 2) : 0;
      lash(x, y, (lean + side * 0.085) * flip, len * on * (1 - Math.abs(side) * 0.05) * (0.9 + rnd(i * 9 + k) * 0.2), 0.0075, 0.22 * flip);
    }
  }
  for (let i = 0; i < 22; i++) {
    const [x, y] = bez(lo, 0.06 + (i / 21) * 0.8);
    lash(x, y, mix(0.7, 2.3, i / 21), 0.08 + rnd(i + 60) * 0.03, 0.004, -0.1);
  }
  // Ceja (en móvil deja sitio al titular)
  if (narrow) return;
  ctx.strokeStyle = '#3a141b';
  for (let i = 0; i < 230; i++) {
    const t = i / 229, x = mix(-1.02, 1.22, t), arch = -1.02 - 0.3 * Math.sin(Math.pow(t, 1.25) * Math.PI * 0.92);
    const thick = 0.13 * Math.pow(1 - t, 0.45) + 0.015, yy = arch + (rnd(i + 30) - 0.3) * thick, a = mix(-1.25, 0.25, Math.pow(t, 0.7));
    const l = 0.15 - t * 0.04;
    ctx.lineWidth = 0.0075;
    ctx.beginPath(); ctx.moveTo(x, yy + thick * 0.4); ctx.quadraticCurveTo(x + Math.cos(a) * l * 0.5, yy + thick * 0.4 + Math.sin(a) * l * 0.7, x + Math.cos(a) * l + 0.03, yy + thick * 0.4 + Math.sin(a) * l * 0.8); ctx.stroke();
  }
}
