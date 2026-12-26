# Joue toutes les missions d'un monde : python3 tests/mondes.py neige|mangrove|ciel [shots]
import asyncio, sys, os
sys.path.insert(0, os.path.dirname(__file__)); os.environ['PAGE'] = 'mondes/index.html'
import boot as B
from playwright.async_api import async_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BOT = r'''
window.__step = (s) => { for (let t = 0; t < s; t += .05) __game.frame(.05); };
window.__tp = (x, z, y) => { const g = __game, P = g.player; P.fly = null; P.vy = 0; P.speed = 0; P.slideT = 0; P.pos.set(x, y ?? Math.max(g.groundAt(x, z), -.07), z); P.mode = y !== undefined && y < -.3 ? 'water' : 'land'; g.comps.forEach(g.resetComp); };
window.__choose = re => { const b = [...document.querySelectorAll('#dlgChoices button')].find(b => re.test(b.textContent)); if (b) b.click(); return !!b; };
window.__quest = async () => {
  const g = __game, G = g.G, q = g.curQuest(), P = g.player, log = [];
  const talk = (id) => { const n = g.NPCS[id]; __tp(n.pos.x + 1.6, n.pos.z + 1.6, n.pos.y); __step(.3); g.openDialog(n); };
  if (!G.active) { talk(q.g); __step(.2); for (let i = 0; i < 8 && !__choose(/J.accepte/); i++) if (!__choose(/Continuer|D.accord/)) break; g.closeDialog(); __step(1); if (!G.active) g.acceptQuest(); g.closeDialog(); }
  const start = G.qi; __step(.5);
  if (q.type === 'slide') for (const [x, z] of q.piles) { __tp(x, z + 2); P.yaw = Math.PI; P.slideCool = 0; g.startSlide(); __step(1.6); }
  else if (q.type === 'need' || q.need) {
    for (let n = 0; n < 40 && G.active && G.qi === start && Object.entries(q.need).some(([k, v]) => (G.bag[k] || 0) < v); n++) {
      const it = g.items.find(i => (G.bag[i.kind] || 0) < (q.need[i.kind] || 0));
      if (it) { __tp(it.x, it.z + .8, it.fly || it.float ? it.y0 - .5 : undefined); __step(.3); const c = g.context(); log.push(c ? c.label : 'rien près de ' + it.kind + ' ' + it.x + ',' + it.z); g.doAction(); __step(5); if (g.items.includes(it)) { log.push('non ramassé ' + it.kind); g.collect(it); } }
      else { const f = g.prey.find(f => f.alive && (G.bag[f.type] || 0) < (q.need[f.type] || 0)); if (!f) { log.push('introuvable ' + Object.keys(q.need)); break; }
        __tp(f.pos.x, f.pos.z - 1.6, f.fish ? f.pos.y : undefined); P.yaw = 0; __step(.05); const c = g.context(); log.push(c ? c.label : 'pas de prise'); g.doAction(); __step(2.5); if (f.alive && n > 6) { log.push('pêche forcée'); g.take(f); } }
    }
  }
  else if (q.type === 'race') { for (let i = 0; i < q.rings.length; i++) { const [x, z, y] = q.rings[i]; __tp(x, z, y === undefined ? undefined : y - 1); __step(.15); } __step(1); }
  else if (q.type === 'simon') { __tp(q.stones.at[0], q.stones.at[1]); for (let n = 0; n < 4000 && G.qi === start && g.simon; n++) { __step(.1); const s = g.simon; if (s && !s.playing && s.wait <= 0) g.touchStone(g.stones[s.seq[s.at]]); if (s && s.step >= 1e9) break; } await new Promise(r => setTimeout(r, 1200)); }
  else if (q.type === 'herd') { __herd(q, log); log.push(g.flock.map(f => [f.follow, f.home, Math.round(f.m.position.x), Math.round(f.m.position.y), Math.round(f.m.position.z)].join(' '))); await new Promise(r => setTimeout(r, 1200)); }
  else if (q.type === 'sneak') { let x = q.zone.x, z = q.zone.z + q.zone.r + 1; __tp(x, z); __step(.2); for (let i = 0; i < 300 && G.qi === start && G.prog < 1; i++) { const dx = q.at.x - P.pos.x, dz = q.at.z - P.pos.z, d = Math.hypot(dx, dz); P.pos.x += dx / d * .2; P.pos.z += dz / d * .2; P.pos.y = g.groundAt(P.pos.x, P.pos.z); P.speed = 0; __step(.05); } }
  else if (q.type === 'reach') { __tp(q.at.x, q.at.z, q.at.y); __step(1); }
  else if (q.type === 'hop') { __tp(q.at.x, q.at.z, q.at.y); __step(.3); g.doAction(); for (let i = 0; i < 600 && g.hop; i++) { __step(.1); if (g.hop && g.hop.go > 0) g.hopPress(); } __step(1); }
  else if (q.type === 'finale') { __tp(q.at.x, q.at.z + 2, q.at.y); __step(.3); const c = g.context(); log.push(c ? c.label : 'pas de final ici'); g.doAction(); for (let i = 0; i < 14 && G.cine; i++) { __step(1.2); g.cineNext(); } log.push(document.querySelector('#cineEnd h2').textContent); if (G.cine) g.endCine(); __step(1); await new Promise(r => setTimeout(r, 800)); g.closePanel(); }
  __step(1); await new Promise(r => setTimeout(r, 1000)); g.closeDialog(); __step(.3);
  if (G.qi === start && G.active) {
    const c = g.context(); if (g.curQuest() === q) { talk(q.to || q.g); __step(.2); if (!__choose(/Voil/)) { log.push('pas de bouton Voilà'); } await new Promise(r => setTimeout(r, 60)); for (let i = 0; i < 8; i++) if (__choose(/Merci/) || !__choose(/Continuer/)) break; g.closeDialog(); }
  }
  g.closeDialog(); __step(.5);
  return { i: start, t: q.t, type: q.type || 'need', ok: G.qi > start, qi: G.qi, prog: G.prog, log };
};
window.__herd = (q, log) => { const g = __game, start = g.G.qi; for (let n = 0; n < 8 && g.G.qi === start && g.flock.length; n++) { for (const f of g.flock) if (!f.home && !f.follow) { __tp(f.m.position.x + 1, f.m.position.z + 1); __step(.3); } __tp(q.pen.x, q.pen.z); __step(4); } };
'''
async def main():
    w = sys.argv[1]; shots = len(sys.argv) > 2
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 720}, has_touch=True, is_mobile=True)
        pg = await ctx.new_page(); errs = []
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'ERR_FAILED' not in m.text else None)
        pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e.stack)))
        async def r(route):
            u = route.request.url
            if 'three.module' in u: await route.fulfill(path=B.THREE, content_type='text/javascript', headers={'access-control-allow-origin': '*'})
            elif u.startswith('file:'): await route.continue_()
            else: await route.abort()
        await pg.route('**/*', r); await pg.add_init_script('window.__hold=true')
        await pg.goto('file://' + ROOT + '/mondes/index.html?m=' + w)
        await pg.wait_for_function('window.__game', timeout=120000)
        await pg.evaluate('window.__real=__game.renderer.render.bind(__game.renderer); __game.renderer.render=()=>{}; __game.start(false); __game.closeDialog()')
        await pg.evaluate(BOT)
        n = await pg.evaluate('__game.W.quests.length')
        for k in range(n):
            res = await pg.evaluate('__quest()')
            print(res['i'], res['t'], res['type'], 'OK' if res['ok'] else 'ÉCHEC prog=%s' % res['prog'], '' if res['ok'] and not shots else res['log'][-6:], flush=True)
            if shots:
                await pg.evaluate('__game.renderer.render=__real; __game.frame(.02); __game.frame(.02)')
                await pg.screenshot(path=f'{ROOT}/tests/shots/q_{w}_{k}.png')
                await pg.evaluate('__game.renderer.render=()=>{}')
            if not res['ok']: break
            if errs: break
        print('fin', await pg.evaluate('({qi:__game.G.qi, fin:__game.G.fin, save:localStorage.getItem("loutres-mondes")})'))
        for e in errs[:6]: print(e[:800])
        await b.close()
asyncio.run(main())
