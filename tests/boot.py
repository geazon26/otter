import asyncio, os, pathlib, sys, time, json
from playwright.async_api import async_playwright
ROOT=pathlib.Path(__file__).resolve().parent.parent
THREE=os.environ.get('THREE_JS', str(ROOT/'node_modules/three/build/three.module.min.js'))
SHOTS=ROOT/'tests/shots'; SHOTS.mkdir(exist_ok=True)
async def boot(p, w=1100, h=680, mobile=False):
    b = await p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    ctx = await b.new_context(viewport={'width':w,'height':h}, has_touch=mobile, is_mobile=mobile, device_scale_factor=1)
    pg = await ctx.new_page(); errs=[]
    pg.on('console', lambda m: errs.append(m.type+': '+m.text) if m.type in('error','warning') else None)
    pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)+' '+str(e.stack)))
    async def r(route):
        u=route.request.url
        if 'three.module' in u: await route.fulfill(path=THREE, content_type='text/javascript', headers={'access-control-allow-origin':'*'})
        elif u.startswith('file:'): await route.continue_()
        else: await route.abort()
    await pg.route('**/*', r)
    await pg.add_init_script('window.__hold=true')
    t=time.time()
    await pg.goto((ROOT/os.environ.get('PAGE','index.html')).as_uri())
    try:
        await pg.wait_for_function('window.__game', timeout=120000)
    except Exception as e:
        print('NO GAME', errs); raise
    print('boot', time.time()-t)
    return b, pg, errs
