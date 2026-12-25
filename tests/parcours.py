import asyncio,sys
from boot import *
PLAY='''()=>{
 const g=__game, log=[]; const step=(n)=>{for(let i=0;i<n;i++){g.G.__n=1; g.frame(0.05)}};
 const R=g.renderer.render.bind(g.renderer); g.renderer.render=()=>{};
 const tp=(x,z,y)=>{g.player.pos.set(x, y===undefined?Math.max(g.heightAt(x,z),-.07):y, z); g.player.vy=0;};
 g.start(null);
 for(let k=0;k<12;k++){
   const q=g.curQuest(); const giver=g.NPCS[q.g];
   if(!g.G.active){ tp(giver.pos.x+2,giver.pos.z); step(2); g.openDialog(giver);
     let guard=0; while(!g.G.active && guard++<6){ const bs=[...document.querySelectorAll('#dlgChoices button.go')]; if(!bs.length)break; bs[0].click(); } }
   if(!g.G.active){log.push('FAIL accept '+q.t);break}
   if(q.picnic){ const A=g.A, P=g.player, click=()=>document.querySelector('#dlgChoices button.go')?.click(), shut=()=>document.getElementById('dlg').classList.contains('hidden');
     tp(A.home.x+2.6,A.home.z); P.mode='land'; step(10); g.doAction(); for(let i=0;i<8&&!shut();i++) click(); log.push('azur '+g.G.azur);
     let ok=false; for(let i=0;i<600&&!ok;i++){ const f=A.target; if(f){ P.pos.set(f.pos.x+3,-.07,f.pos.z); if(g.heightAt(P.pos.x,P.pos.z)>-.8) P.pos.set(f.pos.x,-.07,f.pos.z); P.mode='surface'; } step(1); ok=!!g.azurContext()?.duo; }
     g.doAction(); const started=g.G.cine?.type; let guard=0; while(g.G.cine?.type==='duo'&&guard++<3000){ const c=g.G.cine; if(c.phase==='leap'&&c.tap===null){ const T=Math.min(2.2,[1.75,1.6,1.45,1.35][Math.min(c.round,3)]+c.miss*.22); if(c.pt>=c.uc*T-.25) g.duoTap(); } step(1); }
     const scene=g.G.cine&&g.G.cine.type; for(let i=0;i<10&&g.G.cine;i++){ step(20); g.cineNext(); }
     log.push((g.G.qi===k+1&&started==='duo'&&scene==='picnic'?'done ':'FAIL ')+q.t+' '+(guard*.05).toFixed(0)+'s '+JSON.stringify(g.G.bag)); if(g.G.qi!==k+1)break; continue; }
   if(q.type==='dive'){ tp(g.POND.x,g.POND.z,-.07); g.player.mode='surface'; g.input.down=true; step(30); g.input.down=false; }
   if(q.need){ for(const [kk,n] of Object.entries(q.need)){ let guard=0; while((g.G.bag[kk]||0)<n && guard++<40){
        const t=[...g.prey,...g.harvest].find(f=>f.type===kk&&f.alive); if(!t){log.push('no target '+kk);break}
        tp(t.pos.x+.3,t.pos.z+.3,t.pos.y); if(g.heightAt(g.player.pos.x,g.player.pos.z)<-.8) g.player.mode=t.pos.y<-.75?'under':'surface'; g.doAction(); step(8); if(!document.getElementById('dlg').classList.contains('hidden')) g.closeDialog(); } } }
   if(q.type==='rings'){ for(let i=0;i<10;i++){ const m=g.curQuest(); const G=g.G; if(!G.race)break; const t=g.scene.children.filter(o=>o.visible&&o.geometry&&o.isMesh&&Math.abs(o.position.y-.2)<1e-6); const next=t[0]; if(!next)break; tp(next.position.x,next.position.z); step(2);} }
   if(q.type==='hide'){ const p=g.NPCS.nila; tp(p.pos.x+2,p.pos.z); step(2); g.openDialog(p); document.querySelector('#dlgChoices button.go')?.click(); log.push('done '+q.t); continue; }
   const who=g.NPCS[q.type==='talk'?q.to:q.g]; tp(who.pos.x+2,who.pos.z); step(3); g.openDialog(who);
   const before=g.G.qi; document.querySelector('#dlgChoices button.go')?.click(); g.closeDialog();
   log.push((g.G.qi>before?'done ':'FAIL ')+q.t+' '+JSON.stringify(g.G.bag)); if(g.G.qi===before)break;
 }
 const P=g.player, click=()=>document.querySelector('#dlgChoices button.go')?.click(), q=()=>g.curQuest().t+'/'+g.G.qi;
 log.push('after12 '+q()+' open');
 tp(g.BASIN.x-20,g.BASIN.z-4); step(10); log.push('enter -> '+q()+' x='+P.pos.x.toFixed(0));
 for(const id of ['aty','ui']){ const n=g.NPCS[id]; tp(n.pos.x+2,n.pos.z); step(3); const c=g.context(); log.push('ctx '+(c&&c.label)); g.openDialog(n); for(let i=0;i<5;i++){ if(document.getElementById('dlg').classList.contains('hidden'))break; click(); } }
 step(5); log.push('find -> '+q()+' follow '+g.NPCS.aty.follow+g.NPCS.ui.follow);
 let gf=g.getGold(); log.push('gold at '+(gf&&[gf.pos.x,gf.pos.y,gf.pos.z].map(v=>v.toFixed(1))));
 /* vraie chasse en pilotage automatique */
 let t=0, lunges=0; tp(g.BASIN.x+8,g.BASIN.z+4,-.07); P.energy=100;
 while(!g.G.bag.dore && g.curQuest().type==='gold' && t<120){ gf=g.getGold(); if(!gf)break; const dx=gf.pos.x-P.pos.x, dz=gf.pos.z-P.pos.z, d=Math.hypot(dx,dz);
   P.yaw=Math.atan2(dx,dz); g.cam.yaw=P.yaw+Math.PI; if(d>.1){ P.pos.x+=dx/d*Math.min(d,9*.05); P.pos.z+=dz/d*Math.min(d,9*.05); P.speed=9; } P.pos.y+= (gf.pos.y-P.pos.y)*.2; P.air=100;
   if(d<4 && P.lunge<=0 && P.cool<=0){ g.doAction(); lunges++; } step(1); t+=.05; }
 log.push('hunt '+t.toFixed(1)+'s lunges '+lunges+' -> '+q());
 step(60); log.push('companions dist '+['aty','ui'].map(i=>g.NPCS[i].pos.distanceTo(P.pos).toFixed(1)));
 /* Kotaro vole le saumon : on le rattrape */
 tp(g.BASIN.x,g.BASIN.z,-.07); let w=0; while(!g.G.heist && w++<400) step(1); log.push('heist '+g.G.heist);
 w=0; while(g.G.heist && w++<1800){ const k=g.K.pos, dx=k.x-P.pos.x, dz=k.z-P.pos.z; g.cam.yaw=Math.atan2(dx,dz)+Math.PI; g.cam.idle=0; dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'})); dispatchEvent(new KeyboardEvent('keydown',{code:'ShiftLeft'})); P.energy=100; step(1); }
 dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW'})); dispatchEvent(new KeyboardEvent('keyup',{code:'ShiftLeft'})); log.push('heistDone '+g.G.heistDone+' en '+(w*.05).toFixed(1)+'s'); step(100);
 tp(g.FEAST.x+1,g.FEAST.z); step(3); const c=g.context(); log.push('ctx '+(c&&c.label)); g.doAction(); log.push('cine '+!!g.G.cine);
 for(let i=0;i<12 && g.G.cine;i++){ step(20); g.cineNext(); } log.push('end card '+!document.getElementById('cineEnd').classList.contains('hidden'));
 document.getElementById('cineBtn').click(); step(10); log.push('after '+q()+' cine '+!!g.G.cine+' prey-dore '+g.prey.filter(f=>f.type==='dore').length+' done '+g.G.done);
 log.push(localStorage.getItem('loutres-v1').slice(0,140));
 g.renderer.render=R; step(2);
 return log;
}'''
async def main():
    async with async_playwright() as p:
        b,pg,errs = await boot(p)
        for l in await pg.evaluate(PLAY): print(l)
        await pg.screenshot(path=str(SHOTS/'after.png'), timeout=120000)
        print('\n'.join(e for e in errs if 'GL Driver' not in e))
        await b.close()
asyncio.run(main())
