/* pilote automatique des jeux, pour les tests */
window.__lance = k => { const g = __game; g.closeDialog(); g.startJeu(g.W.quests[k], true); [...document.querySelectorAll('#jeuCard button')].find(b => /parti/.test(b.textContent))?.click(); };
window.__ferme = () => { __game.quitJeu(); __game.frame(.05); };
window.__joue = s => {
  const g = __game, key = (code, down) => dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code }));
  for (let t = 0; t < s; t += .05) {
    const J = g.jeu; if (!J || J.state !== 'play') break;
    pilote(J, key); g.frame(.05);
  }
  const J = g.jeu;
  return { fini: !J || J.state === 'end', t: J && +J.t.toFixed(1), titre: document.querySelector('#jeuCard h3')?.textContent, texte: J?.state === 'end' ? document.querySelector('#jeuCard p').textContent : document.querySelector('#jeuTop span').textContent };
};
function steer(key, x, y) {
  for (const [c, on] of [['ArrowRight', x > .15], ['ArrowLeft', x < -.15], ['ArrowUp', y > .15], ['ArrowDown', y < -.15]]) key(c, on);
}
function pilote(J, key) {
  const g = __game, kind = J.q.jeu;
  if (kind === 'piste') {
    const P = J.input, lanes = [-6, -4.8, -2.4, 0, 2.4, 4.8, 6];
    const cost = u => J.obst.reduce((c, o) => { const d = o.s - P.s; return c + (d > -1 && d < 17 && o.kind !== 'log' && Math.abs(o.u - u) < o.w + .5 && o.m.visible ? 30 - d : 0); }, 0)
      - J.flakes.reduce((c, f) => { const d = f.s - P.s; return c + (!f.got && d > 0 && d < 15 && Math.abs(f.u - u) < 1.4 ? .7 : 0); }, 0)
      - J.kids.reduce((c, k) => { const d = k.s - P.s; return c + (!k.got && d > -1 && d < 30 && Math.abs(k.u - u) < 1.8 ? 8 : 0); }, 0) + Math.abs(u - P.u) * .12;
    P.tu = lanes.reduce((a, b) => cost(b) < cost(a) ? b : a);
    if (J.obst.some(o => o.kind === 'log' && o.s - P.s > 0 && o.s - P.s < 4 && Math.abs(o.u - P.u) < 2.6)) J.act();
  } else if (kind === 'arene' && J.q.o.mode === 'bonhomme') {
    const b = J.ball(), me = J.me; if (!b) return steer(key, 0, 0);
    const p = b.position, big = J.radius() >= J.need() - .03, S = J.spot, C = J.C;
    let aim = S;
    if (!big) { const a = Math.atan2(p.x - C.x, p.z - C.z) + .9; aim = { x: C.x + Math.sin(a) * 9, z: C.z + Math.cos(a) * 9 }; if (Math.hypot(p.x - C.x, p.z - C.z) > 12) aim = C; }
    let dx = aim.x - p.x, dz = aim.z - p.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    let tx = p.x - dx * (J.radius() + 1), tz = p.z - dz * (J.radius() + 1);
    const along = (me.x - p.x) * dx + (me.z - p.z) * dz, side = (me.x - p.x) * -dz + (me.z - p.z) * dx;
    if (along < -.3 && Math.abs(side) < .8) { tx = p.x + dx; tz = p.z + dz; }
    else if (along > -J.radius()) { const k = side >= 0 ? 1 : -1; tx = p.x - dx * 1.5 - dz * k * (J.radius() + 2.2); tz = p.z - dz * 1.5 + dx * k * (J.radius() + 2.2); }
    const ex = tx - me.x, ez = tz - me.z, el_ = Math.hypot(ex, ez) || 1;
    steer(key, ex / el_, -ez / el_);
  } else if (kind === 'arene') {
    const me = J.me, red = J.balls.filter(b => !b.mine && Math.hypot(b.to.x - me.x, b.to.z - me.z) < 2);
    if (red.length) { const b = red[0]; let dx = me.x - b.to.x, dz = me.z - b.to.z; if (Math.hypot(dx, dz) < .3) { dx = J.C.x - me.x; dz = 1; } const l = Math.hypot(dx, dz); steer(key, dx / l, -dz / l); }
    else steer(key, 0, 0);
    J.act();
  } else if (kind === 'jet') {
    const list = J.targets.filter(t => !t.shield?.() && !J.skip?.(t) && t.m.visible && (t.age === undefined || (t.age > .25 && t.age < t.life - .3)) && !(t.q && t.q.left > 3));
    if (J.q.o.mode === 'crabes') list.sort((a, b) => b.m.position.z - a.m.position.z);
    const t = list[0];
    J.waterLow = J.waterLow ?? false;
    const gauge = parseFloat(document.querySelector('#jeuEau s').style.width);
    if (gauge < 8) J.waterLow = true; if (gauge > 45) J.waterLow = false;
    if (J.q.o.mode === 'lanternes') { /* un petit jet par lanterne */
      J.sent ??= new Map(); if (J.holding) { J.holding = false; J.tap(null); return; }
      const n = J.targets.filter(t => t.q.left < 4 && J.t - (J.sent.get(t) ?? -9) > 1.1)[0]; if (n) { J.sent.set(n, J.t); J.holding = true; J.tap(...J.screen(n)); }
      return;
    }
    if (t && !J.waterLow) J.tap(...J.screen(t)); else J.tap(null);
  } else {
    const P = J.P, T = J.next?.(); if (!T) return steer(key, 0, 0);
    const want = Math.atan2(T.x - P.p.x, T.z - P.p.z), d = Math.atan2(Math.sin(want - P.yaw), Math.cos(want - P.yaw)), flat = Math.hypot(T.x - P.p.x, T.z - P.p.z);
    steer(key, clamp_(-d * 2.2), clamp_((T.y - P.p.y) / 3));
    if (Math.abs(d) < .25 && flat > 14) J.act();
  }
}
const clamp_ = v => Math.max(-1, Math.min(1, v));
