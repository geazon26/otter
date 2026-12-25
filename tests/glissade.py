import asyncio,sys
from boot import *
W,H=(int(sys.argv[1]),int(sys.argv[2])) if len(sys.argv)>2 else (390,720)
async def main():
    async with async_playwright() as p:
        b,pg,errs = await boot(p,W,H,True)
        ev=pg.evaluate
        await pg.add_style_tag(content='*{backdrop-filter:none!important}')
        await ev("""()=>{const g=__game; window.R=g.renderer.render; g.renderer.render=()=>{}; g.start(null); g.endTuto(); window.step=n=>{for(let i=0;i<n;i++)g.frame(.05)};
          window.open_=()=>{ for(let r=0;r<80;r+=4) for(let a=0;a<6.28;a+=.5){ const x=45+Math.sin(a)*r, z=45+Math.cos(a)*r; let ok=true; for(let d=0;d<=20;d+=1) if(g.heightAt(x+d,z)<0||Math.abs(g.heightAt(x+d,z)-g.heightAt(x,z))>1) {ok=false;break} if(ok) return [x,z] } return [45,45] } }""")
        async def shot(name):
            await ev("()=>{const g=__game; g.renderer.render=R; g.frame(.001); g.renderer.render=()=>{}}")
            await pg.screenshot(path=str(SHOTS/f'{name}.png'),timeout=120000)
        r=await ev("""()=>{const g=__game,P=g.player; const [x,z]=open_(); P.pos.set(x,g.heightAt(x,z),z); P.yaw=Math.PI/2; P.mode='land'; g.cam.yaw=0; g.cam.pitch=.22; g.cam.dist=7; step(20); g.cam.yaw=0; g.cam.idle=0; return [x,z]}""")
        print('depart',r); await shot('gl0')
        await pg.dispatch_event('#bSlide','pointerdown',{'pointerId':1}) if False else await ev("()=>{__game.startSlide(); __game.cam.idle=0; step(8)}")
        await shot('gl1')
        print(await ev("""()=>{const g=__game,P=g.player,x0=P.pos.x; const cd=P.slideCool; g.startSlide(); const again=P.slideCool; step(26); const b=document.getElementById('bSlide'); return {recharge:+cd.toFixed(2), pasDeRelance: again===cd, fini: !(P.slideT>0), vitesse:+P.speed.toFixed(1), bouton:b.textContent.trim()}}"""))
        await shot('gl2')
        print(await ev("""()=>{const g=__game,P=g.player; step(120); const [x,z]=open_(); P.pos.set(x,g.heightAt(x,z),z); P.yaw=Math.PI/2; P.speed=0; step(3); const a=P.pos.x; g.startSlide(); step(30); return {distance:+(P.pos.x-a).toFixed(1), bouton:document.getElementById('bSlide').textContent.trim()}}"""))
        print(await ev("""()=>{const g=__game,P=g.player; step(120); P.pos.set(g.POND.x,-.07,g.POND.z); P.mode='surface'; step(10); const a=P.pos.clone(); g.startSlide(); step(30); const d=Math.hypot(P.pos.x-a.x,P.pos.z-a.z); return {eau:+d.toFixed(1), mode:P.mode}}"""))
        print([e for e in errs if 'GL Driver' not in e and 'ERR_FAILED' not in e][:5])
        await b.close()
asyncio.run(main())
