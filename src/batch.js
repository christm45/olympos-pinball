// Fusion des objets immobiles (moins d'appels de dessin).
// Sous Windows, Chrome traduit WebGL en Direct3D (ANGLE) : chaque appel de dessin coûte cher, et la scène
// en comptait ~1500 par image. On regroupe, par matériau, les maillages qui ne bougent jamais.
//
// Un maillage n'est fusionné que s'il est « muet » : ni lui ni un ancêtre (jusqu'à sa racine d'animation)
// n'est référencé par le code, et il n'a pas bougé pendant une animation d'essai où l'on déclenche tous les
// effets. Les maillages fusionnés gardent leur matériau (les pulsations de couleur continuent) et sont
// rattachés à leur racine d'animation (s'ils suivent un objet qui bouge, ils le suivent toujours).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const SKIP = new Set(['parent', 'children', 'matrix', 'matrixWorld', 'modelViewMatrix', 'normalMatrix', 'up', 'layers', 'animations']);
const NOOP = THREE.Object3D.prototype.onBeforeRender;

// objets (et géométries) que le code peut toucher : tout ce qui est joignable par propriétés depuis les racines
function codeRefs(roots) {
  const objs = new Set(), geos = new Set(), seen = new WeakSet();
  const stack = roots.map((r) => [r, 0]);
  while (stack.length) {
    const [v, d] = stack.pop();
    if (!v || typeof v !== 'object' || seen.has(v) || d > 9) continue;
    seen.add(v);
    if (ArrayBuffer.isView(v) || v instanceof ArrayBuffer) continue;
    if (typeof Node !== 'undefined' && v instanceof Node) continue;
    if (v.isTexture || v.isMaterial || v.isWebGLRenderer || v.isWebGLRenderTarget || v.isBufferAttribute) continue;
    if (typeof AudioNode !== 'undefined' && (v instanceof AudioNode || v instanceof BaseAudioContext)) continue;
    if (v.isBufferGeometry) { geos.add(v); continue; }
    if (v.isObject3D) objs.add(v);
    const keys = v instanceof Map ? [...v.values()] : v instanceof Set ? [...v] : null;
    if (keys) { for (const x of keys) stack.push([x, d + 1]); continue; }
    for (const k in v) {
      if (v.isObject3D && SKIP.has(k)) continue;
      let x; try { x = v[k]; } catch { continue; }
      if (x && typeof x === 'object') stack.push([x, d + 1]);
    }
  }
  return { objs, geos };
}

function snap(root) {
  const m = new Map();
  root.traverse((o) => m.set(o, [o.visible, ...o.position.toArray(), ...o.quaternion.toArray(), ...o.scale.toArray()].join(',')));
  return m;
}

export function batchStatic(view, { exclude = [], warm, unveil = [] } = {}) {
  const t0 = performance.now();
  const scene = view.scene;
  // 1) animation d'essai : tout ce qui bouge ou clignote est une racine d'animation
  const before = snap(scene);
  if (warm) { try { warm(); } catch (e) { console.warn('batch: essai', e); } }
  const after = snap(scene);
  const moving = new Set();
  for (const [o, s] of before) if (after.get(o) !== s) moving.add(o);
  // 2) références du code
  const { objs, geos } = codeRefs([view, ...exclude]);
  const roots = new Set([...objs, ...moving]);
  const banned = new Set();
  for (const r of exclude) if (r && r.isObject3D) r.traverse((o) => banned.add(o));

  // 3) candidats regroupés par (racine, matériau, attributs, ombres)
  scene.updateMatrixWorld(true);
  const groups = new Map();
  const shown = new Set(unveil);
  const visibleChain = (o) => { for (let p = o; p; p = p.parent) if (!p.visible && !shown.has(p)) return false; return true; };
  scene.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || banned.has(o) || roots.has(o)) return;
    if (Array.isArray(o.material) || geos.has(o.geometry) || o.onBeforeRender !== NOOP || o.morphTargetInfluences) return;
    if (!o.geometry || !o.geometry.attributes.position || o.geometry.morphAttributes.position) return;
    if (!visibleChain(o)) return;
    // racine d'animation la plus proche (ou la scène)
    let R = o.parent;
    while (R && R !== scene && !roots.has(R)) R = R.parent;
    if (!R) return;
    if (banned.has(R)) return;
    const g = o.geometry;
    const sig = Object.keys(g.attributes).sort().join('|') + (g.index ? ':i' : ':n');
    const key = [R.uuid, o.material.uuid, sig, o.castShadow, o.receiveShadow, o.renderOrder, o.frustumCulled].join('#');
    let G = groups.get(key);
    if (!G) groups.set(key, (G = { R, mat: o.material, list: [] }));
    G.list.push(o);
  });

  // 4) fusion
  let removed = 0, added = 0;
  const inv = new THREE.Matrix4(), m = new THREE.Matrix4();
  for (const G of groups.values()) {
    if (G.list.length < 2) continue;
    G.R.updateMatrixWorld(true);
    inv.copy(G.R.matrixWorld).invert();
    const parts = [];
    for (const o of G.list.slice()) {
      m.multiplyMatrices(inv, o.matrixWorld);
      // miroir sans index : on le laisse tel quel
      if (m.determinant() < 0 && !o.geometry.index) { G.list.splice(G.list.indexOf(o), 1); continue; }
      const g = o.geometry.clone();
      for (const k of Object.keys(g.attributes)) if (g.attributes[k].isInterleavedBufferAttribute) g.setAttribute(k, g.attributes[k].clone());
      g.applyMatrix4(m);
      // un miroir (échelle négative) inverserait les faces
      if (m.determinant() < 0 && g.index) { const a = g.index.array; for (let i = 0; i < a.length; i += 3) { const t = a[i + 1]; a[i + 1] = a[i + 2]; a[i + 2] = t; } }
      g.morphAttributes = {};
      g.clearGroups();
      parts.push(g);
    }
    if (parts.length < 2) { for (const p of parts) p.dispose(); continue; }
    let merged;
    try { merged = mergeGeometries(parts, false); } catch { merged = null; }
    for (const p of parts) p.dispose();
    if (!merged) continue;
    const f = G.list[0];
    const mesh = new THREE.Mesh(merged, G.mat);
    mesh.castShadow = f.castShadow; mesh.receiveShadow = f.receiveShadow; mesh.renderOrder = f.renderOrder; mesh.frustumCulled = f.frustumCulled;
    mesh.name = 'fusion';
    mesh.userData.batched = G.list.length;
    G.R.add(mesh);
    for (const o of G.list) o.parent.remove(o);
    removed += G.list.length; added++;
  }
  // 5) objets restés immobiles : leur matrice locale n'est plus recalculée à chaque image ; groupes vidés retirés
  scene.updateMatrixWorld(true);
  const empty = [];
  let frozen = 0;
  scene.traverse((o) => {
    if (o === scene || roots.has(o) || banned.has(o) || o.isLight || o.isCamera || o.isBone) return;
    if (!o.isMesh && !o.isSprite && !o.isPoints && !o.children.length) { empty.push(o); return; }
    o.matrixAutoUpdate = false; frozen++;
  });
  for (const o of empty) if (o.parent) o.parent.remove(o);
  const r = { figes: frozen, vides: empty.length, avant: removed, apres: added, ms: Math.round(performance.now() - t0), racines: roots.size };
  console.log('fusion statique', r);
  return r;
}
