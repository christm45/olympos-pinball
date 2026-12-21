import { buildTable } from '../src/table.js';
import { World } from '../src/physics.js';
const T = buildTable(); const dt = 1/240;
const w = new World(T); const f = w.flippers[0];
f.pressed=true; const b = w.addBall(18, 22);
for (let t=0;t<1.5;t+=dt) w.step(dt);
console.log('berceau', b.x.toFixed(2), b.y.toFixed(2), b.speed.toFixed(1));
f.pressed=false;
for (let t=0;t<0.6;t+=dt){ w.step(dt); if (Math.round(t*240)%12==0) console.log(t.toFixed(3), b.x.toFixed(2), b.y.toFixed(2), b.vx.toFixed(0), b.vy.toFixed(0), 'a', f.a.toFixed(2)); }
