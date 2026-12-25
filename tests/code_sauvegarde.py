import asyncio,sys
from boot import *
async def main():
    async with async_playwright() as p:
        w,h=int(sys.argv[1]),int(sys.argv[2])
        b,pg,errs = await boot(p,w,h,True)
        await pg.add_style_tag(content='*{backdrop-filter:none!important;transition:none!important;animation:none!important}')
        ev=pg.evaluate
        # progression puis code
        await ev("()=>{const g=__game; window.R0=g.renderer.render; g.renderer.render=()=>{}; g.start(null); g.G.qi=5; g.G.done=5; g.G.bag={carpe:2}; g.G.azur=true; g.player.pos.set(20,1,30); g.frame(.05)}")
        await ev("()=>document.querySelector('#menuBtn, #btnMenu')?.click()")
        await ev("()=>[...document.querySelectorAll('button')].find(b=>b.textContent.includes('☰')).click()")
        await ev("()=>[...document.querySelectorAll('#panelBox button')].find(b=>b.textContent.includes('sauvegarde')).click()")
        code=await ev("()=>document.querySelector('#panelBox textarea').value")
        await ev("()=>{__game.renderer.render=R0; __game.frame(.01); __game.renderer.render=()=>{}}")
        await pg.screenshot(path=str(SHOTS/f'sv1_{w}.png'),timeout=120000)
        print('code',len(code),code[:30])
        # rechargement : la partie doit être proposée
        await pg.reload(); await pg.wait_for_function("window.__game && !document.getElementById('btnNew').disabled",timeout=120000)
        print('reprendre apres rechargement', await pg.is_visible('#btnContinue'), await ev("()=>JSON.parse(localStorage.getItem('loutres-v1')).qi"))
        # appareil neuf
        await ev("()=>{localStorage.clear(); window.__noSave=1}")
        await pg.add_init_script("if(!sessionStorage.x){sessionStorage.x=1; localStorage.clear()}")
        await pg.reload(); await pg.wait_for_function("window.__game && !document.getElementById('btnNew').disabled",timeout=120000)
        await pg.add_style_tag(content='*{backdrop-filter:none!important;transition:none!important;animation:none!important}')
        print('appareil neuf: reprendre', await pg.is_visible('#btnContinue'))
        await pg.screenshot(path=str(SHOTS/f'sv2_{w}.png'),timeout=120000)
        await pg.click('#btnCode',timeout=120000,force=True); await pg.fill('#codeIn','n’importe quoi',timeout=120000); await pg.click('#btnLoad',timeout=120000,force=True)
        print('mauvais code:', await pg.inner_text('#codeMsg'))
        # code coupé par des retours à la ligne, au milieu d'un message
        messy='Voici ma partie : '+'\n'.join(code[i:i+40] for i in range(0,len(code),40))
        await pg.fill('#codeIn',messy,timeout=120000)
        await pg.screenshot(path=str(SHOTS/f'sv3_{w}.png'),timeout=120000)
        await ev("()=>{__game.renderer.render=()=>{}}")
        await ev("()=>document.getElementById('btnLoad').click()")
        print(await ev("()=>{const g=__game; return {started:g.G.started,qi:g.G.qi,bag:g.G.bag,azur:g.G.azur,x:Math.round(g.player.pos.x),z:Math.round(g.player.pos.z),saved:JSON.parse(localStorage.getItem('loutres-v1')).qi}}"))
        print([e for e in errs if 'GL Driver' not in e and 'ERR_FAILED' not in e][:5])
        await b.close()
asyncio.run(main())
