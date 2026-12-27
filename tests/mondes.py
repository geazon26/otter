# Joue toutes les missions d'un monde : python3 tests/mondes.py neige|mangrove|ciel [shots]
import asyncio, sys, os
sys.path.insert(0, os.path.dirname(__file__)); os.environ['PAGE'] = 'mondes/index.html'
import boot as B
from playwright.async_api import async_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BOT = r'''
window.__step = s => { for (let t = 0; t < s; t += .05) __game.frame(.05); };
window.__tp = (x, z, y) => { const g = __game, P = g.player; P.fly = null; P.vy = 0; P.speed = 0; P.slideT = 0; P.pos.set(x, y ?? Math.max(g.groundAt(x, z), -.07), z); P.mode = 'land'; g.comps.forEach(g.resetComp); };
window.__choose = re => { const b = [...document.querySelectorAll('#dlgChoices button')].find(b => re.test(b.textContent)); if (b) b.click(); return !!b; };
window.__btn = re => { const b = [...document.querySelectorAll('#jeuCard button')].find(b => re.test(b.textContent)); if (b) b.click(); return !!b; };
window.__talk = id => { const g = __game, n = g.NPCS[id]; __tp(n.pos.x + 1.6, n.pos.z + 1.6, n.y === undefined ? undefined : n.pos.y); __step(.3); g.openDialog(n); };
window.__wait = ms => new Promise(r => setTimeout(r, ms));
window.__quest = async () => {
  const g = __game, G = g.G, q = g.curQuest(), log = [], start = G.qi;
  if (q.type === 'jeu') {
    __talk(q.g); __step(.2);
    for (let i = 0; i < 10 && !__choose(/parti|Jouer/); i++) __choose(/Continuer/);
    if (!g.jeu) return { i: start, t: q.t, ok: false, log: ['le jeu ne démarre pas'] };
    __btn(/parti/);
    for (let part = 0; part < 60 && g.jeu && g.jeu.state === 'play'; part++) { __joue(3); await __wait(1); }
    log.push(document.querySelector('#jeuCard p')?.textContent); __btn(/Continuer/); __step(1); await __wait(1100); g.closeDialog(); __step(.5);
  } else if (q.type === 'finale') {
    __tp(q.at.x, q.at.z + 2, q.at.y); __step(.3); const c = g.context(); log.push(c ? c.label : 'pas de final ici'); g.doAction();
    for (let i = 0; i < 16 && G.cine; i++) { __step(1.2); g.cineNext(); }
    log.push(document.querySelector('#cineEnd h2').textContent); if (G.cine) g.endCine(); __step(1); await __wait(900); g.closePanel();
  }
  g.closeDialog(); __step(.5);
  return { i: start, t: q.t, ok: G.qi > start, qi: G.qi, log };
};
/* rencontre une cousine et répond à sa devinette (une erreur d'abord) */
window.__cousine = async id => {
  const d = window.__COUS[id]; __talk('c_' + id);
  const wait = async re => { for (let i = 0; i < 40; i++) { __step(.5); if (__choose(re)) return true; await __wait(5); } return false; };
  for (let i = 0; i < 3; i++) await wait(/^Continuer/);
  await wait(/devinette/);
  const wrong = await wait(new RegExp('^' + d.quiz[2].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$'));
  const good = await wait(new RegExp('^' + d.quiz[1].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$'));
  __game.closeDialog(); __step(.3);
  return wrong && good && !!JSON.parse(localStorage.getItem('loutres-mondes')).carnet?.[id];
};
0;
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
        await pg.evaluate(BOT); await pg.evaluate(open(ROOT + '/tests/pilote.js').read())
        cous = await pg.evaluate('(async () => { window.__COUS = __game.COUSINES; const o = []; for (const k of Object.keys(__game.NPCS).filter(k => k.startsWith("c_"))) o.push([k.slice(2), await __cousine(k.slice(2))]); return o; })()')
        print('cousines', cous, flush=True)
        n = await pg.evaluate('__game.W.quests.length')
        for k in range(n):
            res = await pg.evaluate('__quest()')
            print(res['i'], res['t'], 'OK' if res['ok'] else 'ÉCHEC', res['log'], flush=True)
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
