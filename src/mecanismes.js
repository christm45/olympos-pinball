// Mécanismes optionnels des tables « mondes ». Une table qui n'en déclare aucun garde exactement la même physique.
//  helices  : ailes tournantes { id, x, y, r, n, omega, moyeu }                              → événement « helice »
//  mobiles  : cibles ou bumpers qui se déplacent { id, r, genre, traj: (t) => [x, y] }        → « mobile »
//  zones    : { genre: 'puits', x, y, r, force } attire · { genre: 'courant', x0, x1, y0, y1, ax, ay } pousse
//             { genre: 'remous', x, y, r, force } fait tourner · { genre: 'legere', x0, x1, y0, y1, g, frein } allège
//  prises   : { id, x, y, r } saisit la bille quand elle est ouverte                          → « prise »
//  mini     : { x0, x1, y0, y1, bas } petite table séparée ; sous « bas » la bille en sort     → « miniSortie »
import { R } from './table.js';

export function preparer(w, T) {
  w.helices = (T.helices || []).map((h) => ({ ...h, angle: h.angle || 0, vit: 1, dernier: -9 }));
  w.mobiles = (T.mobiles || []).map((m) => ({ ...m, t: m.t0 || 0, vit: 1, actif: m.actif !== false, vx: 0, vy: 0, dernier: -9 }));
  for (const m of w.mobiles) [m.x, m.y] = m.traj(m.t);
  w.zones = (T.zones || []).map((z) => ({ ...z, on: z.on !== false })); w.prises = (T.prises || []).map((p) => ({ ...p, on: !!p.on })); w.mini = T.mini || null;
  w.meca = !!(w.helices.length || w.mobiles.length || w.zones.length || w.prises.length || w.mini);
}
export function avancer(w, h) {
  for (const a of w.helices) a.angle += a.omega * a.vit * h;
  for (const m of w.mobiles) { m.t += h * m.vit; const [x, y] = m.traj(m.t); m.vx = (x - m.x) / h; m.vy = (y - m.y) / h; if (Math.abs(m.vx) > 90 || Math.abs(m.vy) > 90) m.vx = m.vy = 0; m.x = x; m.y = y; }
}
// forces, appliquées avant le déplacement
export function forces(w, b, h, G) {
  for (const z of w.zones) {
    if (!z.on) continue;
    if (z.x0 !== undefined) {
      if (b.x < z.x0 || b.x > z.x1 || b.y < z.y0 || b.y > z.y1) continue;
      if (z.genre === 'legere') { b.vy += G * (1 - z.g) * h; const k = 1 - (z.frein || 0) * h; b.vx *= k; b.vy *= k; } else { b.vx += z.ax * h; b.vy += z.ay * h; }
      continue;
    }
    const dx = z.x - b.x, dy = z.y - b.y, d = Math.hypot(dx, dy); if (d > z.r || d < 0.01) continue;
    const k = (z.force * Math.sin(Math.PI * Math.min(1, (d / z.r) * 0.85 + 0.15)) * h) / d; if (z.genre === 'puits') { b.vx += dx * k; b.vy += dy * k; } else { b.vx += dy * k; b.vy -= dx * k; }
  }
}
// contacts ; rend vrai si la bille a changé d'état
export function contacts(w, b) {
  for (const a of w.helices) {
    const dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy, m = a.r + R + 0.3; if (d2 > m * m) continue;
    for (let i = 0; i < a.n; i++) {
      const q = a.angle + (i * Math.PI * 2) / a.n, C = Math.cos(q), S = Math.sin(q), t = Math.max(0, Math.min(a.r, dx * C + dy * S)), px = C * t, py = S * t; let nx = dx - px, ny = dy - py; const d = Math.hypot(nx, ny), rr = R + (t < 0.01 ? a.moyeu || 0.8 : 0.28); if (d >= rr || d < 1e-6) continue;
      nx /= d; ny /= d; b.x = a.x + px + nx * rr; b.y = a.y + py + ny * rr; const om = a.omega * a.vit, vn = (b.vx + om * py) * nx + (b.vy - om * px) * ny; if (vn >= 0) continue; const e = vn > -6 ? 0 : 0.55; b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny;
      if (vn < -18 && w.time - a.dernier > 0.12) { a.dernier = w.time; w.emit('helice', { id: a.id, x: b.x, y: b.y, speed: -vn, ball: b }); }
    }
  }
  for (const m of w.mobiles) {
    if (!m.actif) continue; let nx = b.x - m.x, ny = b.y - m.y; const rr = R + m.r, d2 = nx * nx + ny * ny; if (d2 >= rr * rr) continue;
    const d = Math.sqrt(d2) || 1e-6; nx /= d; ny /= d; b.x = m.x + nx * rr; b.y = m.y + ny * rr; const vn = (b.vx - m.vx) * nx + (b.vy - m.vy) * ny; if (vn >= 0) continue;
    const e = vn > -6 ? 0 : m.e ?? 0.5; b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny;
    if (m.genre === 'bumper') { const s = b.vx * nx + b.vy * ny, k = m.coup || 150; if (s < k) { b.vx += (k - s) * nx; b.vy += (k - s) * ny; } }
    if ((m.genre === 'bumper' || vn < -12) && w.time - m.dernier > 0.12) { m.dernier = w.time; w.emit('mobile', { id: m.id, x: m.x, y: m.y, speed: -vn, ball: b }); }
  }
  for (const p of w.prises) {
    if (!p.on || w.time < (b.noPriseUntil || 0) || (b.x - p.x) ** 2 + (b.y - p.y) ** 2 > p.r * p.r || b.speed > 460) continue;
    b.state = 'held'; b.x = p.x; b.y = p.y; b.vx = b.vy = 0; w.emit('prise', { id: p.id, ball: b }); return true;
  }
  const M = w.mini; if (M && b.x > M.x0 - 1 && b.y < M.bas) { b.state = 'held'; b.vx = b.vy = 0; w.emit('miniSortie', { ball: b }); return true; }
  return false;
}
export const dansMini = (w, b) => !!w.mini && b.x > w.mini.x0 - 1;
