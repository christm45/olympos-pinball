// Tableau d'honneur : les 10 meilleures parties, gardées dans le navigateur (localStorage).
let KEY = 'olympos.scores', HIGH = 'olympos.high';
const MAX = 10;
// chaque table garde son propre tableau d'honneur
export function tableScores(id) { KEY = `olympos.scores.${id}`; HIGH = `olympos.high.${id}`; }
// reprise de l'ancien record unique, une seule fois à l'ouverture de la page : reprise à chaque lecture, le record de la
// toute première partie passait pour un « ancien record » et la partie s'inscrivait deuxième derrière elle-même
let reprise = false;

export function loadScores() {
  let list = [];
  try { list = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { list = []; }
  if (!Array.isArray(list)) list = [];
  list = list.filter((s) => s && Number.isFinite(s.score));
  // reprise de l'ancien record unique
  if (!reprise && !list.length) {
    const high = Number(localStorage.getItem(HIGH) || 0);
    if (high > 0) list.push({ name: 'Ancien record', score: high, date: '', gods: null, asc: false });
    if (list.length) saveScores(list);
  }
  reprise = true;
  return list.sort((a, b) => b.score - a.score).slice(0, MAX);
}

function saveScores(list) {
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* stockage plein ou interdit */ }
}

// rang (0 = premier) qu'obtiendrait ce score, ou -1 s'il n'entre pas dans le tableau
export function rankOf(score) {
  if (!(score > 0)) return -1;
  const list = loadScores();
  const r = list.findIndex((s) => score > s.score);
  return r >= 0 ? r : list.length < MAX ? list.length : -1;
}

// ajoute une partie ; renvoie son rang (ou -1)
export function addScore(entry) {
  const list = loadScores();
  const e = { name: String(entry.name || 'Héros').slice(0, 14), score: Math.round(entry.score), date: entry.date || new Date().toISOString().slice(0, 10), gods: entry.gods ?? null, asc: !!entry.asc, id: Date.now() };
  list.push(e);
  list.sort((a, b) => b.score - a.score);
  const top = list.slice(0, MAX);
  saveScores(top);
  return top.indexOf(e);
}

export function lastName() { return localStorage.getItem('olympos.name') || ''; }
export function rememberName(n) { try { localStorage.setItem('olympos.name', n); } catch { /* idem */ } }
