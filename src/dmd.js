// Afficheur matriciel (DMD) 128×32 : texte rendu en basse résolution puis grille de points.
const COLS = 128, ROWS = 32, DOT = 5;
const LEVELS = [0.06, 0.25, 0.6, 1];

export class DMD {
  constructor(canvas) {
    this.out = canvas;
    canvas.width = COLS * DOT; canvas.height = ROWS * DOT;
    this.octx = canvas.getContext('2d');
    this.src = document.createElement('canvas');
    this.src.width = COLS; this.src.height = ROWS;
    this.ctx = this.src.getContext('2d', { willReadFrequently: true });
    this.queue = [];
    this.cur = null;
    this.t = 0;
    this.color = [255, 150, 40];
    this.img = this.octx.createImageData(COLS * DOT, ROWS * DOT);
    this.frame = 0;
  }

  show(title, sub = '', o = {}) {
    // un message « flash » passe devant les messages ordinaires
    const m = { title, sub, dur: o.dur || 1.5, style: o.style || 'normal', color: o.color, t: 0 };
    if (m.style === 'flash') { this.queue = this.queue.filter((q) => q.style === 'flash'); this.queue.push(m); if (this.cur && this.cur.style !== 'flash') this.cur = null; }
    else if (this.queue.length < 3) this.queue.push(m);
  }

  clearQueue() { this.queue = []; this.cur = null; }

  fit(text, maxW, start, min) {
    let s = start;
    for (; s > min; s--) {
      this.ctx.font = `bold ${s}px "Arial Narrow", Arial, sans-serif`;
      if (this.ctx.measureText(text).width <= maxW) break;
    }
    return s;
  }

  update(dt, idle) {
    this.t += dt;
    if (!this.cur && this.queue.length) this.cur = this.queue.shift();
    if (this.cur) { this.cur.t += dt; if (this.cur.t > this.cur.dur) this.cur = null; }
    this.frame++;
    if (this.frame % 2) return;  // 30 i/s suffisent
    const c = this.ctx;
    c.fillStyle = '#000'; c.fillRect(0, 0, COLS, ROWS);
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
    let col = this.color;
    if (this.cur) {
      const m = this.cur;
      if (m.color) col = hex(m.color);
      const blink = m.style === 'flash' && m.t < 0.8 && Math.floor(m.t * 8) % 2 === 1;
      if (!blink) {
        if (m.sub) {
          c.font = `bold ${this.fit(m.title, 124, 17, 8)}px "Arial Narrow", Arial, sans-serif`;
          c.fillText(m.title, 64, 10);
          c.font = `${this.fit(m.sub, 124, 11, 6)}px "Arial Narrow", Arial, sans-serif`;
          c.fillText(m.sub, 64, 25);
        } else {
          c.font = `bold ${this.fit(m.title, 124, 26, 8)}px "Arial Narrow", Arial, sans-serif`;
          c.fillText(m.title, 64, 17);
        }
      }
      if (m.style === 'flash') {
        // éclairs décoratifs sur les bords
        const k = Math.floor(m.t * 12) % 4;
        c.fillRect(0, k * 8, 2, 4); c.fillRect(126, 28 - k * 8, 2, 4);
      }
    } else if (idle) idle(c, this.t);
    this.blit(col);
  }

  // seuls les points dont l'intensité a changé sont redessinés (l'afficheur est presque toujours immobile)
  blit(col) {
    const d = this.ctx.getImageData(0, 0, COLS, ROWS).data;
    const o = this.img.data, W2 = COLS * DOT, prev = this.prev || (this.prev = new Uint8Array(COLS * ROWS).fill(255));
    const ck = col[0] * 65536 + col[1] * 256 + col[2], all = ck !== this.ck;
    this.ck = ck;
    let y0 = ROWS, y1 = -1;
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const v = d[(y * COLS + x) * 4] / 255;
        const q = v > 0.7 ? 3 : v > 0.35 ? 2 : v > 0.12 ? 1 : 0;
        const c = y * COLS + x;
        if (!all && prev[c] === q) continue;
        prev[c] = q; if (y < y0) y0 = y; y1 = y;
        const lvl = LEVELS[q];
        for (let dy = 0; dy < DOT; dy++) {
          for (let dx = 0; dx < DOT; dx++) {
            const ex = dx - 2, ey = dy - 2;
            const k = ex * ex + ey * ey <= 4.6 ? lvl : 0;
            const i = ((y * DOT + dy) * W2 + x * DOT + dx) * 4;
            o[i] = col[0] * k; o[i + 1] = col[1] * k; o[i + 2] = col[2] * k; o[i + 3] = 255;
          }
        }
      }
    }
    if (y1 >= 0) this.octx.putImageData(this.img, 0, 0, 0, y0 * DOT, W2, (y1 - y0 + 1) * DOT);
  }
}

function hex(h) {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
