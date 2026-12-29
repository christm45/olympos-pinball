// Tirages reproductibles des bancs (mulberry32). L'ancienne formule « graine × 1103515245 » dépassait la précision
// des nombres et retombait dans des cycles de 220 tirages : le robot pouvait garder un flipper levé sans fin.
export const hasard = (graine) => { let s = (graine * 2654435761) >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
