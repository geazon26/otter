import asyncio,sys
from boot import *
FUZZ='''async (seed)=>{
 const g=__game; let s=seed; const R=()=>((s=(s*16807)%2147483647)/2147483647);
 const R0=g.renderer.render.bind(g.renderer); g.renderer.render=()=>{};
 const errs={}, note=(k)=>errs[k]=(errs[k]||0)+1;
 g.start(null);
 const step=n=>{for(let i=0;i<n;i++){try{g.frame(0.05)}catch(e){note('frame: '+e.message+' | '+(e.stack||'').split('\\n')[1])}}};
 const codes=['KeyW','KeyA','KeyS','KeyD','ShiftLeft','Space','KeyC'];
 const click=el=>{try{el.click()}catch(e){note('click: '+e.message)}};
 const $=id=>document.getElementById(id);
 const spots=[[41,45],[g.POND.x,g.POND.z],[0,240],[30,-122],[g.BASIN.x,g.BASIN.z],[-96,36],[0,0],[40,180]];
 let stuck=0, last=null;
 for(let it=0;it<1100;it++){
   const r=R();
   try{
   if(!$('tuto').classList.contains('hidden')){ click($(R()<.85?'tutoNext':'tutoSkip')); step(2); continue; }
   if(g.G.cine){ step(20); if(R()<.5) g.cineNext(); if(!$('cineEnd').classList.contains('hidden')) click($('cineBtn')); continue; }
   if(g.Den.active){ const b=[...document.querySelectorAll('#den button')]; click(b[R()*b.length|0]); await new Promise(r=>setTimeout(r,R()<.3?1200:5)); step(8); continue; }
   if(!$('panel').classList.contains('hidden')){ const b=[...document.querySelectorAll('#panelBox button')].filter(x=>!/Effacer|effacer/.test(x.textContent)); if(b.length&&R()<.8) click(b[R()*b.length|0]); else g.closePanel(); step(3); continue; }
   if(!$('dlg').classList.contains('hidden')){ const go=[...document.querySelectorAll('#dlgChoices button.go')], all=[...document.querySelectorAll('#dlgChoices button')]; click(go.length&&R()<.7?go[0]:all[R()*all.length|0]||null); if(R()<.15)g.closeDialog(); step(2); continue; }
   if(r<.30){ for(const c of codes) dispatchEvent(new KeyboardEvent(R()<.35?'keydown':'keyup',{code:c})); g.cam.yaw+=R()*2-1; g.cam.pitch=R()*1.4-.25; g.cam.idle=0; step(5+R()*30|0); }
   else if(r<.40){ g.doAction(); step(4); }
   else if(r<.44){ click($(['bBag','menuBtn','mm','bRest'][R()*4|0])); step(3); }
   else if(r<.50){ const p=spots[R()*spots.length|0]; g.player.pos.set(p[0]+R()*12-6,0,p[1]+R()*12-6); g.player.pos.y=Math.max(g.heightAt(g.player.pos.x,g.player.pos.z),-.07); g.player.mode='land'; step(10); }
   else if(r<.66){ /* aller vers le but */ const q=g.curQuest(); let t=null;
       if(!g.G.active){t=g.NPCS[q.g].pos} else if(q.need){const [k]=Object.entries(q.need).find(([k,n])=>(g.G.bag[k]||0)<n)||[]; t=k?([...g.prey,...g.harvest].find(f=>f.type===k&&f.alive)||{}).pos:g.NPCS[q.g].pos} else if(q.type==='talk')t=g.NPCS[q.to].pos; else if(q.type==='find'){t=g.NPCS[g.G.found.aty?'ui':'aty'].pos} else if(q.type==='final')t=g.FEAST; else if(q.type==='enter')t={x:g.BASIN.x,z:g.BASIN.z}; else t=g.NPCS[q.g].pos;
       if(q.type==='dive'&&g.G.active&&g.G.prog<1) t={x:g.POND.x,z:g.POND.z,y:-2.5};
       if(q.type==='rings'&&g.G.race){const m=g.scene.children.find(o=>o.visible&&o.isMesh&&Math.abs(o.position.y-.2)<1e-6); if(m)t=m.position;}
       if(t){ g.player.pos.set(t.x+R()*1.5,t.y!==undefined&&t.y<0?t.y:Math.max(g.heightAt(t.x,t.z),-.07),t.z+R()*1.5); step(4); g.doAction(); step(6); } }
   else if(r<.72){ const q=g.curQuest(); if(q.need&&g.G.active&&R()<.5) for(const [k,n] of Object.entries(q.need)) if(k!=='dore') g.G.bag[k]=n; g.refreshQuest(); step(2); }
   else if(r<.75){ if(g.K.state==='flee'){ g.player.pos.set(g.K.pos.x+1,Math.max(g.K.pos.y,-.07),g.K.pos.z); step(2); g.doAction(); } step(40); }
   else if(r<.77){ if(g.G.started){ const sv=localStorage.getItem('loutres-v1'); if(sv){ JSON.parse(sv); } } }
   else step(20+R()*60|0);
   }catch(e){ note('it: '+e.message+' | '+(e.stack||'').split('\\n')[1]) }
   const p=g.player.pos; if(!isFinite(p.x+p.y+p.z)){note('NaN player');break}
   if(!isFinite(g.camera.position.x+g.camera.position.y)) note('NaN camera');
   for(const [k,v] of Object.entries(g.G.bag)) if(v<0||!isFinite(v)) note('bag neg '+k+' qi'+g.G.qi+' '+g.curQuest().t);
 }
 for(const c of codes) dispatchEvent(new KeyboardEvent('keyup',{code:c}));
 return {errs, qi:g.G.qi, done:g.G.done, bag:g.G.bag, t:g.curQuest().t};
}'''
async def main():
    async with async_playwright() as p:
        b,pg,errs = await boot(p, 390, 780, True)
        print(await pg.evaluate(FUZZ, int(sys.argv[1])))
        print('\n'.join(e for e in errs if 'GL Driver' not in e and 'ERR_FAILED' not in e)[:3000])
        await b.close()
asyncio.run(main())
