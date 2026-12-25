import asyncio,sys
from boot import *
JS='''()=>{const g=__game, P=g.player, K=g.K, log=[]; g.renderer.render=()=>{}; const step=n=>{for(let i=0;i<n;i++)g.frame(.05)};
 const toasts=()=>[...document.querySelectorAll('#toasts > *, .toast')].map(e=>e.textContent).filter(t=>t.includes('Kotaro'));
 /* poursuite : pilotage automatique vers lui, à la vitesse du joueur (joystick à fond) */
 const chase=(max)=>{let t=0; while(K.state!=='off' && K.state!=='leave' && t<max){ const dx=K.pos.x-P.pos.x, dz=K.pos.z-P.pos.z; g.cam.yaw=Math.atan2(dx,dz)+Math.PI; g.cam.idle=0; dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'})); dispatchEvent(new KeyboardEvent('keydown',{code:'ShiftLeft'})); P.energy=100; g.frame(.05); t+=.05; }
   dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW'})); dispatchEvent(new KeyboardEvent('keyup',{code:'ShiftLeft'})); return t; };
 g.start(null);
 /* aucune intervention à terre, à l'étang ou pendant la pêche avec Azur */
 for(const [qi,bag,x,z] of [[2,{crabe:1},60,60],[1,{gardon:1},20,40],[4,{carpe:1},-74,-34],[11,{lotus:1},-74,-34],[3,{},20,40]]){ g.G.qi=qi; g.G.active=true; g.G.bag={...bag}; K.qi=-1; K.wait=.2; P.pos.set(x,Math.max(g.heightAt(x,z),-.07),z); step(400); log.push('mission '+qi+': Kotaro '+K.state); }
 for(const [name,qi,item,x,z] of [['plage',7,'moule',10,195],['mer',8,'algue',0,232],['saumon',10,'saumon',8,228]]){
   g.G.qi=qi; g.G.active=true; g.G.bag={[item]:1}; K.qi=-1; K.wait=.2; P.pos.set(x,Math.max(g.heightAt(x,z),-.07),z); P.yaw=0; step(12);
   const st=K.state; let w=0; while(K.state==='rush' && w<8){step(1); w+=.05}
   const stolen=g.G.bag[item]; const t=chase(60); log.push(name+': '+st+' -> vole (besace '+stolen+'), rattrape en '+t.toFixed(1)+'s, besace '+g.G.bag[item]+' '+K.state); step(90);
   log.push('  apres: '+K.state+' visible '+K.o.group.visible);
 }
 /* il s'échappe si on ne le suit pas */
 g.G.qi=7; g.G.active=true; g.G.bag={moule:1}; K.qi=-1; K.wait=.2; P.pos.set(0,-.07,232); step(1000); log.push('sans poursuite: besace '+g.G.bag.moule+' '+K.state);
 /* le coup du Saumon d'Or */
 g.skipToMagic(); g.G.found={aty:true,ui:true}; g.G.qi=15; g.G.active=true; g.NPCS.aty.follow=g.NPCS.ui.follow=true; P.pos.set(g.BASIN.x,-.07,g.BASIN.z); step(1);
 P.pos.set(g.FEAST.x+1,g.FEAST.y,g.FEAST.z); step(1); const c0=g.context(); log.push('avant vol, pierre: '+(c0&&c0.label));
 K.wait=.1; let w=0; while(!g.G.heist && w<14){step(1); w+=.05} log.push('saumon vole '+g.G.heist+' / '+document.querySelector('#quest h3').textContent);
 const s=JSON.parse(localStorage.getItem('loutres-v1')); log.push('sauvegarde heist '+s.heist);
 const t=chase(90); log.push('rattrape en '+t.toFixed(1)+'s heistDone '+g.G.heistDone); step(80);
 P.pos.set(g.FEAST.x+1,g.FEAST.y,g.FEAST.z); step(3); const c=g.context(); log.push('pierre: '+(c&&c.label)); g.doAction(); step(20); log.push('cine '+!!g.G.cine+' kotaro au loin '+K.o.group.visible);
 g.endFinale(); step(5); log.push('fin '+g.G.qi+' kotaro visible '+K.o.group.visible);
 return log;}'''
async def main():
    async with async_playwright() as p:
        b,pg,errs = await boot(p, 390, 750, True)
        for l in await pg.evaluate(JS): print(l)
        print([e for e in errs if 'GL Driver' not in e and 'ERR_FAILED' not in e])
        await b.close()
asyncio.run(main())
