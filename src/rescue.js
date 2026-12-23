// Sauvetage divin de la dernière chance : une mise en scène par dieu.
// start() : la bille est figée au-dessus du drain (bulle divine, temps suspendu, préparation du pouvoir)
// act()   : le dieu agit (foudre, geyser, bouclier, explosion, rayon, ailes, portail)
import * as THREE from 'three';
import { GOD } from './table.js';
import { vortexMaterial } from './toys.js';
import { iconCanvas } from './art.js';
import { wing } from './gods3d.js';

const C = (c) => new THREE.Color(c);

// colonne d'eau / de lumière : cylindre ouvert, stries qui défilent
function streamMaterial(color, speed = 3, alpha = 0.8) {
  return new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 }, color: { value: C(color) }, a: { value: 0 }, speed: { value: speed } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform float time; uniform vec3 color; uniform float a; uniform float speed; varying vec2 vUv;
      void main(){
        float s = sin(vUv.x * 37.0 + vUv.y * 9.0 - time * speed * 4.0) * 0.5 + 0.5;
        float s2 = sin(vUv.x * 13.0 - vUv.y * 21.0 - time * speed * 6.0) * 0.5 + 0.5;
        float edge = 0.55 + 0.45 * pow(abs(sin(vUv.x * 3.14159)), 0.5);
        float v = (0.35 + 0.65 * s * s2) * edge * smoothstep(0.0, 0.12, vUv.y) * smoothstep(1.0, 0.85, vUv.y);
        gl_FragColor = vec4(color * v * a * ${alpha.toFixed(2)}, 1.0);
      }`,
  });
}

// matériau spectral : contour lumineux (Fresnel), additif, compatible squelette
function ghostMaterial(color) {
  const m = new THREE.MeshStandardMaterial({ color: '#000000', emissive: C(color), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true });
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', `
      float fr = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.2);
      gl_FragColor = vec4(emissive * (0.18 + fr * 2.0) * opacity, 1.0);
      #include <dithering_fragment>`);
  };
  return m;
}

// avatar géant : copie animée de la statue (même squelette, liaison détachée)
export function buildGhost(statue, color) {
  const G = new THREE.Group();
  const mat = ghostMaterial(color);
  const rigid = [];
  statue.fig.updateMatrixWorld(true);
  statue.fig.traverse((o) => {
    if (!o.isMesh) return;
    if (o.isSkinnedMesh) {
      const sk = new THREE.SkinnedMesh(o.geometry, mat);
      sk.bindMode = 'detached';
      sk.bind(o.skeleton, o.bindMatrix);
      sk.frustumCulled = false;
      G.add(sk);
    } else {
      const c = new THREE.Mesh(o.geometry, mat);
      c.matrixAutoUpdate = false;
      c.frustumCulled = false;
      G.add(c);
      rigid.push([o, c]);
    }
  });
  const inv = new THREE.Matrix4();
  const sync = () => {
    inv.copy(statue.fig.matrixWorld).invert();
    for (const [o, c] of rigid) c.matrix.multiplyMatrices(inv, o.matrixWorld);
  };
  return { G, mat, sync };
}

export class RescueFX {
  constructor(view) {
    this.v = view;
    this.cur = null;
  }

  ballMesh(b) { return this.v.balls.get(b.id); }

  start(d) {
    const V = this.v, god = d.god, col = GOD[god].color, b = d.ball;
    this.stop();
    const r = (this.cur = { god, b, t: 0, act: d.act, acted: false, objs: [], col: C(col), done: false, endT: d.act + 2.6 });
    // bulle divine autour de la bille
    const bubble = new THREE.Mesh(new THREE.SphereGeometry(1.6, 32, 16), new THREE.MeshBasicMaterial({ color: C(col).multiplyScalar(0.55), transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
    V.table.add(bubble); r.objs.push(bubble); r.bubble = bubble;
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: V.glowTex, color: C(col), transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false }));
    halo.scale.setScalar(9); V.table.add(halo); r.objs.push(halo); r.halo = halo;
    // temps suspendu : désaturation, onde, colonne du dieu, cinématique
    V.desat = 0.75;
    V.wave(V.table.localToWorld(V.v3(b.x, b.y, 1)));
    V.godBeam(god, 0.8, d.act + 1.6);
    V.ring(b.x, Math.max(1, b.y), col, 10, 0.9);
    V.gods.act(god, god === 'zeus' ? 'point' : 'raise', { force: true });
    for (const k of Object.keys(V.gods.gods)) if (k !== god) V.gods.act(k, 'point');
    V.startCine('rescue', { dur: d.act + 1.4, god });
    // le dieu apparaît, géant et spectral, derrière la bille
    const st = V.gods.gods[god];
    if (st && st.sculpted) {
      const gh = buildGhost(st, col);
      gh.G.position.copy(V.v3(23.5, 24, -14));
      gh.G.scale.setScalar(2.3);
      V.table.add(gh.G);
      r.objs.push(gh.G); r.ghost = gh;
    }
    // préparation propre à chaque dieu
    const P = V.v3;
    switch (god) {
      case 'poseidon': {
        const vort = new THREE.Mesh(new THREE.CircleGeometry(4, 48), vortexMaterial('#2fd5ff', 1.2));
        vort.rotation.x = -Math.PI / 2; vort.position.copy(P(23.5, 2.6, 0.08)); vort.scale.setScalar(0.01);
        V.table.add(vort); r.objs.push(vort); r.vort = vort;
        break;
      }
      case 'hades': {
        const vort = new THREE.Mesh(new THREE.CircleGeometry(3.6, 48), vortexMaterial('#b45cff', 1.4));
        vort.rotation.x = -Math.PI / 2; vort.position.copy(P(b.x, Math.max(b.y, 1.2), 0.08)); vort.scale.setScalar(0.01);
        V.table.add(vort); r.objs.push(vort); r.vort = vort;
        break;
      }
      case 'athena': {
        // l'Égide se matérialise derrière la bille (côté drain), face au plateau
        const g = new THREE.Group();
        const disc = new THREE.Mesh(new THREE.CylinderGeometry(3.3, 3.3, 0.25, 48), new THREE.MeshStandardMaterial({ color: '#c9a24a', metalness: 1, roughness: 0.25, emissive: '#ffd77a', emissiveIntensity: 0.25 }));
        disc.rotation.x = Math.PI / 2;
        const face = new THREE.Mesh(new THREE.CircleGeometry(2.6, 48), new THREE.MeshStandardMaterial({ map: V.makeTex(iconCanvas('athena', 256, '#fff2c0', '#1a2a66')), emissive: '#8fb0ff', emissiveIntensity: 0.6, metalness: 0.5, roughness: 0.3 }));
        face.position.z = 0.14;
        const rim = new THREE.Mesh(new THREE.TorusGeometry(3.3, 0.18, 10, 64), new THREE.MeshBasicMaterial({ color: C('#b8c8ff').multiplyScalar(1.6) }));
        g.add(disc, face, rim);
        g.position.copy(P(23.5, 0.2, 2.4));
        g.scale.setScalar(0.01);
        V.table.add(g); r.objs.push(g); r.shield = g;
        break;
      }
      case 'apollon': {
        const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 3.2, 40, 32, 1, true), streamMaterial('#ffc860', 0.6, 0.6));
        beam.position.copy(P(23.5, 2.6, 20));
        V.table.add(beam); r.objs.push(beam); r.beam = beam;
        break;
      }
      case 'hermes': {
        const mat = new THREE.MeshStandardMaterial({ color: '#f4f0e6', metalness: 0.2, roughness: 0.5, emissive: '#5dffa8', emissiveIntensity: 0.35, side: THREE.DoubleSide });
        const wg = new THREE.Group();
        const wl = wing(mat, 1.1), wr = wing(mat, 1.1);
        const pl = new THREE.Group(), pr = new THREE.Group();
        pl.add(wl); pr.add(wr);
        wl.rotation.y = Math.PI; wl.position.x = -0.15; wr.position.x = 0.15;
        wg.add(pl, pr);
        wg.scale.setScalar(0.01);
        V.table.add(wg); r.objs.push(wg); r.wings = { wg, pl, pr };
        break;
      }
    }
  }

  act(d) {
    const r = this.cur;
    if (!r || r.god !== d.god) return;
    const V = this.v, P = V.v3, b = r.b, col = GOD[r.god].color;
    r.acted = true; r.actT = r.t;
    V.wave(V.table.localToWorld(P(b.x, b.y, 1)));
    switch (r.god) {
      case 'zeus': {
        V.gods.act('zeus', 'strike', { force: true });
        const from = V.gods.tip('zeus');
        V.bolt(from, V.table.localToWorld(P(b.x, b.y, 1)), '#eaf2ff', 0.45, 0.25, true);
        V.sparks(b.x, b.y, 1, '#eaf2ff', 50, 26, 18);
        V.globalFlash('#dfe8ff', 0.7); V.shakeIt(0.9);
        // la bille réapparaît au sommet : éclair du ciel
        setTimeout(() => {
          V.bolt(P(23.5, 96, 45), P(23.5, 92, 1), '#eaf2ff', 0.4, 0.25);
          V.ring(23.5, 92, '#ffd23f', 12, 0.8); V.sparks(23.5, 92, 1, '#ffd23f', 40, 20, 14);
        }, 60);
        break;
      }
      case 'poseidon': {
        V.gods.act('poseidon', 'strike', { force: true, onHit: () => V.bolt(V.gods.tip('poseidon'), V.table.localToWorld(P(23.5, 2.6, 0.5)), '#7fe8ff', 0.3, 0.15, true) });
        const geyser = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.5, 1, 32, 1, true), streamMaterial('#4fd8ff', 3.5, 0.9));
        V.table.add(geyser); r.objs.push(geyser); r.geyser = geyser;
        V.ring(23.5, 2.6, col, 9, 0.7); V.shakeIt(0.5);
        break;
      }
      case 'athena': {
        V.sparks(b.x, b.y, 1, '#ffe6a0', 40, 22, 10);
        V.ring(b.x, b.y, '#ffe6a0', 12, 0.6);
        V.flashLight('low', 2, '#b8c8ff'); V.shakeIt(0.4);
        V.gods.act('athena', 'block', { force: true });
        break;
      }
      case 'ares': {
        V.gods.act('ares', 'strike', { force: true });
        const fire = C('#ff6a1f'), ember = C('#ffd070');
        for (let k = 0; k < 120; k++) {
          const a = Math.random() * Math.PI * 2, s = 8 + Math.random() * 26;
          V.emit(P(b.x, b.y, 1), k % 3 ? fire : ember, new THREE.Vector3(Math.cos(a) * s, 6 + Math.random() * 22, Math.sin(a) * s), 0.6 + Math.random() * 0.6, -18, 2.2);
        }
        V.ring(b.x, b.y, '#ff5a1a', 18, 0.7);
        V.flashLight('low', 3, '#ff5a1a'); V.shakeIt(1.4); V.globalFlash('#ff7a2a', 0.5);
        break;
      }
      case 'apollon': {
        V.sparks(b.x, b.y, 1.5, '#ffd77a', 40, 12, 18);
        V.ring(23.5, 2.6, '#ffc860', 10, 0.8);
        V.gods.act('apollon', 'cheer', { force: true });
        break;
      }
      case 'hermes': {
        V.sparks(b.x, b.y, 1, '#5dffa8', 30, 18, 12);
        V.gods.act('hermes', 'cheer', { force: true });
        break;
      }
      case 'hades': {
        V.gods.act('hades', 'strike', { force: true });
        V.flashLight('hades', 2.5); V.shakeIt(0.6);
        r.sink = 0;
        break;
      }
    }
  }

  stop() {
    const r = this.cur;
    if (!r) return;
    for (const o of r.objs) {
      o.parent && o.parent.remove(o);
      if (r.ghost && o === r.ghost.G) { r.ghost.mat.dispose(); continue; }   // géométries partagées avec la statue
      o.traverse && o.traverse((m) => { if (m.geometry) m.geometry.dispose(); if (m.material) m.material.dispose(); });
    }
    const m = this.ballMesh(r.b);
    if (m) { m.scale.setScalar(1); m.visible = true; }
    this.cur = null;
  }

  // appelé après le placement des billes
  update(dt, t) {
    const r = this.cur;
    if (!r) return;
    const V = this.v, P = V.v3, b = r.b, col = r.col;
    r.t += dt;
    const m = this.ballMesh(b);
    const bp = P(b.x, b.y, (b.h || 0) + 0.85);
    const pre = r.acted ? 0 : Math.min(1, r.t / 0.4);
    const post = r.acted ? Math.max(0, 1 - (r.t - r.actT) / 0.5) : 1;
    // bulle et halo
    r.bubble.position.copy(bp);
    r.bubble.scale.setScalar((0.6 + 0.4 * pre + Math.sin(t * 9) * 0.05) * Math.max(0.01, post));
    r.bubble.material.opacity = 0.35 * post;
    r.halo.position.copy(bp);
    r.halo.material.opacity = 0.55 * post;
    // particules de la bulle : poussière d'or qui tourne
    if (!r.acted && V.frame % 2 === 0) {
      const a = t * 6, q = bp.clone().add(new THREE.Vector3(Math.cos(a) * 1.8, Math.sin(t * 3) * 0.6, Math.sin(a) * 1.8));
      V.emit(q, col, new THREE.Vector3(0, 0.5, 0), 0.5, 0, 1.8);
    }
    const k = r.acted ? r.t - r.actT : 0;
    if (r.ghost) {
      // monte du plateau, reste pendant l'action, puis s'efface
      const rise = Math.min(1, r.t / 0.7), e = 1 - Math.pow(1 - rise, 3);
      const fade = r.acted ? Math.max(0, 1 - Math.max(0, k - 0.9) / 0.8) : 1;
      r.ghost.G.position.copy(V.v3(23.5, 24, -14 + e * 13));
      r.ghost.mat.opacity = e * fade * (0.85 + 0.15 * Math.sin(t * 11));
      r.ghost.G.visible = fade > 0.01;
      r.ghost.sync();
    }
    switch (r.god) {
      case 'zeus':
        if (!r.acted && V.frame % 9 === 0) {
          const x = b.x + (Math.random() - 0.5) * 12, y = b.y + 2 + Math.random() * 8;
          V.bolt(P(x, y + 4, 40), P(x, y, 0.3), '#dfe8ff', 0.22, 0.12);
          V.sparks(x, y, 0.4, '#dfe8ff', 8, 10, 6);
        }
        break;
      case 'poseidon':
        if (r.vort) {
          const s = r.acted ? Math.max(0.01, 1 - k / 1.6) : Math.min(1, r.t / 0.6);
          r.vort.scale.setScalar(s); r.vort.material.uniforms.time.value = t * 2;
        }
        if (!r.acted && V.frame % 2 === 0) V.emit(P(23.5 + (Math.random() - 0.5) * 5, 2.6 + (Math.random() - 0.5) * 3, 0.3), C('#9ff0ff'), new THREE.Vector3((Math.random() - 0.5) * 4, 5 + Math.random() * 6, (Math.random() - 0.5) * 4), 0.6, -12, 1.6);
        if (r.geyser) {
          const g = r.geyser, top = Math.max(1, (b.h || 0) + 0.5), alive = b.state === 'hop';
          g.position.copy(P(b.x, b.y, top / 2)); g.scale.set(1, top, 1);
          g.material.uniforms.time.value = t;
          g.material.uniforms.a.value = alive ? 1 : Math.max(0, g.material.uniforms.a.value - dt * 2.5);
          if (alive) for (let i = 0; i < 3; i++) {
            const a = Math.random() * Math.PI * 2;
            V.emit(P(b.x, b.y, top), C('#bff6ff'), new THREE.Vector3(Math.cos(a) * 7, 4 + Math.random() * 5, Math.sin(a) * 7), 0.55, -20, 1.8);
          }
        }
        break;
      case 'athena':
        if (r.shield) {
          const s = r.acted ? Math.max(0.01, 1 - Math.max(0, k - 0.25) / 0.5) : Math.min(1, r.t / 0.5);
          const e = 1 - Math.pow(1 - s, 3);
          r.shield.scale.setScalar(Math.max(0.01, e));
          r.shield.rotation.z = r.acted ? 0 : (1 - e) * 6;
          r.shield.position.copy(P(23.5, 0.2, 2.4 + (r.acted ? Math.min(1, k * 4) * 0.6 : 0)));
        }
        break;
      case 'ares':
        if (!r.acted) {
          // le feu converge vers la bille
          for (let i = 0; i < 2; i++) {
            const a = Math.random() * Math.PI * 2, d = 4 + Math.random() * 3;
            const p0 = P(b.x + Math.cos(a) * d, b.y + Math.sin(a) * d, 0.3);
            V.emit(p0, C(i ? '#ff6a1f' : '#ffb040'), bp.clone().sub(p0).multiplyScalar(2.2), 0.45, 0, 2);
          }
        } else if (b.state === 'play' && k < 1.3) {
          V.emit(bp, C('#ff7a2a'), new THREE.Vector3((Math.random() - 0.5) * 3, 2, (Math.random() - 0.5) * 3), 0.5, 0, 2.2);
          V.emit(bp, C('#ffd070'), new THREE.Vector3(0, 1, 0), 0.3, 0, 2.5);
        }
        break;
      case 'apollon':
        if (r.beam) {
          r.beam.material.uniforms.time.value = t;
          const on = r.acted ? (b.state === 'hop' ? 1 : Math.max(0, r.beam.material.uniforms.a.value - dt * 2)) : Math.min(1, r.t / 0.5);
          r.beam.material.uniforms.a.value = on;
          r.beam.position.copy(P(b.x, b.y, 20));
          if (on > 0.1 && V.frame % 2 === 0) V.emit(P(b.x + (Math.random() - 0.5) * 3, b.y + (Math.random() - 0.5) * 3, (b.h || 0) + Math.random() * 3), C('#ffe39a'), new THREE.Vector3(0, 3 + Math.random() * 3, 0), 0.8, 0, 2);
        }
        break;
      case 'hermes':
        if (r.wings) {
          const { wg, pl, pr } = r.wings;
          const grow = r.acted ? (b.state === 'hop' ? 1 : Math.max(0, 1 - (k - 1.1) * 3)) : Math.min(1, r.t / 0.4);
          wg.scale.setScalar(Math.max(0.01, grow * 0.9));
          wg.position.copy(bp);
          // les ailes regardent vers la caméra et battent
          wg.quaternion.copy(V.table.quaternion).invert().multiply(V.camera.quaternion);
          const f = Math.sin(t * (r.acted ? 34 : 16)) * 0.55;
          pl.rotation.y = f; pr.rotation.y = -f;
          if (r.acted && b.state === 'hop') { V.emit(bp, C('#5dffa8'), new THREE.Vector3(0, 0.5, 0), 0.5, 0, 2.2); V.emit(bp, C('#eafff4'), new THREE.Vector3(0, 0, 0), 0.25, 0, 2.5); }
        }
        break;
      case 'hades':
        if (r.vort) {
          r.vort.material.uniforms.time.value = t * (r.acted ? 3 : 1.5);
          const open = r.acted ? (k < 0.9 ? 1 : Math.max(0.01, 1 - (k - 0.9) * 3)) : Math.min(1, r.t / 0.7);
          r.vort.scale.setScalar(Math.max(0.01, open));
          if (V.frame % 2 === 0 && open > 0.3) {
            const a = Math.random() * Math.PI * 2;
            V.emit(new THREE.Vector3(r.vort.position.x + Math.cos(a) * 2.5, 0.3, r.vort.position.z + Math.sin(a) * 2.5), C('#c78bff'), new THREE.Vector3(0, 6 + Math.random() * 4, 0), 0.7, -2, 1.8);
          }
        }
        if (m) {
          if (r.acted && b.state === 'rescue') { r.sink = Math.min(1, (r.sink || 0) + dt * 2.5); m.scale.setScalar(Math.max(0.01, 1 - r.sink)); m.position.y -= r.sink * 1.2; }
          else if (r.acted && b.state === 'play' && !r.out) {
            r.out = true; m.scale.setScalar(1);
            const sc = V.T.scoop;
            V.sparks(sc.x, sc.y, 1, '#c78bff', 50, 20, 16); V.ring(sc.x, sc.y, '#b45cff', 12, 0.7);
            V.gods.act('hades', 'cheer', { force: true });
          }
        }
        break;
    }
    if (r.t > r.endT) this.stop();
  }
}
