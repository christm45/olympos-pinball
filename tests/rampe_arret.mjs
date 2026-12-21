// Bille arrêtée sur une rampe (vu sur téléphone le 2026-12-21 : rampe droite, s 36,7, vitesse 0,01, sommet passé ;
// le frottement compensait juste la pente et la bille avançait de 0,02 par seconde pour toujours).
// Chaque rampe, à chaque position, posée à vitesse nulle, sommet passé ou en redescente, doit ressortir en moins de 6 s.
globalThis.localStorage = { getItem: () => null, setItem: () => {} };
const { buildTable } = await import('../src/table.js');
const { World } = await import('../src/physics.js');
const T = buildTable();
const dt = 1 / 120;
let fails = 0, cas = 0;
const w0 = new World(T);
for (const rd of w0.rampDefs) {
  for (let s = 1; s < rd.len - 0.5; s += 1.5) {
    for (const [dir, top] of [[1, true], [-1, true], [-1, false]]) {
      const w = new World(T);
      w.balls.length = 0;
      const b = w.addBall(10, 50);
      const def = w.rampDefs.find((r) => r.id === rd.id);
      b.state = 'ramp'; b.ramp = { def, s, v: 0, dir, top };
      let t = 0;
      for (; t < 6 && b.state === 'ramp'; t += dt) w.step(dt);
      cas++;
      if (b.state === 'ramp') { fails++; if (fails <= 10) console.log(`BLOQUÉE ${rd.id} s=${s.toFixed(1)} dir ${dir} sommet ${top} → s ${b.ramp.s.toFixed(2)} v ${b.ramp.v.toFixed(3)}`); }
    }
  }
}
console.log(fails ? `${fails}/${cas} billes bloquées sur une rampe` : `rampes OK (${cas} départs à l'arrêt, toutes ressorties)`);
process.exit(fails ? 1 : 0);
