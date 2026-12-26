import asyncio,sys
from boot import *
W,H=(int(sys.argv[1]),int(sys.argv[2])) if len(sys.argv)>2 else (390,720)
async def main():
    async with async_playwright() as p:
        b,pg,errs = await boot(p,W,H,True)
        ev=pg.evaluate
        await pg.add_style_tag(content='*{backdrop-filter:none!important}')
        await ev("()=>{const g=__game; window.R=g.renderer.render; g.renderer.render=()=>{}; g.start(null); g.endTuto(); g.G.qi=1; g.G.done=1; g.G.active=true; g.G.azur=true; window.step=n=>{for(let i=0;i<n;i++) g.frame(.05)}}")
        async def shot(name):
            await ev("()=>{const g=__game; g.renderer.render=R; g.frame(.001); g.renderer.render=()=>{}}")
            await pg.screenshot(path=str(SHOTS/f'{name}.png'),timeout=120000)
        btn="()=>{const b=document.getElementById('duoHop'); return [b.dataset.s,b.textContent]}"
        r=await ev("""()=>{const g=__game,P=g.player; for(let i=0;i<300;i++){ const t=g.A.target; if(t){ P.pos.set(t.pos.x+5,-.07,t.pos.z); if(g.heightAt(P.pos.x,P.pos.z)>-.7) P.pos.copy(t.pos).setY(-.07); P.mode='surface'; } step(1); if(g.azurContext()?.duo) break; } return {depuisEau:g.azurContext()?.label}}""")
        print(r)
        # depuis la berge : la première terre ferme à moins de 16 m du banc
        print(await ev("""()=>{const g=__game,P=g.player,t=g.A.target; for(let d=2;d<15.5;d+=.25) for(let a=0;a<6.28;a+=.2){ const x=t.pos.x+Math.sin(a)*d, z=t.pos.z+Math.cos(a)*d, h=g.heightAt(x,z); if(h>0&&h<1.5){ P.pos.set(x,h,z); P.mode='land'; return {depuisBerge:g.azurContext()?.label??null, dist:+d.toFixed(1)} } } return 'banc loin des berges'}"""))
        await ev("()=>{__game.startDuo(); step(10)}"); await shot('duo1'); print('envol',await ev(btn))
        # appui trop tôt : sans conséquence
        print(await ev("""()=>{const g=__game; let n=0; while(g.G.cine.phase!=='leap'&&n++<200) step(1); step(2); g.duoTap(); const c=g.G.cine; return {tropTot:c.tap===null&&!c.lost}}"""))
        await shot('duo2')
        print(await ev("""()=>{const g=__game,c=g.G.cine; let n=0; while(document.getElementById('duoHop').dataset.s!=='go'&&n++<100) step(1); let go=0; while(document.getElementById('duoHop').dataset.s==='go'&&go<100){step(1); go++} return {vertPendant:+(go*.05).toFixed(2)+' s', rate:c.lost}}"""))
        print(await ev("""()=>{const g=__game; let n=0; while(document.getElementById('duoHop').dataset.s!=='go'&&n++<200) step(1); step(3); return document.getElementById('duoHop').textContent}"""))
        await shot('duo3')
        await ev("()=>{__game.duoTap(); step(5)}"); await shot('duo4')
        # la suite : appui au début, au milieu puis à la fin du vert
        res=await ev("""()=>{const g=__game; let guard=0, wait=0, k=0; const log=[]; while(g.G.cine?.type==='duo'&&guard++<2000){ const c=g.G.cine, vert=document.getElementById('duoHop').dataset.s==='go'; if(vert&&c.tap===null){ if(wait++>=[0,12,24][k%3]){ g.duoTap(); log.push(['appui après',+((wait-1)*.05).toFixed(2),g.G.bag.gardon]); k++; wait=0; } } step(1); } return {log, bag:g.G.bag.gardon, cine:g.G.cine?.type, secondes:+(guard*.05).toFixed(1)}}""")
        print(res)
        end=await ev("()=>{const g=__game; let n=0; while(g.G.cine && n++<10){ g.cineNext(); step(20);} return {cine:!!g.G.cine, qi:g.G.qi, hud:!document.getElementById('hud').classList.contains('hidden')}}")
        print(end)
        print([e for e in errs if 'GL Driver' not in e and 'ERR_FAILED' not in e][:5])
        await b.close()
asyncio.run(main())
