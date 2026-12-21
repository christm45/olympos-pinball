// Worker : calcule une statue (maillage, couleurs, poids) hors du fil principal.
import { sculptStatue } from './anatomy.js';

self.onmessage = (e) => {
  const r = sculptStatue(e.data.spec);
  const t = [r.body.pos.buffer, r.body.nrm.buffer, r.body.col.buffer, r.body.idx.buffer, r.body.sI.buffer, r.body.sW.buffer, r.head.pos.buffer, r.head.nrm.buffer, r.head.col.buffer, r.head.idx.buffer];
  self.postMessage({ id: e.data.id, r }, t);
};
