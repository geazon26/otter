import asyncio,sys
from boot import *
JS='''()=>{const g=__game, log=[]; g.renderer.render=()=>{}; const step=n=>{for(let i=0;i<n;i++)g.frame(.05)};
 g.start({v:1,qi:14,active:true,prog:0,bag:{gardon:2},tod:.5,done:14,x:41,z:45,food:80,energy:80});
 step(5); log.push('ancienne sauvegarde -> '+g.curQuest().t+' qi='+g.G.qi+' active='+g.G.active);
 localStorage.removeItem('loutres-v1'); g.G.qi=3; g.G.active=false;
 /* le mur de brume : nager droit vers le bassin */
 g.player.pos.set(30,-.07,-124); g.player.lastFree=null; let maxx=0;
 g.cam.yaw=-Math.PI/2; for(let i=0;i<200;i++){ g.cam.yaw=-Math.PI/2+0; dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'})); g.cam.idle=0; g.frame(.05); maxx=Math.max(maxx,g.player.pos.x); }
 log.push('brume fermée : x max '+maxx.toFixed(1));
 return log;}'''
async def main():
    async with async_playwright() as p:
        b,pg,errs = await boot(p, 390, 750, True)
        for l in await pg.evaluate(JS): print(l)
        print([e for e in errs if 'GL Driver' not in e and 'ERR_FAILED' not in e])
        await b.close()
asyncio.run(main())
