// Écran titre : cartes de choix de la table et habillage de la page pour les tables à thème.
import { iconCanvas } from '../art.js';
import { THEMES } from './themes.js';
import { ICONES_TH } from './peintures.js';

const $ = (s) => document.querySelector(s);
const FONDS = { olympe: 'linear-gradient(160deg,#2a2150,#120d24)', mesa: 'linear-gradient(160deg,#a8443c,#4a1c3a)', grenier: 'linear-gradient(160deg,#34408a,#251a40)' };

export function choixTables(actuelle) {
  const liste = [{ id: '', titre: 'OLYMPOS', sous: 'Le flipper des dieux', accent: '#ffd23f' }, ...Object.values(THEMES)];
  for (const t of liste) {
    const a = document.createElement('a'), q = new URLSearchParams(location.search), img = document.createElement('img'), b = document.createElement('b'), s = document.createElement('span'), ici = (actuelle ? actuelle.id : '') === t.id;
    if (t.id) q.set('table', t.id); else q.delete('table');
    a.href = location.pathname + (q.size ? '?' + q : ''); a.style.setProperty('--c', t.accent); a.style.setProperty('--f', t.fond || FONDS[t.id || 'olympe']); if (ici) { a.className = 'ici'; a.setAttribute('aria-current', 'true'); a.addEventListener('click', (e) => e.preventDefault()); }
    img.alt = ''; img.src = (t.id ? icone(ICONES_TH[t.id].logo, t.accent) : iconCanvas('zeus', 96, t.accent)).toDataURL(); b.textContent = t.titre; s.textContent = t.sous; a.append(img, b, s); $('#tables').append(a);
  }
  // Entrée ou Espace sur une carte : l'ouvrir, sans lancer une partie
  $('#tables').addEventListener('keydown', (e) => { if (e.code === 'Enter' || e.code === 'Space') { e.stopPropagation(); if (e.code === 'Space') { e.preventDefault(); e.target.click(); } } });
}
function icone(fn, col) { const cv = document.createElement('canvas'); cv.width = cv.height = 96; const c = cv.getContext('2d'); c.translate(48, 48); c.scale(76, 76); c.fillStyle = c.strokeStyle = col; c.lineCap = c.lineJoin = 'round'; fn(c); return cv; }

export function habiller(th) {
  document.title = `${th.titre} — flipper`; document.body.classList.add('theme');
  const r = document.documentElement.style; r.setProperty('--gold', th.metas.or); r.setProperty('--gold2', th.metas.or2); r.setProperty('--ink', th.metas.teinte);
  $('.greek').textContent = th.sur; $('.card h1').textContent = th.titre;
  const x = th.textes; $('.rules').innerHTML = `${th.presentation}<br>Six quêtes : ${th.quetes.map((q) => `<span style="color:${q.color}">${q.what.toLowerCase()}</span>`).join(', ')}. Deux quêtes ouvrent « ${x.multi.toLowerCase()} », les six mènent à « ${x.finale.toLowerCase()} ».`;
  $('#pause .sub').textContent = th.pauseTxt ? th.pauseTxt : th.id === 'mesa' ? 'Les moteurs tournent au ralenti…' : 'Chut… plus personne ne bouge.';
}
