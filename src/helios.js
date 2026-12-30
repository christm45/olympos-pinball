// Char d'Hélios : rail doré à quatre fils hors de la table (voir table.sky), colliers, portes solaires,
// soleil géant derrière la traversée, colonnes de marbre au cœur des spirales, rail qui s'allume au
// passage de la bille, traînée de feu.
import * as THREE from 'three';

// rail à quatre fils le long d'un tracé (def = W.skyDef / W.loopDef) ; une vague de lumière suit la bille.
// o.sOn/o.sOff : portion dessinée ; o.loop : [s0, s1] d'un looping (le repère y suit l'axe du looping
// au lieu de la verticale, sinon il se retournerait au sommet) ; o.glow : couleur de la lumière.
export function buildRail(view, v3, M, sd, o = {}) {
  const T = view.table, S = sd.samples;
  const pts = [];
  for (let i = 0; i < S.length; i += 2) pts.push(v3(S[i].x, S[i].y, S[i].h));
  pts.push(v3(S[S.length - 1].x, S[S.length - 1].y, S[S.length - 1].h));
  const curve = new THREE.CatmullRomCurve3(pts);
  const tOf = (s) => Math.min(1, Math.max(0, s / sd.len));
  const sOn = o.sOn ?? 0, sOff = o.sOff ?? sd.len;
  const up = new THREE.Vector3(0, 1, 0), axis = (o.axis || new THREE.Vector3(-1, 0, 0)).clone().normalize();
  const frame = (t) => {
    const p = curve.getPointAt(t), tan = curve.getTangentAt(t), s = t * sd.len;
    let lat;
    if (o.loop && s > o.loop[0] && s < o.loop[1]) lat = axis.clone().addScaledVector(tan, -axis.dot(tan)).normalize();
    else lat = new THREE.Vector3().crossVectors(tan, up).normalize();
    const u2 = new THREE.Vector3().crossVectors(lat, tan).normalize();
    return { p, tan, lat, u2 };
  };
  const glow = new THREE.Color(o.glow || '#ff9e33');
  const railMat = (o.base || M.gold).clone();
  railMat.emissive = new THREE.Color(o.emissive || '#ffb347');
  railMat.emissiveIntensity = 0.12;
  const U = { uS: { value: -100 }, uLit: { value: 0 }, uT: { value: 0 }, uGlow: { value: glow } };
  railMat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = 'attribute float aS;\nvarying float vS;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvS = aS;');
    sh.fragmentShader = 'uniform float uS, uLit, uT; uniform vec3 uGlow;\nvarying float vS;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      {
        float d = vS - uS;
        float head = exp(-abs(d) * 0.35) * 3.0;                         // autour de la bille
        float tail = d < 0.0 ? exp(d * 0.06) * 0.9 : 0.0;               // traînée encore chaude derrière
        float lit = uLit * (0.35 + 0.35 * sin(vS * 0.25 - uT * 6.0));    // « prêt » : pulsations qui montent le rail
        totalEmissiveRadiance += uGlow * (head + tail + lit);
      }`);
  };
  railMat.customProgramCacheKey = () => 'heliosRail';
  const N = Math.ceil((sOff - sOn) * 1.4);
  const tubeAlong = (offLat, offUp, r) => {
    const P = [];
    for (let i = 0; i <= N; i++) { const f = frame(tOf(sOn + (sOff - sOn) * (i / N))); P.push(f.p.clone().addScaledVector(f.lat, offLat).addScaledVector(f.u2, offUp)); }
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), N * 2, r, 6, false);
    const uv = g.attributes.uv, aS = new Float32Array(uv.count);
    for (let i = 0; i < uv.count; i++) aS[i] = sOn + (sOff - sOn) * uv.getX(i);
    g.setAttribute('aS', new THREE.BufferAttribute(aS, 1));
    return g;
  };
  const rails = new THREE.Group();
  for (const [a, b, r] of [[-0.62, -1.08, 0.1], [0.62, -1.08, 0.1], [-1.45, 0.05, 0.09], [1.45, 0.05, 0.09]]) {
    const m = new THREE.Mesh(tubeAlong(a, b, r), railMat);
    m.castShadow = true;
    rails.add(m);
  }
  T.add(rails);
  // colliers ouverts côté intérieur (une seule instance pour tous)
  const cg = new THREE.TorusGeometry(1.5, 0.075, 6, 14, Math.PI * 1.25);
  cg.rotateZ(Math.PI * 157.5 / 180);
  const step = 2.3, nC = Math.max(1, Math.floor((sOff - sOn) / step));
  const collars = new THREE.InstancedMesh(cg, o.base || M.gold, nC);
  const mtx = new THREE.Matrix4(), basis = new THREE.Matrix4();
  for (let k = 0; k < nC; k++) {
    const f = frame(tOf(sOn + (k + 0.5) * step));
    basis.makeBasis(f.lat, f.u2, f.tan); mtx.copy(basis).setPosition(f.p);
    collars.setMatrixAt(k, mtx);
  }
  collars.instanceMatrix.needsUpdate = true;
  T.add(collars);
  return { curve, frame, tOf, rails, collars, railMat, U, sOn, sOff };
}

export function buildHelios(view, v3, M) {
  const W = view.world, sd = W.skyDef;
  if (!sd) return null;
  const T = view.table;
  T.updateMatrixWorld(true);
  const W2 = (p) => T.localToWorld(p.clone());     // lookAt attend des coordonnées monde
  // le rail n'apparaît qu'au-dessus des parois (en bas, la bille roule dans les couloirs d'orbite)
  const sOn = sd.samples.find((q) => q.h > 4.2).s;
  const sOff = [...sd.samples].reverse().find((q) => q.h > 4.6).s;
  const { frame, tOf, rails, railMat, U } = buildRail(view, v3, M, sd, { sOn, sOff });

  // portes solaires : anneaux qui flamboient au passage
  const gates = [];
  const glowMat = (c, o) => new THREE.SpriteMaterial({ map: view.glowTex, color: new THREE.Color(c), transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false });
  const gateGeo = new THREE.TorusGeometry(2.4, 0.17, 8, 40);
  for (let s = sOn + 14; s < sOff - 6; s += 26) {
    if (Math.abs(s - sd.sunS) < 12) continue;
    const f = frame(tOf(s));
    const ring = new THREE.Mesh(gateGeo, M.gold);
    ring.position.copy(f.p); ring.lookAt(W2(f.p.clone().add(f.tan)));
    const halo = new THREE.Sprite(glowMat('#ffc65a', 0.2));
    halo.position.copy(f.p); halo.scale.setScalar(7);
    T.add(ring, halo);
    gates.push({ s, halo, flash: 0 });
  }

  // soleil géant derrière la traversée (face au joueur) : la bille passe devant son cœur
  const sunP = (() => { const f = frame(tOf(sd.sunS)); return f.p; })();
  const sunMat = new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uA: { value: 0.75 } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform float uT, uA; varying vec2 vUv;
      void main(){
        vec2 p = vUv * 2.0 - 1.0; float r = length(p), a = atan(p.y, p.x);
        float core = smoothstep(0.42, 0.0, r);
        float disc = smoothstep(0.47, 0.44, r) * 0.55;
        float rays = pow(0.5 + 0.5 * sin(a * 12.0 + uT * 0.6), 6.0) * smoothstep(1.0, 0.45, r) * smoothstep(0.4, 0.5, r);
        float rays2 = pow(0.5 + 0.5 * sin(a * 7.0 - uT * 0.9 + 1.3), 8.0) * smoothstep(0.95, 0.5, r) * smoothstep(0.42, 0.55, r);
        float corona = exp(-max(r - 0.45, 0.0) * 7.0) * 0.5;
        vec3 c = vec3(1.0, 0.86, 0.5) * core * 1.6 + vec3(1.0, 0.7, 0.25) * (disc + corona) + vec3(1.0, 0.6, 0.18) * (rays + rays2 * 0.7);
        gl_FragColor = vec4(c * uA, 1.0);
      }`,
  });
  const sun = new THREE.Mesh(new THREE.PlaneGeometry(26, 26), sunMat);
  sun.position.copy(sunP).add(v3(0, 4.2, 0).sub(v3(0, 0, 0)));
  sun.renderOrder = -1;
  T.add(sun);
  const sunRing = new THREE.Mesh(new THREE.TorusGeometry(6.2, 0.32, 10, 64), M.gold);
  sunRing.position.copy(sun.position);
  T.add(sunRing);
  const sunGate = new THREE.Mesh(new THREE.TorusGeometry(2.7, 0.22, 8, 40), M.gold);
  { const f = frame(tOf(sd.sunS)); sunGate.position.copy(f.p); sunGate.lookAt(W2(f.p.clone().add(f.tan))); }
  T.add(sunGate);
  const sunHalo = new THREE.Sprite(glowMat('#ffd27a', 0.35));
  sunHalo.position.copy(sun.position); sunHalo.scale.setScalar(34);
  T.add(sunHalo);

  // colonnes de marbre au cœur des spirales, couronnées d'un disque d'or
  const tops = [];
  for (const [cx, cy, top] of [[65, 117, 32.5], [-12, 117, 32]]) {
    const h0 = -8;
    view.column(cx, cy, h0, 1.7, top - h0);
    const crown = new THREE.Mesh(new THREE.SphereGeometry(1.5, 24, 16), M.gold);
    crown.position.copy(v3(cx, cy, top + 1.8));
    const g = new THREE.Sprite(glowMat('#ffcf6a', 0.4));
    g.position.copy(crown.position); g.scale.setScalar(9);
    T.add(crown, g);
    tops.push(g);
  }

  // porte d'Hélios au-dessus de l'orbite droite : brille quand le char est prêt
  const gateP = v3(44.25, 83, 0);
  const arch = new THREE.Mesh(new THREE.TorusGeometry(3.1, 0.3, 10, 40, Math.PI), M.gold);
  arch.position.copy(gateP).add(v3(0, 0, 1.2).sub(v3(0, 0, 0)));
  arch.lookAt(W2(arch.position.clone().add(v3(0, 1, 0).sub(v3(0, 0, 0)))));
  T.add(arch);
  const archSun = new THREE.Sprite(glowMat('#ffcf6a', 0.3));
  archSun.position.copy(gateP).add(v3(0, 0, 4.6).sub(v3(0, 0, 0))); archSun.scale.setScalar(4);
  T.add(archSun);

  const fire = new THREE.Color('#ffb040'), ember = new THREE.Color('#fff0b0'), tmp = new THREE.Vector3();
  let sunFlash = 0, litK = 0;
  return {
    rails, gates, sun, sunMat, sunHalo, railMat, U, tops, arch, archSun,
    flashSun() { sunFlash = 1; },
    flashAll() { for (const g of gates) g.flash = 1; sunFlash = Math.max(sunFlash, 0.6); },
    update(dt, t, ball, lit, ballPos) {
      litK += ((lit ? 1 : 0) - litK) * Math.min(1, dt * 3);
      U.uT.value = t; U.uLit.value = litK * 0.6;
      if (ball && ball.sky.def !== sd) ball = null;
      U.uS.value = ball ? ball.sky.s : U.uS.value > -50 ? U.uS.value + dt * 80 : -100;
      if (U.uS.value > sd.len + 120) U.uS.value = -100;
      sunFlash = Math.max(0, sunFlash - dt * 0.8);
      sunMat.uniforms.uT.value = t;
      sunMat.uniforms.uA.value = 0.55 + litK * 0.25 + sunFlash * 1.4 + 0.05 * Math.sin(t * 2);
      sunHalo.material.opacity = 0.25 + litK * 0.15 + sunFlash * 0.6;
      // caméra tout près (elle suit la bille devant le soleil) : l'astre s'adoucit au lieu d'éblouir
      { const d = sun.getWorldPosition(tmp).distanceTo(view.camera.position), k = Math.max(0.22, Math.min(1, (d - 12) / 55)); sunMat.uniforms.uA.value *= k; sunHalo.material.opacity *= k; }
      sun.lookAt(view.camera.position);
      sunRing.quaternion.copy(sun.quaternion);
      for (const g of gates) {
        if (ball && Math.abs(ball.sky.s - g.s) < 2) g.flash = 1;
        g.flash = Math.max(0, g.flash - dt * 1.5);
        g.halo.material.opacity = 0.15 + litK * 0.12 + g.flash * 0.85;
        g.halo.scale.setScalar(7 + g.flash * 5);
      }
      for (const g of tops) g.material.opacity = 0.3 + 0.15 * Math.sin(t * 1.7) + litK * 0.2;
      archSun.material.opacity = 0.15 + litK * (0.55 + 0.3 * Math.sin(t * 6));
      archSun.scale.setScalar(4 + litK * 2);
      // traînée de feu derrière la bille
      if (ball && ballPos) {
        for (let k = 0; k < 3; k++) {
          tmp.set((Math.random() - 0.5) * 2.5, (Math.random() - 0.2) * 2.5, (Math.random() - 0.5) * 2.5);
          view.emit(ballPos, k ? fire : ember, tmp.clone(), 0.55 + Math.random() * 0.4, -2, 1.4);
        }
      }
    },
  };
}

// Ailes d'Hermès : looping en tire-bouchon hors de la table (côté droit), rail argenté à lueur verte,
// deux grandes ailes de plumes de part et d'autre, qui battent quand la bille passe.
export function buildHermesLoop(view, v3, M) {
  const W = view.world, sd = W.loopDef;
  if (!sd) return null;
  const T = view.table;
  const R = buildRail(view, v3, M, sd, { sOn: 2.5, sOff: sd.len - 2.5, loop: sd.loopS, base: M.chrome, emissive: '#5dffa8', glow: '#45ff9a' });
  const feather = new THREE.MeshStandardMaterial({ color: '#e9e3d4', roughness: 0.6, metalness: 0.05, emissive: new THREE.Color('#5dffa8'), emissiveIntensity: 0.02, side: THREE.DoubleSide });
  const fg = new THREE.SphereGeometry(1, 16, 8); fg.scale(0.55, 1, 0.07); fg.translate(0, 1, 0);
  const center = v3(60, 52, 14.5);
  const wings = [];
  for (const side of [-1, 1]) {
    const root = new THREE.Group();
    root.position.copy(center).add(v3(0, 0, 0).sub(v3(0, 0, 0))).add(new THREE.Vector3(3.4, -1.5, side * 2.2));
    const fan = new THREE.Group();
    // aile : rangée de rémiges qui raccourcissent vers l'arrière, couverture dorée à la base
    for (let k = 0; k < 7; k++) {
      const f = new THREE.Mesh(fg, feather);
      const len = 3.4 - k * 0.32;
      f.scale.set(0.75, len, 1);
      f.rotation.z = -0.35 - k * 0.2;
      f.position.set(k * 0.12, -k * 0.05, k * 0.015);
      fan.add(f);
    }
    for (let k = 0; k < 4; k++) {
      const c = new THREE.Mesh(fg, M.gold);
      c.scale.set(0.6, 1.4 - k * 0.15, 1.2);
      c.rotation.z = -0.5 - k * 0.3;
      c.position.set(0.1 + k * 0.1, 0.2, 0.08);
      fan.add(c);
    }
    fan.scale.setScalar(0.85);
    fan.rotation.y = side < 0 ? Math.PI : 0;     // une aile vers l'avant, l'autre vers l'arrière
    root.add(fan);
    T.add(root);
    wings.push({ root, fan, side });
  }
  const glowMat = (c, o) => new THREE.SpriteMaterial({ map: view.glowTex, color: new THREE.Color(c), transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false });
  const topGlow = new THREE.Sprite(glowMat('#5dffa8', 0.15));
  { const f = R.frame(R.tOf(sd.sunS)); topGlow.position.copy(f.p); }
  topGlow.scale.setScalar(9);
  T.add(topGlow);
  const green = new THREE.Color('#7dffb8'), white = new THREE.Color('#ffffff'), tmp = new THREE.Vector3();
  let litK = 0, flap = 0, flash = 0;
  return {
    rails: R.rails, wings, topGlow, U: R.U,
    flash() { flash = 1; flap = 1; },
    update(dt, t, ball, lit, ballPos) {
      if (ball && ball.sky.def !== sd) ball = null;
      litK += ((lit ? 1 : 0) - litK) * Math.min(1, dt * 3);
      R.U.uT.value = t; R.U.uLit.value = litK * 0.6;
      R.U.uS.value = ball ? ball.sky.s : R.U.uS.value > -50 ? R.U.uS.value + dt * 90 : -100;
      if (R.U.uS.value > sd.len + 120) R.U.uS.value = -100;
      if (ball) flap = Math.min(1, flap + dt * 3);
      flap = Math.max(0, flap - dt * 0.6); flash = Math.max(0, flash - dt * 1.2);
      const beat = Math.sin(t * (3 + flap * 9)) * (0.08 + flap * 0.35) + litK * 0.05 * Math.sin(t * 2);
      for (const w of wings) w.root.rotation.x = w.side * (0.15 + beat);
      feather.emissiveIntensity = 0.02 + litK * (0.08 + 0.06 * Math.sin(t * 5)) + flash * 0.35;
      topGlow.material.opacity = 0.1 + litK * 0.2 + flash * 0.9;
      topGlow.scale.setScalar(9 + flash * 8);
      if (ball && ballPos) for (let k = 0; k < 2; k++) {
        tmp.set((Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2);
        view.emit(ballPos, k ? green : white, tmp.clone(), 0.5 + Math.random() * 0.3, 0, 1.6);
      }
    },
  };
}
