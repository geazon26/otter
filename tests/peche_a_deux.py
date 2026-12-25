import asyncio,sys
from boot import *
W,H=(int(sys.argv[1]),int(sys.argv[2])) if len(sys.argv)>2 else (390,720)
async def main():
    async with async_playwright() as p:
        b,pg,errs = await boot(p,W,H,True)
        ev=pg.evaluate
        await pg.add_style_tag(content='*{backdrop-filter:none!important}')
        await ev("()=>{const g=__game; window.R=g.renderer.render; g.renderer.render=()=>{}; g.start(null); g.endTuto?.(); g.G.qi=1; g.G.done=1; g.G.active=true; g.G.azur=true; window.step=(n)=>{for(let i=0;i<n;i++) g.frame(.05)}}")
        async def shot(name):
            await ev("()=>{const g=__game; g.renderer.render=R; g.frame(.001); g.renderer.render=()=>{}}")
            await pg.screenshot(path=str(SHOTS/f'{name}.png'),timeout=120000)
        r=await ev("""()=>{const g=__game,P=g.player; const t=g.NPCS; step(20); P.pos.set(g.A.home.x, -.07, g.A.home.z); const h=g.A.home; 
          /* mettre la loutre à l'eau près d'Azur */ const fs=window.__fish; return {home:[h.x,h.z]}}""")
        r=await ev("""()=>{const g=__game,P=g.player,h=g.A.home; for(let d=0; d<20; d+=.5){ for(let a=0;a<6.28;a+=.3){ const x=h.x+Math.sin(a)*d, z=h.z+Math.cos(a)*d; P.pos.set(x,-.07,z); P.mode='surface'; step(1); if(P.mode==='surface') {d=99; break;} } } for(let i=0;i<200;i++){ step(1); const c=g.azurContext(); if(c?.duo) break; const t=g.A.target; if(t && Math.hypot(t.pos.x-P.pos.x,t.pos.z-P.pos.z)>8){ P.pos.set(t.pos.x+3,-.07,t.pos.z); P.mode='surface'; } } const c=g.azurContext(); return {label:c?.label, mode:P.mode, prompt:document.getElementById('prompt').textContent}}""")
        print(r)
        await shot('duo0')
        await ev("()=>{__game.startDuo(); step(16)}"); await shot('duo1')
        info=await ev("()=>{const g=__game; let n=0; while(g.G.cine?.phase!=='leap' && n++<200) step(1); const c=g.G.cine; const T=1.75; step(Math.round((c.uc*T-.22)/.05)-4); return [c.phase,c.pt,c.uc]}")
        print(info); await shot('duo2')
        await ev("()=>{step(4); __game.duoTap(); step(4)}"); await shot('duo3')
        await ev("()=>{step(6)}"); await shot('duo4')
        res=await ev("""()=>{const g=__game; let guard=0; const log=[]; while(g.G.cine?.type==='duo' && guard++<3000){ const c=g.G.cine; if(c.phase==='leap' && c.tap===null){ const T=Math.min(2.2,[1.75,1.6,1.45,1.35][Math.min(c.round,3)]+c.miss*.22); if(c.pt>=c.uc*T-.22-.03) { g.duoTap(); log.push(['tap',+c.pt.toFixed(2),g.G.bag.gardon]); } } step(1); } return {log, bag:g.G.bag.gardon, cine:g.G.cine?.type, guard}}""")
        print(res)
        await ev("()=>{step(30)}"); await shot('duo5')
        end=await ev("()=>{const g=__game; let n=0; while(g.G.cine && n++<10){ g.cineNext(); step(20);} return {cine:!!g.G.cine, qi:g.G.qi, bag:g.G.bag, hud:!document.getElementById('hud').classList.contains('hidden')}}")
        print(end)
        print([e for e in errs if 'GL Driver' not in e and 'ERR_FAILED' not in e][:5])
        await b.close()
asyncio.run(main())
