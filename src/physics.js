// Moteur physique 2D du flipper (plan du plateau) + trajets 3D sur les rampes.
import { R, PFW } from './table.js';
import { preparer, avancer, forces, contacts, dansMini } from './mecanismes.js';

export const GRAVITY = 200;          // composante de la gravité le long du plateau incliné
const RAMP_G = 640;                  // gravité « verticale » ressentie sur les rampes
const RAMP_FRICTION = 30;
const RAMP_MIN_V = 25;                // vitesse de roulement minimale une fois le sommet passé ou en redescente
const MAX_SPEED = 610;
const SUBSTEP = 1 / 1000;
const FLIP_UP_SPEED = 40;            // rad/s (course complète ≈ 27 ms)
const FLIP_DOWN_SPEED = 26;
const FLIP_REST = -0.52;             // angles dans le repère du flipper gauche
const FLIP_UP = 0.55;
const FLIP_E = 0.42;
const BUMPER_KICK = 185;
const SLING_KICK = 152;

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export class Flipper {
  constructor(d) {
    Object.assign(this, d);
    this.a = FLIP_REST;   // angle local
    this.w = 0;           // vitesse angulaire locale
    this.pressed = false;
    this.latch = false;   // une frappe brève va toujours jusqu'en butée
    this.enabled = true;
  }
  press(down) {
    this.pressed = down;
    if (down) this.latch = true;
  }
  update(h) {
    if (!this.enabled) this.latch = false;
    const want = (this.pressed || this.latch) && this.enabled;
    if (want) {
      if (this.a < FLIP_UP) { this.w = FLIP_UP_SPEED; this.a += this.w * h; }
      if (this.a >= FLIP_UP) { this.a = FLIP_UP; this.w = 0; this.latch = false; }
    } else {
      if (this.a > FLIP_REST) { this.w = -FLIP_DOWN_SPEED; this.a += this.w * h; }
      if (this.a <= FLIP_REST) { this.a = FLIP_REST; this.w = 0; }
    }
  }
  get angle() { return (this.side > 0 ? this.a : Math.PI - this.a) + (this.rot || 0); }
  get omega() { return this.side > 0 ? this.w : -this.w; }
  get raise() { return (this.a - FLIP_REST) / (FLIP_UP - FLIP_REST); }
}

let ballIds = 0;
export class Ball {
  constructor(x, y) {
    this.id = ++ballIds;
    this.x = x; this.y = y; this.h = 0;
    this.vx = 0; this.vy = 0;
    this.state = 'play';   // play | ramp | held | gone
    this.ramp = null;
    this.inside = new Set();
    this.noScoopUntil = 0;
    // orientation visuelle (roulement)
    this.rollX = 0; this.rollY = 0;
  }
  get speed() { return Math.hypot(this.vx, this.vy); }
}

// Échantillonne une courbe 3D (Catmull-Rom centripète) en abscisse curviligne
function sampleRamp(pts) {
  const P = pts.map(([x, y, h]) => ({ x, y, h }));
  const out = [];
  const N = 16;
  const get = (i) => P[clamp(i, 0, P.length - 1)];
  for (let i = 0; i < P.length - 1; i++) {
    const p0 = get(i - 1), p1 = get(i), p2 = get(i + 1), p3 = get(i + 2);
    for (let k = 0; k < N; k++) {
      const t = k / N, t2 = t * t, t3 = t2 * t;
      const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push({ x: f(p0.x, p1.x, p2.x, p3.x), y: f(p0.y, p1.y, p2.y, p3.y), h: f(p0.h, p1.h, p2.h, p3.h) });
    }
  }
  out.push({ ...P[P.length - 1] });
  let s = 0;
  out[0].s = 0;
  for (let i = 1; i < out.length; i++) {
    const a = out[i - 1], b = out[i];
    s += Math.hypot(b.x - a.x, b.y - a.y, b.h - a.h);
    b.s = s;
  }
  return { samples: out, len: s };
}

function rampAt(rd, s) {
  const S = rd.samples;
  s = clamp(s, 0, rd.len);
  let lo = 0, hi = S.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m].s <= s) lo = m; else hi = m; }
  const a = S[lo], b = S[hi];
  const t = b.s > a.s ? (s - a.s) / (b.s - a.s) : 0;
  const ds = b.s - a.s || 1;
  return {
    x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, h: a.h + (b.h - a.h) * t,
    tx: (b.x - a.x) / ds, ty: (b.y - a.y) / ds, th: (b.h - a.h) / ds,
  };
}

export class World {
  constructor(table) {
    this.table = table;
    this.time = 0;
    this.balls = [];
    this.events = [];
    this.flippers = table.flippers.map((f) => new Flipper(f));
    this.segs = [];
    this.circles = [];
    this.slingCooldown = {};
    this.rampDefs = table.ramps.map((r) => ({ ...r, ...sampleRamp(r.pts) }));
    const tn = table.tunnel;
    if (tn) {
      this.tunnelDef = { ...tn, ...sampleRamp(tn.pts) };
      const S = this.tunnelDef.samples;
      this.tunnelDef.hidden = [S[tn.hiddenFrom * 16].s, S[tn.hiddenTo * 16].s];
    }
    // rails hors table (Char d'Hélios, Ailes d'Hermès) : sun = point remarquable (anneau du soleil, sommet du looping)
    const near = (S, x, y, h) => { let best = 0, bd = 1e9; for (const q of S) { const d = Math.hypot(q.x - x, q.y - y, h == null ? 0 : q.h - h); if (d < bd) { bd = d; best = q.s; } } return best; };
    const mk = (t) => { const d = { ...t, ...sampleRamp(t.pts) }; d.sunS = near(d.samples, ...t.sun); if (t.loopIdx) d.loopS = t.loopIdx.map((i) => d.samples[Math.min(d.samples.length - 1, i * 16)].s); return d; };
    if (table.sky) this.skyDef = mk(table.sky);
    if (table.hermesLoop) {
      const d = (this.loopDef = mk(table.hermesLoop));
      // la bille quitte la rampe dans sa descente et la rejoint plus bas
      const rd = this.rampDefs.find((r) => r.id === d.from);
      const desc = rd.samples.filter((q) => q.s > rd.len * 0.5);
      d.rampDef = rd;
      d.divertS = near(desc, ...d.fromXY);
      d.joinS = near(desc, ...d.joinXY);
    }
    // rails hors plateau des mondes : quittent une rampe en fromXY, reviennent sur le plateau
    this.rails = (table.rails || []).map((r) => { const d = mk(r), rd = this.rampDefs.find((q) => q.id === r.from); d.divertS = near(rd.samples, ...r.fromXY); return d; });
    this.divert = {};               // rampe → rail (posé par le jeu quand le looping est allumé)
    this.magnets = (table.magnets || []).map((m) => ({ ...m, on: false, held: null }));
    this.mag = Object.fromEntries(this.magnets.map((m) => [m.id, m]));
    this.portals = (table.portals || []).map((p) => ({ ...p, open: false }));
    this.kickbacks = (table.kickbacks || []).map((k) => ({ ...k, lit: false }));
    this.disc = table.disc ? { ...table.disc, angle: 0, inside: new Set() } : null;

    for (const w of table.walls) {
      for (let i = 0; i < w.pts.length - 1; i++) {
        const rad = w.kind === 'outer' || w.kind === 'hidden' || w.kind === 'gate' ? 0 : 0.15;
        this.addSeg(w.pts[i], w.pts[i + 1], { kind: w.kind === 'gate' ? 'gate' : 'wall', id: w.id, e: w.e, oneWay: !!w.oneWay, rad });
      }
    }
    for (const s of table.slings) {
      const seg = this.addSeg(s.a, s.c, { kind: 'sling', id: s.id, e: 0.5, rad: 0.25 });
      // normale orientée vers le plateau
      const nx = s.side > 0 ? Math.abs(seg.nx) : -Math.abs(seg.nx);
      const ny = Math.abs(seg.ny);
      seg.knx = nx; seg.kny = ny;
    }
    this.dropSegs = {};
    for (const d of table.drops) this.dropSegs[d.id] = this.addSeg(d.a, d.b, { kind: 'drop', id: d.id, e: 0.3 });
    this.stand = {};
    for (const s of table.standups) this.stand[s.id] = this.addSeg(s.a, s.b, { kind: 'standup', id: s.id, e: 0.35 });
    this.templePortal = table.templePortal ? { ...table.templePortal, open: false } : null;
    for (const p of table.posts) this.circles.push({ ...p, kind: 'post', enabled: true });
    // pilier de Zeus escamotable entre les flippers
    this.pillar = { id: 'pillar', x: 23.5, y: 5.4, r: 0.95, e: 0.55, kind: 'post', enabled: false, h: 0 };
    this.circles.push(this.pillar);
    for (const b of table.bumpers) this.circles.push({ ...b, kind: 'bumper', e: 0.6, enabled: true });
    preparer(this, table);
  }

  addSeg(a, b, o) {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const len = Math.hypot(dx, dy);
    const seg = {
      ax: a[0], ay: a[1], bx: b[0], by: b[1], dx, dy, len2: len * len,
      nx: -dy / len, ny: dx / len, enabled: true, e: 0.3, rad: 0, ...o,
    };
    // boîte englobante élargie : une bille plus loin ne peut pas toucher ce mur (rejet rapide, résultat identique)
    const m = R + seg.rad + 1e-6;
    seg.x0 = Math.min(a[0], b[0]) - m; seg.x1 = Math.max(a[0], b[0]) + m; seg.y0 = Math.min(a[1], b[1]) - m; seg.y1 = Math.max(a[1], b[1]) + m;
    this.segs.push(seg);
    return seg;
  }

  // tout est rendu à zéro entre deux billes ou deux parties (un aimant qui tenait une bille restait bloqué)
  liberer() {
    for (const m of this.magnets) { m.on = false; m.held = null; }
    if (this.disc) this.disc.inside.clear();
    this.slingCooldown = {};
  }

  emit(type, data = {}) { this.events.push({ type, ...data }); }
  takeEvents() { const e = this.events; this.events = []; return e; }

  addBall(x, y, vx = 0, vy = 0) {
    const b = new Ball(x, y);
    b.vx = vx; b.vy = vy;
    this.balls.push(b);
    return b;
  }

  ballsInShooter() {
    return this.balls.filter((b) => b.state === 'play' && b.x > PFW && b.y < 8);
  }

  plunge(power) {
    let n = 0;
    for (const b of this.ballsInShooter()) {
      if (b.y < 4.5) { b.vy = 70 + power * 300; n++; }
    }
    return n;
  }

  setDrop(id, up) { const s = this.dropSegs[id]; if (s) s.enabled = up; }

  // La bille doit-elle être éloignée avant de relever une cible ?
  dropBlocked(id) {
    const s = this.dropSegs[id];
    return this.balls.some((b) => b.state === 'play' && distSeg(b, s) < R + 0.4);
  }

  nudge(dx, dy) {
    for (const b of this.balls) if (b.state === 'play') { b.vx += dx; b.vy += dy; }
  }

  // replace une bille en jeu (téléportation, sortie d'un portail…)
  place(b, x, y, vx = 0, vy = 0) {
    if (b.magnet) b.magnet.held = null;
    b.x = x; b.y = y; b.h = 0; b.vx = vx; b.vy = vy;
    b.state = 'play'; b.magnet = null; b.hopA = null; b.rescueTo = null;
    b.inside.clear();
    b.noMagUntil = this.time + 1.2;
    b.noScoopUntil = this.time + 0.8;
  }

  eject(b, vx, vy) {
    b.state = 'play';
    b.vx = vx; b.vy = vy;
    b.noScoopUntil = this.time + 0.8;
  }

  // relâche une bille tenue par un aimant avec une vitesse donnée
  fling(b, vx, vy) {
    if (b.magnet) b.magnet.held = null;
    b.magnet = null;
    b.state = 'play'; b.vx = vx; b.vy = vy;
    b.noMagUntil = this.time + 1.2;
  }

  // saut magnétique en arc (h max = height) vers (x, y)
  // out : vitesse de sortie [vx, vy] à l'atterrissage (par défaut la bille retombe vers le bas)
  hop(b, x, y, height = 3.5, dur = 0.7, out = null) {
    if (b.magnet) b.magnet.held = null;
    b.magnet = null;
    b.state = 'hop';
    b.rescueTo = null;
    b.hopA = { x0: b.x, y0: b.y, x1: x, y1: y, H: height, t: 0, dur, h0: b.h || 0, out };
  }

  // trajet souterrain : la bille suit la galerie (cachée), puis ressort au portail de sortie
  underStep(b, h) {
    const u = b.under;
    u.t += h;
    const P = u.p.path, k = Math.min(1, u.t / u.dur) * (P.length - 1), i = Math.min(P.length - 2, Math.floor(k)), f = k - i;
    b.x = P[i][0] + (P[i + 1][0] - P[i][0]) * f; b.y = P[i][1] + (P[i + 1][1] - P[i][1]) * f; b.h = -1.5;
    if (u.t >= u.dur) {
      const e = u.p.exit;
      this.place(b, e.x, e.y, e.vx, e.vy);
      b.noPortalUntil = this.time + 1.5;
      b.under = null;
      this.emit('portalOut', { id: u.p.id, ball: b, x: e.x, y: e.y });
    }
  }

  hopStep(b, h) {
    const o = b.hopA;
    o.t += h;
    const k = Math.min(1, o.t / o.dur), e = k * k * (3 - 2 * k);
    const px = b.x, py = b.y;
    b.x = o.x0 + (o.x1 - o.x0) * e; b.y = o.y0 + (o.y1 - o.y0) * e;
    b.h = Math.sin(Math.PI * k) * o.H + o.h0 * (1 - e);
    b.rollX += b.x - px; b.rollY += b.y - py;
    if (k >= 1) {
      b.state = 'play'; b.h = 0; b.vx = o.out ? o.out[0] : 0; b.vy = o.out ? o.out[1] : -40; b.hopA = null;
      b.noMagUntil = this.time + 1.2;
      b.inside.clear();
      this.emit('hopDone', { ball: b });
    }
  }

  sendTunnel(b) {
    b.state = 'tunnel';
    b.tun = { s: 0, v: 55 };
    this.emit('tunnelEnter', { ball: b });
  }

  // Char d'Hélios : la bille suit le rail doré hors de la table
  sendSky(b, def = this.skyDef, v0 = 86) {
    if (b.magnet) b.magnet.held = null;
    b.magnet = null;
    b.state = 'sky';
    b.ramp = null;
    b.sky = { s: 0, v: v0, sun: false, def };
    this.emit('skyEnter', { ball: b, id: def.id });
  }

  skyStep(b, h) {
    const r = b.sky, sd = r.def;
    const p0 = rampAt(sd, r.s);
    // la lumière d'Hélios porte la bille dans les montées ; la pente l'accélère dans les descentes
    r.v = sd.v ? clamp(r.v + (-RAMP_G * 0.1 * p0.th - 2) * h, sd.v[0], sd.v[1]) : clamp(r.v + (-RAMP_G * 0.2 * p0.th - 6) * h, 80, 135);
    r.s += r.v * h;
    if (!r.sun && r.s >= sd.sunS) { r.sun = true; this.emit('skySun', { ball: b, id: sd.id }); }
    if (r.s >= sd.len && sd.rampDef) {
      // retour sur la rampe : elle finit son parcours (et compte le tir)
      b.state = 'ramp'; b.sky = null;
      b.ramp = { def: sd.rampDef, s: sd.joinS, v: Math.min(r.v * 0.8, 120), dir: 1, top: true };
      this.emit('skyDone', { ball: b, id: sd.id });
      return;
    }
    if (r.s >= sd.len) {
      const p = rampAt(sd, sd.len);
      const n = Math.hypot(p.tx, p.ty) || 1;
      b.state = 'play'; b.sky = null; b.h = 0;
      b.x = p.x; b.y = p.y; b.vx = (p.tx / n) * 75; b.vy = (p.ty / n) * 75;
      b.inside.clear();
      b.noMagUntil = this.time + 0.6;
      this.emit('skyDone', { ball: b, id: sd.id });
      return;
    }
    const p = rampAt(sd, r.s);
    b.rollX += p.x - b.x; b.rollY += p.y - b.y;
    b.x = p.x; b.y = p.y; b.h = p.h - R;
  }

  tunnelStep(b, h) {
    const td = this.tunnelDef, r = b.tun;
    const p0 = rampAt(td, r.s);
    if (p0.th > 0.6) r.v = Math.min(r.v + 260 * h, 95);           // monte-charge vertical
    else r.v = clamp(r.v + (-RAMP_G * 0.35 * p0.th - 8) * h, 78, 150);
    r.s += r.v * h;
    if (r.s >= td.len) {
      const p = rampAt(td, td.len);
      const n = Math.hypot(p.tx, p.ty) || 1;
      b.state = 'play'; b.tun = null; b.h = 0;
      b.x = p.x; b.y = p.y; b.vx = (p.tx / n) * 70; b.vy = (p.ty / n) * 70;
      b.inside.clear();
      b.noScoopUntil = this.time + 0.5;
      this.emit('tunnelDone', { ball: b });
      return;
    }
    const p = rampAt(td, r.s);
    b.rollX += p.x - b.x; b.rollY += p.y - b.y;
    b.x = p.x; b.y = p.y; b.h = p.h - R;
  }

  step(dt) {
    if (!(dt > 0)) return;      // plateau figé (film) : un pas nul donnait 0/0 aux obstacles mobiles, et NaN à la bille qui les touche
    const n = Math.max(1, Math.ceil(dt / SUBSTEP));
    const h = dt / n;
    for (let i = 0; i < n; i++) this.substep(h);
    this.balls = this.balls.filter((b) => b.state !== 'gone');
  }

  substep(h) {
    this.time += h;
    for (const f of this.flippers) f.update(h);
    if (this.disc) this.disc.angle += this.disc.omega * h;
    if (this.meca) avancer(this, h);
    for (const b of this.balls) {
      if (b.state === 'ramp') { this.rampStep(b, h); continue; }
      if (b.state === 'tunnel') { this.tunnelStep(b, h); continue; }
      if (b.state === 'sky') { this.skyStep(b, h); continue; }
      if (b.state === 'hop') { this.hopStep(b, h); continue; }
      if (b.state === 'under') { this.underStep(b, h); continue; }
      if (b.state === 'vault') continue;
      if (b.state === 'rescue') {
        const r = b.rescueTo;
        if (r) { const k = Math.min(1, h * 5); b.rollX += (r.x - b.x) * k; b.rollY += (r.y - b.y) * k; b.x += (r.x - b.x) * k; b.y += (r.y - b.y) * k; b.h += (r.h - b.h) * k; }
        continue;
      }
      if (b.state !== 'play') continue;
      // dernière chance : la bille va être perdue, un dieu peut intervenir
      if (b.y < 1.6 && b.vy < 0 && b.x < 46.5 && this.rescueHook && !b.rescueTried) {
        b.rescueTried = true;
        if (this.rescueHook(b)) { b.state = 'rescue'; b.vx = 0; b.vy = 0; continue; }
      }
      if (b.y > 6) b.rescueTried = false;
      b.vy -= GRAVITY * h;
      if (this.meca) forces(this, b, h, GRAVITY);
      const damp = 1 - 0.05 * h;
      b.vx *= damp; b.vy *= damp;
      const sp = Math.hypot(b.vx, b.vy);
      if (sp > MAX_SPEED) { b.vx *= MAX_SPEED / sp; b.vy *= MAX_SPEED / sp; }
      // disque tournant : la bille est entraînée vers la vitesse de surface
      const D = this.disc;
      if (D) {
        const dx = b.x - D.x, dy = b.y - D.y;
        const inD = dx * dx + dy * dy < D.r * D.r;
        if (inD) {
          b.vx += (-dy * D.omega - b.vx) * D.grip * h;
          b.vy += (dx * D.omega - b.vy) * D.grip * h;
          if (!D.inside.has(b.id)) { D.inside.add(b.id); this.emit('disc', { ball: b }); }
          // manège ouvert : la bille monte à bord (le jeu la repose après ses tours)
          if (D.ouvert && b.state === 'play') { D.ouvert = false; D.inside.delete(b.id); b.state = 'held'; b.vx = b.vy = 0; b.x = D.x; b.y = D.y; this.emit('manege', { ball: b }); continue; }
        } else D.inside.delete(b.id);
      }
      // aimants
      for (const m of this.magnets) {
        if (!m.on || m.held || this.time < (b.noMagUntil || 0)) continue;
        const dx = m.x - b.x, dy = m.y - b.y, d = Math.hypot(dx, dy);
        if (d > m.r) continue;
        if (d < m.grab) {
          m.held = b; b.state = 'magnet'; b.magnet = m;
          b.x = m.x; b.y = m.y; b.vx = 0; b.vy = 0;
          this.emit('magnetGrab', { id: m.id, ball: b });
          break;
        }
        const a = m.pull * (1 - d / m.r) + m.pull * 0.25;
        b.vx += (dx / d) * a * h; b.vy += (dy / d) * a * h;
        const damp = 1 - 3.5 * h * (1 - d / m.r);
        b.vx *= damp; b.vy *= damp;
      }
      if (b.state !== 'play') continue;
      b.x += b.vx * h; b.y += b.vy * h;
      b.rollX += b.vx * h; b.rollY += b.vy * h;
      for (const s of this.segs) if (s.enabled) this.collideSeg(b, s);
      for (const c of this.circles) if (c.enabled) this.collideCircle(b, c);
      for (const f of this.flippers) this.collideFlipper(b, f);
      if (this.meca && contacts(this, b)) continue;
      this.checkSensors(b);
      // gouffres ouverts
      for (const p of this.portals) {
        if (!p.open || b.state !== 'play' || this.time < (b.noPortalUntil || 0)) continue;
        const dx = b.x - p.x, dy = b.y - p.y;
        if (dx * dx + dy * dy < p.r * p.r && b.vx * b.vx + b.vy * b.vy < 300 * 300) {
          b.state = 'under'; b.under = { p, t: 0, dur: 1.25 }; b.vx = b.vy = 0;
          this.emit('portalIn', { id: p.id, ball: b });
        }
      }
      // portail du temple : la bille est aspirée au cœur du temple
      { const tp = this.templePortal;
        if (tp && tp.open && b.state === 'play') {
          const dx = b.x - tp.x, dy = b.y - tp.y, d2 = dx * dx + dy * dy;
          // aspiration : une bille qui monte vers le temple est attirée par le vortex
          if (d2 < 81 && d2 > 1e-4 && b.y > 50) {
            const d = Math.sqrt(d2), k = 260 * (1 - d / 9) * h;
            b.vx -= (dx / d) * k; b.vy -= (dy / d) * k;
          }
          if (d2 < tp.r * tp.r * 1.6 && b.y > 58.4) {
            b.state = 'vault'; b.vx = b.vy = 0; b.x = tp.x; b.y = tp.y; b.h = 0;
            tp.open = false;
            this.emit('templePortal', { ball: b });
          }
        }
      }
      // kickbacks allumés
      for (const k of this.kickbacks) {
        if (k.lit && b.state === 'play' && b.vy < 0 && Math.abs(b.x - k.x) < 2.6 && b.y < k.y + 1 && b.y > k.y - 4) {
          k.lit = false;
          if (k.hop) this.hop(b, k.hop[0], k.hop[1], 8, 0.65);
          else { b.x = k.x + 0.35 * k.dir; b.vx = 38 * k.dir; b.vy = 390; b.y = Math.max(b.y, k.y - 2); }
          this.emit('kickback', { id: k.id, x: k.x, y: k.y });
        }
      }
      // bille immobile hors des flippers et du lanceur (équilibre instable) : petite secousse
      if (b.state === 'play') {
        if (b.vx * b.vx + b.vy * b.vy < 1 && b.y > 18 && (b.x < PFW || dansMini(this, b))) b.still = (b.still || 0) + h; else b.still = 0;
        if (b.still > 0.8) { b.vx += (Math.random() < 0.5 ? -1 : 1) * (12 + Math.random() * 10); b.vy += 8; b.still = 0; }
      }
      if (b.y < -3.5) { b.state = 'gone'; this.emit('drain', { ball: b }); }
    }
    this.ballBall();
  }

  collideSeg(b, s) {
    if (b.x < s.x0 || b.x > s.x1 || b.y < s.y0 || b.y > s.y1) return;
    let t = ((b.x - s.ax) * s.dx + (b.y - s.ay) * s.dy) / s.len2;
    if (s.oneWay) {
      // portillon : ne bloque que la bille située du côté de la normale qui revient vers lui
      const d = (b.x - s.ax) * s.nx + (b.y - s.ay) * s.ny;
      if (d <= 0 || d >= R || t < 0 || t > 1) return;
      if (b.vx * s.nx + b.vy * s.ny >= 0) return;
    }
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const cx = s.ax + s.dx * t, cy = s.ay + s.dy * t;
    let nx = b.x - cx, ny = b.y - cy;
    const d2 = nx * nx + ny * ny;
    const RR = R + s.rad;
    if (d2 >= RR * RR) return;
    let d = Math.sqrt(d2);
    if (d < 1e-6) { nx = s.nx; ny = s.ny; d = 1; } else { nx /= d; ny /= d; }
    b.x = cx + nx * RR; b.y = cy + ny * RR;
    const vn = b.vx * nx + b.vy * ny;
    if (vn >= 0) return;
    const e = vn > -6 ? 0 : s.e;
    b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny;
    // frottement tangentiel léger
    const tf = 0.004;
    b.vx -= tf * b.vx; b.vy -= tf * b.vy;
    const speed = -vn;
    if (s.kind === 'sling') {
      const facing = nx * s.knx + ny * s.kny > 0.5;
      if (facing && speed > 10 && (this.slingCooldown[s.id] || 0) < this.time) {
        this.slingCooldown[s.id] = this.time + 0.12;
        // force un peu variable (tables à thème) : sinon la bille peut tourner sans fin entre deux élastiques et une cible
        const k = SLING_KICK * (this.table.failJitter ? 0.86 + Math.random() * 0.28 : 1);
        b.vx += s.knx * k; b.vy += s.kny * k;
        this.emit('sling', { id: s.id, x: cx, y: cy });
      } else if (speed > 25) this.emit('wall', { speed, x: cx, y: cy });
    } else if (s.kind === 'drop') {
      if (speed > 18) { s.enabled = false; this.emit('drop', { id: s.id, x: cx, y: cy }); }
    } else if (s.kind === 'standup') {
      if (speed > 15) this.emit('standup', { id: s.id, x: cx, y: cy });
    } else if (speed > 30) {
      this.emit('wall', { speed, x: cx, y: cy, id: s.id });
    }
  }

  collideCircle(b, c) {
    let nx = b.x - c.x, ny = b.y - c.y;
    const rr = R + c.r;
    const d2 = nx * nx + ny * ny;
    if (d2 >= rr * rr) return;
    const d = Math.sqrt(d2) || 1e-6;
    nx /= d; ny /= d;
    b.x = c.x + nx * rr; b.y = c.y + ny * rr;
    const vn = b.vx * nx + b.vy * ny;
    if (c.kind === 'bumper') {
      if (vn < 0) { b.vx -= (1 + c.e) * vn * nx; b.vy -= (1 + c.e) * vn * ny; }
      const out = b.vx * nx + b.vy * ny;
      if (out < BUMPER_KICK) { b.vx += (BUMPER_KICK - out) * nx; b.vy += (BUMPER_KICK - out) * ny; }
      this.emit('bumper', { id: c.id, x: c.x, y: c.y });
      return;
    }
    if (c.id === 'pillar') {
      if (Math.abs(b.x - c.x) < 0.35 && Math.abs(b.vx) < 8) b.vx += Math.random() < 0.5 ? -35 : 35;
      if (vn < -20 && this.time - (c.lastHit || 0) > 0.3) { c.lastHit = this.time; this.emit('pillar', { x: c.x, y: c.y, speed: -vn }); }
    }
    if (vn >= 0) return;
    const e = vn > -6 ? 0 : c.e;
    b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny;
    if (-vn > 30) this.emit('wall', { speed: -vn, x: c.x, y: c.y, id: c.id, rubber: true });
  }

  collideFlipper(b, f) {
    const ang = f.angle;
    const dx = Math.cos(ang) * f.len, dy = Math.sin(ang) * f.len;
    let t = ((b.x - f.x) * dx + (b.y - f.y) * dy) / (f.len * f.len);
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const cx = f.x + dx * t, cy = f.y + dy * t;
    const rr = f.r0 + (f.r1 - f.r0) * t;
    let nx = b.x - cx, ny = b.y - cy;
    const d = Math.hypot(nx, ny);
    if (d >= R + rr || d < 1e-6) return;
    nx /= d; ny /= d;
    b.x = cx + nx * (R + rr); b.y = cy + ny * (R + rr);
    const px = cx + nx * rr - f.x, py = cy + ny * rr - f.y;
    const w = f.omega;
    const vcx = -w * py, vcy = w * px;
    const rvx = b.vx - vcx, rvy = b.vy - vcy;
    const vn = rvx * nx + rvy * ny;
    if (vn >= 0) return;
    const e = vn > -8 ? 0 : FLIP_E;
    b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny;
    if (-vn > 40) this.emit('flipperHit', { id: f.id, speed: -vn });
  }

  ballBall() {
    const B = this.balls;
    for (let i = 0; i < B.length; i++) {
      const a = B[i];
      if (a.state !== 'play') continue;
      for (let j = i + 1; j < B.length; j++) {
        const b = B[j];
        if (b.state !== 'play') continue;
        let nx = b.x - a.x, ny = b.y - a.y;
        const d2 = nx * nx + ny * ny;
        if (d2 >= 4 * R * R) continue;
        const d = Math.sqrt(d2) || 1e-6;
        nx /= d; ny /= d;
        const pen = 2 * R - d;
        a.x -= nx * pen / 2; a.y -= ny * pen / 2;
        b.x += nx * pen / 2; b.y += ny * pen / 2;
        const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (vn >= 0) continue;
        const j2 = -(1 + 0.9) * vn / 2;
        a.vx -= j2 * nx; a.vy -= j2 * ny;
        b.vx += j2 * nx; b.vy += j2 * ny;
        if (-vn > 30) this.emit('ballClick', { speed: -vn, x: a.x, y: a.y });
      }
    }
  }

  checkSensors(b) {
    const T = this.table;
    for (const s of T.sensors) {
      let inside;
      if (s.type === 'circle') inside = (b.x - s.x) ** 2 + (b.y - s.y) ** 2 < s.r * s.r;
      else inside = b.x > s.x0 && b.x < s.x1 && b.y > s.y0 && b.y < s.y1;
      const was = b.inside.has(s.id);
      if (inside && !was) {
        b.inside.add(s.id);
        if (!s.dir || Math.sign(b.vy) === s.dir) {
          if (s.id === 'spinner') this.emit('spinner', { n: Math.max(1, Math.round(Math.abs(b.vy) / 22)), dir: Math.sign(b.vy) });
          else this.emit('sensor', { id: s.id, ball: b });
        }
      } else if (!inside && was) b.inside.delete(s.id);
    }
    // bouches des rampes
    for (const rd of this.rampDefs) {
      const m = rd.mouth;
      if (b.vy > 0 && b.x > m.x0 && b.x < m.x1 && b.y > m.y0 && b.y < m.y1) {
        b.state = 'ramp';
        b.ramp = { def: rd, s: 0, v: Math.min(Math.hypot(b.vx, b.vy) * 0.72, 205), dir: 1, top: false };
        this.emit('rampEnter', { id: rd.id, ball: b });
        return;
      }
    }
    // portail d'Hadès
    const sc = T.scoop;
    if (sc && this.time > b.noScoopUntil && (b.x - sc.x) ** 2 + (b.y - sc.y) ** 2 < sc.r * sc.r && b.speed < 420) {
      b.state = 'held';
      b.x = sc.x; b.y = sc.y; b.vx = 0; b.vy = 0;
      this.emit('scoop', { ball: b });
    }
  }

  rampStep(b, h) {
    const r = b.ramp, rd = r.def;
    r.s += r.dir * r.v * h;
    const dv = this.divert[rd.id];
    if (dv && r.dir > 0 && r.s >= dv.divertS && r.s - r.v * h < dv.divertS + 2) { this.divert[rd.id] = null; this.sendSky(b, dv, Math.max(90, r.v)); return; }
    if (r.s >= rd.len) {
      const p = rampAt(rd, rd.len);
      const n = Math.hypot(p.tx, p.ty) || 1;
      const v = Math.max(r.v, 60) * (this.table.failJitter ? 0.94 + Math.random() * 0.12 : 1);
      b.state = 'play'; b.ramp = null; b.h = 0;
      b.x = p.x; b.y = p.y; b.vx = (p.tx / n) * v * 0.6; b.vy = (p.ty / n) * v * 0.6;
      b.inside.clear();
      this.emit('rampDone', { id: rd.id, ball: b });
      return;
    }
    if (r.s <= 0) {
      const p = rampAt(rd, 0);
      b.state = 'play'; b.ramp = null; b.h = 0;
      b.x = p.x; b.y = p.y - 0.4; b.vx = (Math.random() - 0.5) * (this.table.failJitter || 0); b.vy = -Math.max(r.v, 20) * 0.8;
      this.emit('rampFail', { id: rd.id, ball: b });
      return;
    }
    const p = rampAt(rd, r.s);
    // accélération selon la pente dans le sens du mouvement
    r.v += (-RAMP_G * p.th * r.dir - RAMP_FRICTION) * h;
    if (r.v > 175) r.v = 175;
    // une bille ne reste jamais sur une rampe : sommet passé, elle roule jusqu'à la sortie ; en redescente,
    // jusqu'à l'entrée. Le frottement fixe compensait parfois juste la pente (ou le plat du sommet) et la
    // bille restait en équilibre pour toujours (vu en partie sur téléphone). En montée, rien ne change.
    if (r.top && r.dir > 0) { if (r.v < RAMP_MIN_V) r.v = RAMP_MIN_V; }
    else if (r.v < 0) { r.dir = -r.dir; r.v = -r.v; }
    if (r.dir < 0 && r.v < RAMP_MIN_V) r.v = RAMP_MIN_V;
    if (!r.top && p.h > 5.5) { r.top = true; }
    b.rollX += (b.x - p.x) * -1; b.rollY += (b.y - p.y) * -1;
    b.x = p.x; b.y = p.y; b.h = p.h;
  }
}

function distSeg(b, s) {
  let t = ((b.x - s.ax) * s.dx + (b.y - s.ay) * s.dy) / s.len2;
  t = clamp(t, 0, 1);
  return Math.hypot(b.x - s.ax - s.dx * t, b.y - s.ay - s.dy * t);
}

export { rampAt };
