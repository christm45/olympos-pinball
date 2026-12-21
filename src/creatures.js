// Bestiaire de l'Olympe, autour de la table :
// Pégase qui fait le tour du ciel au galop, l'aigle de Zeus qui plane au-dessus de l'Olympe,
// la chouette d'Athéna perchée sur son temple, les hippocampes de Poséidon qui bondissent hors des nuages,
// Cerbère qui garde le sanctuaire d'Hadès. Chacun réagit quand son dieu se manifeste sur la table.
import * as THREE from 'three';
import { flameTex } from './architecture.js';

const C = (c) => new THREE.Color(c);
const smooth = (k) => k * k * (3 - 2 * k);

// matière « au clair de lune » : les créatures sont loin des lumières de la table
function mat(color, o = {}) {
  return new THREE.MeshStandardMaterial({ color: C(color), roughness: o.rough ?? 0.55, metalness: o.metal ?? 0.0, emissive: C(o.em || color), emissiveIntensity: o.emk ?? 0.28, side: o.side || THREE.FrontSide, map: o.map || null, transparent: !!o.transparent, alphaTest: o.alphaTest || 0 });
}

// aile de plumes : texture peinte (rémiges, couvertures), bord de fuite découpé
function featherTex(base, tip) {
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = 256;
  const g = cv.getContext('2d');
  g.clearRect(0, 0, 512, 256);
  // rémiges primaires et secondaires : de la racine (gauche) vers la pointe (droite)
  for (let i = 0; i < 22; i++) {
    const u = i / 21;
    const x = 30 + u * 450, len = 120 + Math.sin(u * Math.PI) * 60 + u * 40;
    const gr = g.createLinearGradient(0, 40, 0, 40 + len);
    gr.addColorStop(0, base); gr.addColorStop(0.75, base); gr.addColorStop(1, tip);
    g.save(); g.translate(x, 40); g.rotate(-0.25 + u * 0.55);
    g.beginPath(); g.ellipse(0, len / 2, 17, len / 2, 0, 0, Math.PI * 2);
    g.fillStyle = gr; g.fill();
    g.strokeStyle = 'rgba(80,70,90,0.45)'; g.lineWidth = 2; g.stroke();
    g.beginPath(); g.moveTo(0, 6); g.lineTo(0, len - 6); g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 1.5; g.stroke();
    g.restore();
  }
  // couvertures (petites plumes en écailles)
  for (let r = 0; r < 3; r++) for (let i = 0; i < 26; i++) {
    const x = 20 + i * 18 + (r % 2) * 9, y = 14 + r * 22;
    g.beginPath(); g.ellipse(x, y + 10, 11, 16, 0, 0, Math.PI * 2);
    g.fillStyle = base; g.fill(); g.strokeStyle = 'rgba(80,70,90,0.35)'; g.lineWidth = 1.5; g.stroke();
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// une aile articulée : bras (racine) + main (pointe), qui se replie en battant
function makeWing(len, width, material, side) {
  const root = new THREE.Group();
  const geoA = new THREE.PlaneGeometry(len * 0.5, width, 6, 2); geoA.translate(len * 0.25, -width * 0.42, 0);
  const geoB = new THREE.PlaneGeometry(len * 0.55, width * 0.95, 6, 2); geoB.translate(len * 0.27, -width * 0.45, 0);
  // UV : chaque segment prend sa moitié de la texture
  const uvA = geoA.attributes.uv, uvB = geoB.attributes.uv;
  for (let i = 0; i < uvA.count; i++) uvA.setX(i, uvA.getX(i) * 0.5);
  for (let i = 0; i < uvB.count; i++) uvB.setX(i, 0.5 + uvB.getX(i) * 0.5);
  const a = new THREE.Mesh(geoA, material), hand = new THREE.Group(), b = new THREE.Mesh(geoB, material);
  hand.position.x = len * 0.5;
  hand.add(b);
  root.add(a, hand);
  // aile à plat dans le plan horizontal, bord d'attaque vers l'avant
  a.rotation.x = b.rotation.x = -Math.PI / 2;
  root.scale.z = side;
  return { root, hand };
}

export function buildCreatures(view, v3, sanct) {
  const root = new THREE.Group();
  view.table.add(root);
  const out = { root };
  const isl = (god) => sanct.islands.find((i) => i.god === god);
  const glowTex = view.glowTex;

  // ═════════ PÉGASE ═════════
  {
    const white = mat('#e8e4dc', { em: '#8a84b0', emk: 0.22, rough: 0.5 });
    const gold = mat('#e8b84e', { em: '#ffcf6a', emk: 0.5, metal: 0.8, rough: 0.3 });
    const g = new THREE.Group();          // repère : x vers l'avant, y vers le haut
    const body = new THREE.Group(); g.add(body);
    const torso = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18), white); torso.scale.set(2.1, 1.05, 0.95); body.add(torso);
    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.95, 24, 16), white); chest.position.set(1.45, 0.15, 0); body.add(chest);
    const rump = new THREE.Mesh(new THREE.SphereGeometry(1.0, 24, 16), white); rump.position.set(-1.5, 0.2, 0); body.add(rump);
    // cou + tête
    const neck = new THREE.Group(); neck.position.set(1.9, 0.55, 0); body.add(neck);
    const neckM = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.72, 2.3, 18), white); neckM.position.y = 1.0; neck.add(neckM);
    neck.rotation.z = -0.55;
    const head = new THREE.Group(); head.position.y = 2.15; neck.add(head);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.5, 18, 14), white); skull.scale.set(1, 0.95, 0.85); head.add(skull);
    const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.44, 1.25, 16), white); muzzle.rotation.z = -1.95; muzzle.position.set(0.55, -0.32, 0); head.add(muzzle);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10), white); nose.position.set(1.08, -0.55, 0); head.add(nose);
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.45, 8), white); ear.position.set(-0.1, 0.55, s * 0.22); ear.rotation.z = 0.25; head.add(ear);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), new THREE.MeshBasicMaterial({ color: '#1a1430' })); eye.position.set(0.25, 0.05, s * 0.38); head.add(eye);
    }
    // crinière dorée (mèches)
    const mane = [];
    for (let i = 0; i < 9; i++) {
      const m = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.9, 6), gold);
      m.position.set(-0.42, 0.2 + i * 0.25, 0); m.rotation.z = 2.1;
      neck.add(m); mane.push(m);
    }
    // jambes : épaule/hanche → genou → sabot
    const legs = [];
    for (const [x, z, front] of [[1.35, 0.42, 1], [1.35, -0.42, 1], [-1.55, 0.45, 0], [-1.55, -0.45, 0]]) {
      const hip = new THREE.Group(); hip.position.set(x, -0.45, z); body.add(hip);
      const up = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.2, 1.3, 10), white); up.position.y = -0.65; hip.add(up);
      const knee = new THREE.Group(); knee.position.y = -1.3; hip.add(knee);
      const low = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.12, 1.25, 10), white); low.position.y = -0.62; knee.add(low);
      const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.22, 10), gold); hoof.position.y = -1.3; knee.add(hoof);
      legs.push({ hip, knee, front, z });
    }
    // queue : chaîne de mèches
    const tail = new THREE.Group(); tail.position.set(-2.4, 0.6, 0); body.add(tail);
    const tailSegs = [];
    let parent = tail;
    for (let i = 0; i < 6; i++) {
      const seg = new THREE.Group(); seg.position.x = i ? -0.5 : 0; parent.add(seg);
      const m = new THREE.Mesh(new THREE.ConeGeometry(0.26 - i * 0.03, 0.7, 8), gold); m.rotation.z = Math.PI / 2; m.position.x = -0.3; seg.add(m);
      tailSegs.push(seg); parent = seg;
    }
    // ailes
    const wingMat = mat('#eae6de', { em: '#8a84b0', emk: 0.2, side: THREE.DoubleSide, map: featherTex('#fbf8f0', '#e9d9a8'), alphaTest: 0.3, rough: 0.7 });
    const wings = [];
    for (const s of [1, -1]) {
      const w = makeWing(7.5, 2.8, wingMat, s);
      w.root.position.set(0.9, 0.85, s * 0.5);
      w.root.rotation.y = s * (Math.PI / 2 + 0.25);   // l'aile part sur le côté
      body.add(w.root);
      wings.push({ ...w, s });
    }
    // halo doré
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: C('#ffe3a0'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.35 }));
    halo.scale.setScalar(7); g.add(halo);
    g.scale.setScalar(1.25);
    g.traverse((o) => { if (o.isMesh) o.castShadow = false; });
    root.add(g);
    out.pegasus = { g, body, neck, head, legs, wings, tailSegs, mane, halo, swoop: 0, swoopT: 0 };
  }

  // ═════════ AIGLE DE ZEUS ═════════
  {
    const gold = mat('#a8742c', { em: '#c89a40', emk: 0.4, rough: 0.5 });
    const whiteH = mat('#f2ead8', { em: '#b0a8c8', emk: 0.4 });
    const g = new THREE.Group();
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.7, 18, 12), gold); torso.scale.set(1.8, 0.75, 0.8); g.add(torso);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), whiteH); head.position.set(1.35, 0.2, 0); g.add(head);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.55, 8), mat('#ffcf3a', { emk: 0.5 })); beak.rotation.z = -Math.PI / 2 - 0.4; beak.position.set(1.75, 0.05, 0); g.add(beak);
    const tailF = new THREE.Mesh(new THREE.CircleGeometry(1.1, 12, Math.PI * 0.75, Math.PI * 0.5), mat('#f2ead8', { em: '#b0a8c8', emk: 0.4, side: THREE.DoubleSide }));
    tailF.rotation.x = -Math.PI / 2; tailF.position.x = -0.6; g.add(tailF);
    const wingMat = mat('#ffffff', { em: '#8a6a3a', emk: 0.4, side: THREE.DoubleSide, map: featherTex('#8a5a24', '#3a2410'), alphaTest: 0.3 });
    const wings = [];
    for (const s of [1, -1]) {
      const w = makeWing(6, 2.0, wingMat, s);
      w.root.position.set(0.25, 0.2, s * 0.3);
      w.root.rotation.y = s * (Math.PI / 2 + 0.15);
      g.add(w.root);
      wings.push({ ...w, s });
    }
    g.scale.setScalar(1.3);
    root.add(g);
    out.eagle = { g, wings, dive: 0 };
  }

  // ═════════ CHOUETTE D'ATHÉNA (perchée sur le fronton) ═════════
  {
    const I = isl('athena');
    const feather = mat('#8a7a68', { em: '#7a7090', emk: 0.4, rough: 0.8 });
    const pale = mat('#d8ccb8', { em: '#a8a0c0', emk: 0.4, rough: 0.8 });
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.9, 18, 14), feather); body.scale.set(0.9, 1.25, 0.85); body.position.y = 1.1; g.add(body);
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.75, 16, 12), pale); belly.scale.set(0.75, 1.1, 0.6); belly.position.set(0, 1.0, 0.35); g.add(belly);
    const headG = new THREE.Group(); headG.position.y = 2.35; g.add(headG);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.72, 18, 14), feather); head.scale.set(1.1, 0.9, 0.95); headG.add(head);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.62, 24), pale); disc.position.set(0, -0.02, 0.62); disc.scale.x = 1.25; headG.add(disc);
    const eyes = [];
    for (const s of [-1, 1]) {
      const ring = new THREE.Mesh(new THREE.CircleGeometry(0.26, 20), new THREE.MeshBasicMaterial({ color: C('#ffb020').multiplyScalar(1.6) }));
      ring.position.set(s * 0.3, 0.05, 0.65); headG.add(ring);
      const pupil = new THREE.Mesh(new THREE.CircleGeometry(0.12, 16), new THREE.MeshBasicMaterial({ color: '#08060c' }));
      pupil.position.set(s * 0.3, 0.05, 0.66); headG.add(pupil);
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.5, 6), feather); tuft.position.set(s * 0.48, 0.62, 0); tuft.rotation.z = -s * 0.4; headG.add(tuft);
      eyes.push(ring, pupil);
    }
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.28, 6), mat('#3a3028')); beak.rotation.x = Math.PI; beak.position.set(0, -0.18, 0.7); headG.add(beak);
    const wingL = new THREE.Group(), wingR = new THREE.Group();
    for (const [w, s] of [[wingL, -1], [wingR, 1]]) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 10), feather); m.scale.set(0.35, 1.2, 0.9); m.position.y = -0.6; w.add(m);
      w.position.set(s * 0.72, 1.6, -0.05); g.add(w);
    }
    const eyeGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: C('#ffb020'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }));
    eyeGlow.scale.setScalar(3.5); eyeGlow.position.set(0, 0.05, 0.9); headG.add(eyeGlow);
    g.scale.setScalar(1.15);
    // sur le faîte du temple, regard vers la table
    g.position.set(1, I.temple ? 13 : 9, 0);
    g.rotation.y = Math.PI / 2;
    I.g.add(g);
    out.owl = { g, headG, eyes, wingL, wingR, eyeGlow, look: 0, lookT: 2, blinkT: 3, flare: 0 };
  }

  // ═════════ HIPPOCAMPES DE POSÉIDON ═════════
  {
    const scale = mat('#2aa8a0', { em: '#2fd5ff', emk: 0.35, metal: 0.4, rough: 0.35 });
    const fin = mat('#9ff6ff', { em: '#5fe6ff', emk: 0.6, side: THREE.DoubleSide, transparent: true });
    const make = () => {
      const g = new THREE.Group();
      const chest = new THREE.Mesh(new THREE.SphereGeometry(0.8, 18, 12), scale); chest.scale.set(1.2, 1, 0.8); g.add(chest);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.6, 1.6, 14), scale); neck.position.set(0.7, 0.9, 0); neck.rotation.z = -0.5; g.add(neck);
      const head = new THREE.Group(); head.position.set(1.25, 1.7, 0); g.add(head);
      const sk = new THREE.Mesh(new THREE.SphereGeometry(0.38, 14, 10), scale); head.add(sk);
      const mz = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.33, 0.9, 12), scale); mz.rotation.z = -1.9; mz.position.set(0.42, -0.22, 0); head.add(mz);
      // crête-nageoire
      const crest = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.6), fin); crest.position.set(0.25, 1.1, 0); crest.rotation.z = -0.9; g.add(crest);
      // pattes avant palmées
      for (const s of [-1, 1]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.1, 1.1, 8), scale); leg.position.set(0.7, -0.75, s * 0.35); leg.rotation.z = 0.6; g.add(leg);
        const web = new THREE.Mesh(new THREE.CircleGeometry(0.35, 10, 0, Math.PI), fin); web.position.set(1.05, -1.25, s * 0.35); g.add(web);
      }
      // queue de poisson enroulée
      const pts = [];
      for (let i = 0; i <= 24; i++) { const u = i / 24, a = u * Math.PI * 1.6; pts.push(new THREE.Vector3(-0.5 - Math.sin(a) * 1.6 * (1 - u * 0.4), -Math.cos(a) * 1.4 * (1 - u * 0.3) + 0.4, 0)); }
      const curve = new THREE.CatmullRomCurve3(pts);
      const tube = new THREE.TubeGeometry(curve, 48, 0.5, 12, false);
      const r = tube.attributes.position;
      // effile la queue : rayon décroissant le long du tube
      const tmp = new THREE.Vector3();
      for (let i = 0; i < r.count; i++) {
        const seg = Math.floor(i / 13) / 48;
        const c0 = curve.getPointAt(Math.min(1, seg));
        tmp.set(r.getX(i), r.getY(i), r.getZ(i)).sub(c0).multiplyScalar(1 - seg * 0.82).add(c0);
        r.setXYZ(i, tmp.x, tmp.y, tmp.z);
      }
      tube.computeVertexNormals();
      g.add(new THREE.Mesh(tube, scale));
      const fluke = new THREE.Mesh(new THREE.CircleGeometry(0.7, 12, 0, Math.PI), fin);
      const end = curve.getPointAt(1); fluke.position.copy(end); fluke.rotation.z = 1.2; g.add(fluke);
      g.scale.setScalar(1.5);
      g.visible = false;
      root.add(g);
      return { g, t: -1, dur: 2.6, from: new THREE.Vector3(), to: new THREE.Vector3(), H: 20, splashed: false };
    };
    out.hippos = [make(), make()];
    out.hippoNext = 4;
  }

  // ═════════ CERBÈRE ═════════
  {
    const I = isl('hades');
    const dark = mat('#2a2030', { em: '#4a2a60', emk: 0.45, rough: 0.6 });
    const g = new THREE.Group();
    const torso = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), dark); torso.scale.set(1.9, 1.0, 1.0); torso.position.y = 2.2; g.add(torso);
    for (const [x, z] of [[1.2, 0.55], [1.2, -0.55], [-1.3, 0.55], [-1.3, -0.55]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.2, 2.1, 10), dark); leg.position.set(x, 1.05, z); g.add(leg);
      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), dark); paw.scale.set(1.3, 0.6, 1); paw.position.set(x + 0.15, 0.15, z); g.add(paw);
    }
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.2, 1.8, 8), dark); tail.position.set(-2.2, 2.9, 0); tail.rotation.z = 0.9; g.add(tail);
    const heads = [];
    const eyeMat = new THREE.MeshBasicMaterial({ color: C('#ff3020').multiplyScalar(2) });
    for (const k of [-1, 0, 1]) {
      const nk = new THREE.Group(); nk.position.set(1.5, 2.7, k * 0.6); nk.rotation.set(k * 0.5, k * 0.35, -0.6); g.add(nk);
      const nm = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.5, 1.4, 12), dark); nm.position.y = 0.7; nk.add(nm);
      const hd = new THREE.Group(); hd.position.y = 1.45; nk.add(hd);
      const sk = new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 10), dark); hd.add(sk);
      const snout = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.32, 0.42), dark); snout.position.set(0.55, -0.12, 0); hd.add(snout);
      const jaw = new THREE.Group(); jaw.position.set(0.25, -0.28, 0); hd.add(jaw);
      const jm = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.14, 0.38), dark); jm.position.x = 0.32; jaw.add(jm);
      for (const s of [-1, 1]) {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.5, 6), dark); ear.position.set(-0.1, 0.5, s * 0.26); hd.add(ear);
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), eyeMat); eye.position.set(0.32, 0.14, s * 0.24); hd.add(eye);
      }
      // gerbe de feu (sprite de flamme couché devant la gueule)
      const fire = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameTex(), color: C('#c07aff').multiplyScalar(1.5), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }));
      fire.position.set(1.4, -0.1, 0); fire.scale.set(1.2, 2.4, 1); hd.add(fire);
      heads.push({ nk, hd, jaw, fire, ph: k * 1.3 });
    }
    g.scale.setScalar(1.05);
    g.position.set(-6.5, 0, 0);
    g.rotation.y = Math.PI;      // tourné vers la table
    I.g.add(g);
    out.cerberus = { g, heads, roar: 0 };
  }

  // ═════════ animation ═════════
  const tgt = new THREE.Vector3(), pos = new THREE.Vector3(), prev = new THREE.Vector3();
  const pegPath = (t) => {
    // grande boucle autour de la machine, qui monte au-dessus de l'Olympe et redescend sur les côtés
    const a = t * 0.16;
    return v3(26 + Math.cos(a) * 92, 62 + Math.sin(a) * 105, 26 + Math.sin(a * 2) * 9 + Math.max(0, Math.sin(a)) * 18);
  };
  out.update = (dt, t) => {
    // ── Pégase ──
    const P = out.pegasus;
    let pt = pegPath(t), pn = pegPath(t + 0.05);
    if (P.swoopT > 0) {
      // piqué spectaculaire au-dessus de la table (multibille, faveur)
      P.swoopT = Math.max(0, P.swoopT - dt);
      const u = 1 - P.swoopT / 4.5, e = smooth(Math.min(1, Math.sin(u * Math.PI) * 1.4));
      const over = v3(26 + Math.cos(u * Math.PI * 2) * 30, 60 + Math.sin(u * Math.PI * 2) * 40, 34 - Math.sin(u * Math.PI) * 6);
      pt = pt.clone().lerp(over, e);
      const u2 = Math.min(1, u + 0.02), e2 = smooth(Math.min(1, Math.sin(u2 * Math.PI) * 1.4));
      pn = pegPath(t + 0.05).lerp(v3(26 + Math.cos(u2 * Math.PI * 2) * 30, 60 + Math.sin(u2 * Math.PI * 2) * 40, 34 - Math.sin(u2 * Math.PI) * 6), e2);
    }
    P.g.position.copy(pt);
    tgt.copy(pn).sub(pt);
    const yaw = Math.atan2(-tgt.z, tgt.x);
    P.g.rotation.set(0, yaw, Math.atan2(tgt.y, Math.hypot(tgt.x, tgt.z)) * 0.8);
    const gal = t * 7.5;
    P.body.position.y = Math.sin(gal * 2) * 0.12;
    P.body.rotation.z = Math.sin(gal) * 0.06;
    P.legs.forEach((L, i) => {
      const ph = gal + (L.front ? 0 : Math.PI * 0.85) + (L.z > 0 ? 0.35 : 0);
      L.hip.rotation.z = Math.sin(ph) * (L.front ? 0.75 : 0.6) + (L.front ? 0.2 : -0.15);
      L.knee.rotation.z = (L.front ? -1 : 1) * (0.3 + 0.55 * Math.max(0, Math.sin(ph + 1.2)));
    });
    P.neck.rotation.z = -0.55 + Math.sin(gal) * 0.08;
    P.tailSegs.forEach((s, i) => { s.rotation.z = -0.35 + Math.sin(t * 4 - i * 0.6) * 0.18; s.rotation.y = Math.sin(t * 2.5 - i * 0.5) * 0.15; });
    P.mane.forEach((m, i) => (m.rotation.x = Math.sin(t * 9 - i) * 0.25));
    const flap = Math.sin(t * 3.2);
    P.wings.forEach((w) => { w.root.rotation.x = w.s * (flap * 0.7 - 0.1); w.hand.rotation.z = 0; w.hand.rotation.x = w.s * (Math.max(0, -flap) * 0.6); });
    P.halo.material.opacity = 0.12 + 0.06 * Math.sin(t * 3) + (P.swoopT > 0 ? 0.2 : 0);
    // poussière d'étoiles dans son sillage
    if (view.frame % 2 === 0) {
      prev.set(-3, 0, (Math.random() - 0.5) * 2).applyEuler(P.g.rotation).multiplyScalar(1.25).add(P.g.position);
      view.emit(prev, C(Math.random() < 0.5 ? '#ffe3a0' : '#ffffff'), new THREE.Vector3((Math.random() - 0.5) * 2, -1 - Math.random() * 2, (Math.random() - 0.5) * 2), 0.9 + Math.random() * 0.6, 1, 2.2);
    }

    // ── aigle : cercles larges au-dessus de l'Olympe, plané + battements lents ──
    const E = out.eagle;
    const ea = t * 0.22;
    E.dive = Math.max(0, E.dive - dt);
    const dk = E.dive > 0 ? Math.sin((1 - E.dive / 2.5) * Math.PI) : 0;
    E.g.position.copy(v3(30 + Math.cos(ea) * 60, 150 + Math.sin(ea) * 40 - dk * 50, 55 + Math.sin(ea * 3) * 4 - dk * 30));
    const ex = -Math.sin(ea), ey = Math.cos(ea);
    E.g.rotation.set(0, Math.atan2(ey, ex) , 0);
    E.g.rotation.x = 0.35 + dk * 0.3;
    const ef = Math.sin(t * 1.6) > 0.6 ? Math.sin(t * 9) * 0.5 : 0.05;
    E.wings.forEach((w) => { w.root.rotation.x = w.s * (ef - dk * 0.6); w.hand.rotation.x = w.s * dk * 0.8; });

    // ── chouette : tourne la tête par à-coups, cligne des yeux ──
    const O = out.owl;
    O.lookT -= dt;
    if (O.lookT <= 0) { O.look = (Math.random() - 0.5) * 2.4; O.lookT = 1.5 + Math.random() * 3; }
    O.headG.rotation.y += (O.look - O.headG.rotation.y) * Math.min(1, dt * 8);
    O.blinkT -= dt;
    const bl = O.blinkT < 0.12 ? 0.1 : 1;
    if (O.blinkT < 0) O.blinkT = 2 + Math.random() * 4;
    O.eyes.forEach((e) => (e.scale.y = bl));
    O.flare = Math.max(0, O.flare - dt * 0.6);
    O.eyeGlow.material.opacity = 0.15 + O.flare * 0.9;
    O.wingL.rotation.z = -O.flare * 1.6 + Math.sin(t * 20) * O.flare * 0.3;
    O.wingR.rotation.z = O.flare * 1.6 - Math.sin(t * 20) * O.flare * 0.3;

    // ── hippocampes : bonds hors des nuages près de l'île de Poséidon ──
    out.hippoNext -= dt;
    if (out.hippoNext <= 0) { out.leap('poseidon', 1); out.hippoNext = 7 + Math.random() * 8; }
    for (const h of out.hippos) {
      if (h.t < 0) continue;
      h.t += dt;
      const u = h.t / h.dur;
      if (u >= 1) { h.t = -1; h.g.visible = false; continue; }
      pos.lerpVectors(h.from, h.to, u); pos.y += Math.sin(u * Math.PI) * h.H;
      const u2 = Math.min(1, u + 0.02);
      tgt.lerpVectors(h.from, h.to, u2); tgt.y += Math.sin(u2 * Math.PI) * h.H;
      h.g.position.copy(pos);
      tgt.sub(pos);
      h.g.rotation.set(0, Math.atan2(-tgt.z, tgt.x), Math.atan2(tgt.y, Math.hypot(tgt.x, tgt.z)));
      if (view.frame % 2 === 0) view.emit(pos, C('#9ff6ff'), new THREE.Vector3((Math.random() - 0.5) * 3, -2, (Math.random() - 0.5) * 3), 0.7, 6, 1.8);
      if (u > 0.92 && !h.splashed) { h.splashed = true; splash(h.to); }
    }

    // ── Cerbère : trois têtes vivantes, grondement de feu ──
    const K = out.cerberus;
    K.roar = Math.max(0, K.roar - dt * 0.5);
    K.heads.forEach((h, i) => {
      h.hd.rotation.z = Math.sin(t * 1.3 + h.ph) * 0.15 + K.roar * 0.5;
      h.hd.rotation.y = Math.sin(t * 0.9 + h.ph * 2) * 0.35;
      h.jaw.rotation.z = -(0.05 + 0.05 * Math.sin(t * 6 + h.ph) + K.roar * 0.6);
      h.fire.material.opacity = K.roar > 0.05 ? Math.min(1, K.roar * 1.5) * (0.7 + 0.3 * Math.sin(t * 30 + i)) : 0;
      h.fire.scale.set(1.2 + K.roar, 2.4 + K.roar * 3 * (0.8 + 0.2 * Math.sin(t * 25 + i)), 1);
    });
  };

  const tmpW = new THREE.Vector3();
  function splash(p) {
    // éclaboussure de nuage (coordonnées de la table)
    tmpW.copy(p);
    for (let k = 0; k < 24; k++) view.emit(tmpW, C('#cfefff'), new THREE.Vector3((Math.random() - 0.5) * 14, 6 + Math.random() * 10, (Math.random() - 0.5) * 14), 0.8 + Math.random() * 0.5, 18, 1.6);
  }

  out.leap = (god, n = 1) => {
    const I = isl('poseidon');
    if (!I) return;
    let k = 0;
    for (const h of out.hippos) {
      if (h.t >= 0 || k >= n) continue;
      const c = I.g.position;
      const a = Math.random() * Math.PI * 2;
      h.from.set(c.x + Math.cos(a) * 22, c.y - 22, c.z + Math.sin(a) * 22);
      h.to.set(c.x + Math.cos(a + 1.6) * 24, c.y - 22, c.z + Math.sin(a + 1.6) * 24);
      h.H = 26 + Math.random() * 8;
      h.t = 0; h.splashed = false; h.g.visible = true;
      splash(h.from);
      k++;
    }
  };

  // réactions aux dieux de la table
  out.react = (god, k = 1) => {
    if (god === 'athena') out.owl.flare = Math.max(out.owl.flare, k);
    if (god === 'poseidon') out.leap('poseidon', 2);
    if (god === 'hades') out.cerberus.roar = Math.max(out.cerberus.roar, k);
    if (god === 'zeus') out.eagle.dive = 2.5;
    if (k >= 1.3) out.swoop();
  };
  out.swoop = () => { if (out.pegasus.swoopT <= 0) out.pegasus.swoopT = 4.5; };
  out.roar = () => { out.cerberus.roar = 1; };
  return out;
}
