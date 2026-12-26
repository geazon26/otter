/* ===== Une identité forte par monde =====
   neige : heure bleue, aurore, neige qui scintille, bonnets
   mangrove : couchant orange, eau turquoise, jungle, flamants, colliers de fleurs
   ciel : nuit violette, lune géante, pastels, montgolfières, lunettes et capes */
{
  bunting = () => {}; // les fanions restent au chapitre 1
  const theme = (bg0, bg1, edge, btn0, btn1) => `.card,#cineBox,#cineEnd,#duoTop,#catchCard{background:linear-gradient(180deg,${bg0},${bg1});border-color:${edge};box-shadow:0 0 0 4px ${bg1},0 8px 18px rgba(0,0,0,.3)}
.rb{background:radial-gradient(circle at 38% 30%,${btn0},${btn1});border-color:${edge};box-shadow:0 0 0 3px ${bg1},0 5px 10px rgba(0,0,0,.35)}
.rb.main{background:radial-gradient(circle at 38% 30%,#ffc766,#d9772f)} .rb:active,.rb.on{background:${btn0}}
#mm{border-color:${btn1};outline-color:${edge}} #joy{border-color:${edge};background:${bg0.replace('.93', '.3')}}
#chapter{background:linear-gradient(90deg,transparent,${bg0} 22%,${bg0} 78%,transparent)}`;
  const also = (id, extra) => { const W0 = WORLDS[id], build = W0.build; W0.build = function () { build.call(this); extra(); }; };
  const onHead = (o, parts, mat = feltM) => { const m = new THREE.Mesh(merge(parts), mat); m.castShadow = true; o.head.add(m); return m; };
  const neckScarf = (o, color) => {
    const s = solidMesh([pc(new THREE.TorusGeometry(.215, .052, 12, 32), color), pc(new THREE.TorusGeometry(.2, .044, 10, 32), color, 0, 0, .06), boxg(.13, .3, .035, color, .08, -.3, .07)]);
    s.position.set(0, .08, .13); s.quaternion.setFromUnitVectors(ZAXIS, new THREE.Vector3(0, .5, .86).normalize()); o.bones.neck.add(s);
  };
  const stripes = (geo, a, b, n) => { geo.deleteAttribute('uv'); return paint(geo, a, (c, x, y, z) => { if ((Math.floor((Math.atan2(z, x) / TAU + .5) * n) & 1)) c.set(b); }); };

  /* ---------- la neige ---------- */
  Object.assign(WORLDS.neige, {
    sky: [0x152a6e, 0x8fb6ea, 0xcfdcff, 2.0, 1.15], fog: .0048,
    grade: { tint: [.9, .98, 1.13], lift: [.0, .012, .05], sat: 1.08 },
    css: theme('rgba(54,96,148,.93)', 'rgba(34,62,108,.93)', 'rgba(226,242,255,.85)', '#6f9fd6', '#35568c'),
    floor: `{
        vec2 p=vW.xz; float near=1.-smoothstep(24.,70.,length(vViewPosition));
        float drift=vn(p*.14+vec2(vn(p*.06)*3.,0.));
        diffuseColor.rgb*=mix(vec3(.66,.78,1.06),vec3(1.06),smoothstep(.2,.72,drift));
        diffuseColor.rgb*=1.-.09*near*smoothstep(.6,1.,.5+.5*sin(p.x*1.9+p.y*.7+vn(p*.35)*5.));
        vec2 cl=floor(p*7.); float sh=h21(cl); vec2 fp=fract(p*7.)-.5;
        float tw=pow(.5+.5*sin(uTime*2.3+sh*90.+dot(cameraPosition.xz,vec2(1.7,1.3))),6.);
        totalEmissiveRadiance+=vec3(.75,.9,1.)*step(.9,sh)*smoothstep(.24,.04,length(fp))*tw*near*1.6;
      }`,
    skyFx: `{
      vec3 m=normalize(d); float au=atan(m.z,m.x), t=uTime*.12;
      vec2 sp=vec2(au*90.,m.y*150.); float sh=h21(floor(sp));
      c+=vec3(.9,.95,1.)*step(.985,sh)*smoothstep(.5,.1,length(fract(sp)-.5))*smoothstep(.12,.35,m.y)*(.6+.4*sin(uTime*2.+sh*40.));
      for(int i=0;i<3;i++){ float f=float(i);
        float base=.1+.1*f+.05*sin(au*(3.+f)+t+f*2.)+.025*sin(au*(7.+f*2.)-t*1.7);
        float band=smoothstep(base-.008,base+.02,m.y)*(1.-smoothstep(base+.03,base+.24,m.y));
        float rays=.3+.7*vn(vec2(m.x*34.+m.z*29.+f*9.+t*2.,t));
        c+=mix(vec3(.02,.9,.5),vec3(.55,.25,1.),smoothstep(base+.02,base+.18,m.y))*band*rays*(.85-.18*f); }
      for(int i=0;i<2;i++){ float f=float(i);
        float pk=abs(fract(au*.15915*(9.+f*5.)+f*.37)-.5)*2.;
        float hh=.19-.075*f-.11*pk+.018*vn(vec2(au*30.,f*5.));
        if(m.y<hh){ vec3 rock=mix(uHor, i==0?vec3(.13,.2,.44):vec3(.06,.11,.28), .7+.2*f);
          float cap=step(hh-.036-.02*vn(vec2(au*70.,m.y*70.)),m.y); c=mix(rock,vec3(.8,.9,1.),cap*(.9-.25*f)); } }
    }`,
    outfit(o, who) {
      const hat = { moi: 0xd93a46, aty: 0x2f9e6a, ui: 0x7a55c8 }[who];
      onHead(o, [pc(new THREE.SphereGeometry(.19, 20, 10, 0, TAU, 0, Math.PI * .5), hat, 0, .15, .03, 1, 1.15, 1), pc(new THREE.TorusGeometry(.182, .045, 8, 24), 0xfaf6ee, 0, .165, .03, 1, 1, 1, Math.PI / 2), sph(.075, 0xfaf6ee, 0, .385, .0, 1, 1, 1, 10, 8)]);
      if (who !== 'aty') neckScarf(o, who === 'moi' ? 0xd93a46 : 0x7a55c8);
    }
  });
  also('neige', () => {
    /* igloos */
    for (const [x, z, ry] of [[-22, 58, 1.9], [-12, 70, 2.6], [44, 58, -2.2], [-30, -72, .6]]) {
      const P = [pc(new THREE.SphereGeometry(2.5, 20, 10, 0, TAU, 0, Math.PI / 2), 0xf1f8ff, 0, 0, 0), pc(new THREE.CylinderGeometry(1, 1, 1.6, 14, 1, false, -Math.PI / 2, Math.PI), 0xe4f0fc, 0, 0, 2.5, 1, 1, 1, -Math.PI / 2), pc(new THREE.CircleGeometry(.72, 16, 0, Math.PI), 0x1c2a48, 0, .02, 3.32)];
      for (let j = 0; j < 4; j++) { const a = j * .34, r = Math.cos(a) * 2.53; P.push(pc(new THREE.TorusGeometry(r, .045, 4, 36), 0xa9c4e6, 0, Math.sin(a) * 2.53, 0, 1, 1, 1, Math.PI / 2)); for (let k = 0; k < 10; k++) { const b = k / 10 * TAU + j * .3; P.push(limb(Math.cos(b) * r, Math.sin(a) * 2.53, Math.sin(b) * r, Math.cos(b) * Math.cos(a + .34) * 2.53, Math.sin(a + .34) * 2.53, Math.sin(b) * Math.cos(a + .34) * 2.53, .045, .045, 0xa9c4e6, 4)); } }
      put(P.map(g => { if (g.attributes.sway) g.deleteAttribute('sway'); if (g.attributes.uv) g.deleteAttribute('uv'); return g; }), x, z, { ry, solid: 2.6 });
    }
    /* gerbes de cristaux de glace sur les berges */
    const shard = () => merge([0, 1, 2, 3, 4].map(i => { const a = i * 1.3, h = i ? .7 + (i % 3) * .3 : 1.9, lean = i ? .4 : 0; return pc(new THREE.ConeGeometry(.24, h, 6), i % 2 ? 0x8ff0ff : 0xc9f6ff, Math.cos(a) * lean, h / 2 - .1, Math.sin(a) * lean, 1, 1, 1, Math.sin(a) * lean, 0, -Math.cos(a) * lean); }));
    const im = new THREE.MeshStandardMaterial({ vertexColors: true, emissive: 0x1a6a9a, roughness: .12, metalness: .1, transparent: true, opacity: .88 });
    const r = rng(77), list = [];
    for (let i = 0; i < 900 && list.length < 60; i++) { const x = -90 + r() * 180, z = -90 + r() * 170, h = heightAt(x, z); if (h > .3 && h < 1.4) list.push({ x, y: h - .1, z, ry: r() * TAU, s: .5 + r() * .9 }); }
    scatter(shard(), im, list, { chunk: 90 });
    /* grands pics de glace à l'horizon */
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + .2, x = Math.sin(a) * 182, z = -15 + Math.cos(a) * 182, H = 62 + (i * 37 % 40); const P = [pc(new THREE.ConeGeometry(34, H, 7), 0x3b5490, 0, H / 2, 0), pc(new THREE.ConeGeometry(34 * .42, H * .42, 7), 0xeaf4ff, 0, H * .795, 0)]; const m = solidMesh(P, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), false); m.position.set(x, 2, z); m.rotation.y = i; scene.add(m); }
  });

  /* ---------- la mangrove ---------- */
  Object.assign(WORLDS.mangrove, {
    tod: .65, sky: [0x4b3f9c, 0xff9a55, 0xffac55, 3.0, .85], fog: .005,
    grade: { tint: [1.1, 1.0, .86], lift: [.018, .0, .01], sat: 1.3 },
    scat: 'vec3(.0,.26,.21)',
    css: theme('rgba(58,116,64,.93)', 'rgba(32,76,44,.93)', 'rgba(244,232,160,.85)', '#7fb256', '#3d6e34'),
    floor: `{
        vec2 p=vW.xz; float near=1.-smoothstep(22.,62.,length(vViewPosition));
        float wet=1.-smoothstep(.1,.85,vW.y);
        float moss=smoothstep(.42,.62,vn(p*.2)+.35*vn(p*.9)-.17)*(1.-wet);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012,.14,.085)*(.6+.9*vn(p*3.)),moss*.85);
        diffuseColor.rgb*=1.-.42*wet;
        diffuseColor.rgb*=1.+.35*wet*near*smoothstep(.55,.8,vn(p*1.7+vn(p*.4)*3.));
        vec2 g=p*1.35; vec2 ci=floor(g); float lh=h21(ci+5.);
        if(lh>.74 && vW.y>.2){ vec2 f=fract(g)-.5-(vec2(h21(ci+1.),h21(ci+2.))-.5)*.34; float a=lh*40.; f=mat2(cos(a),-sin(a),sin(a),cos(a))*f;
          float leaf=1.-smoothstep(.88,1.06,length(f/vec2(.34,.15)));
          vec3 lc= lh>.92? vec3(.75,.3,.02) : lh>.83? vec3(.3,.5,.03) : vec3(.55,.06,.05);
          diffuseColor.rgb=mix(diffuseColor.rgb,lc*(1.-.4*(1.-smoothstep(.0,.02,abs(f.y)))),leaf*near); }
      }`,
    skyFx: `{
      vec3 m=normalize(d); float au=atan(m.z,m.x);
      vec3 sd=normalize(vec3(-.22,.13,-1.)); float a=acos(clamp(dot(m,sd),-1.,1.));
      c+=vec3(1.,.4,.12)*exp(-a*4.5)*.75*(1.-uNight);
      float disc=(1.-smoothstep(.15,.156,a))*step(.0,sin(m.y*230.)+smoothstep(.05,.16,m.y)*2.-.55);
      c=mix(c,mix(vec3(1.,.3,.22),vec3(1.,.9,.4),smoothstep(.0,.26,m.y)),disc*(1.-uNight));
      for(int i=0;i<2;i++){ float f=float(i);
        float hh=.09-.04*f+.032*abs(sin(au*(23.+f*9.)+f))+.022*abs(sin(au*(57.+f*13.)+2.))+.018*sin(au*7.+f*3.);
        if(m.y<hh) c=mix(uHor, i==0?vec3(.16,.07,.2):vec3(.015,.09,.09), .72+.2*f)*(1.-uNight*.55); }
    }`,
    outfit(o, who) {
      const flower = { moi: 0xff4f7d, aty: 0xffc22e, ui: 0xffffff }[who];
      const P = [];
      for (let i = 0; i < 15; i++) { const a = i / 15 * TAU; P.push(sph(.06, i % 2 ? flower : [0xff7a2e, 0xfff2a8, 0xff9ac0][i % 3], Math.cos(a) * .228, Math.sin(a) * .228, 0, 1, 1, .7, 8, 6), sph(.022, 0xffe04a, Math.cos(a) * .25, Math.sin(a) * .25, .04, 1, 1, 1, 6, 5)); }
      const lei = solidMesh(P); lei.position.set(0, .08, .13); lei.quaternion.setFromUnitVectors(ZAXIS, new THREE.Vector3(0, .5, .86).normalize()); o.bones.neck.add(lei);
      onHead(o, [sph(.26, 0x3f9a3a, 0, .255, .0, 1, .16, 1.35, 18, 8, -.18), limb(0, .29, -.35, 0, .3, .36, .012, .006, 0xb8e070, 5), sph(.06, flower, .13, .27, .14, 1, .6, 1, 8, 6), sph(.026, 0xffe04a, .13, .3, .14, 1, 1, 1, 6, 5)].map(g => { if (g.attributes.sway) g.deleteAttribute('sway'); return g; }));
    }
  });
  also('mangrove', () => {
    /* grandes feuilles découpées, fleurs géantes et bambous */
    const bigLeaves = v => { const P = []; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + v, L = 1.4 + (i % 3) * .4, c = [0x1f7a3a, 0x37a04a, 0x6fbf3a][(i + v) % 3]; P.push(limb(0, 0, 0, Math.cos(a) * L * .6, L, Math.sin(a) * L * .6, .07, .04, 0x2f7a32, 5)); P.push(sph(.85, c, Math.cos(a) * L, L + .05, Math.sin(a) * L, 1.15, .1, .66, 14, 8, 0, -a, -.35)); P.push(limb(Math.cos(a) * L * .55, L + .25, Math.sin(a) * L * .55, Math.cos(a) * L * 1.6, L - .2, Math.sin(a) * L * 1.6, .025, .008, 0xb8e070, 4)); } return merge(P.map(g => { if (g.attributes.sway) g.deleteAttribute('sway'); return g; })); };
    const bloom = () => { const P = [limb(0, 0, 0, 0, 1.3, 0, .08, .06, 0x2f7a32, 6)]; for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; P.push(sph(.46, i % 2 ? 0xff3f6e : 0xff6a3a, Math.cos(a) * .42, 1.42, Math.sin(a) * .42, 1.1, .18, .62, 12, 8, 0, -a, .28)); } P.push(sph(.17, 0xffd23e, 0, 1.55, 0), limb(0, 1.5, 0, .1, 2.05, .1, .035, .02, 0xffd23e, 5)); return merge(P.map(g => { if (g.attributes.sway) g.deleteAttribute('sway'); return g; })); };
    const bamboo = () => { const P = []; for (let i = 0; i < 7; i++) { const x = Math.cos(i * 2.4) * .7, z = Math.sin(i * 2.4) * .7, H = 3 + (i % 3) * 1.1; P.push(limb(x, -.3, z, x * 1.25, H, z * 1.25, .12, .09, i % 2 ? 0xb9c23a : 0x8fae36, 7)); for (let k = 1; k < H; k++) P.push(cyl(.135, .135, .07, 0x6a7a24, x * (1 + .25 * k / H), k, z * (1 + .25 * k / H), 7)); for (let k = 0; k < 4; k++) P.push(sph(.38, 0x6fbf3a, x * 1.25 + Math.cos(k * 2 + i) * .4, H - k * .25, z * 1.25 + Math.sin(k * 2 + i) * .4, 1.2, .1, .28, 8, 5, 0, -(k * 2 + i), -.4)); } return merge(P.map(g => { if (g.attributes.sway) g.deleteAttribute('sway'); return g; })); };
    const open = [[0, 42, 9], [6, 33, 4], [-42, 19, 6], [41, 9, 6], [0, -50, 7], [-38, -46, 7], [0, 24, 8], [-48, 12, 8], [0, 52, 17]];
    const land = (x, z, h) => h > .3 && WORLDS.mangrove.wayDist(x, z) > 2.6 && clear(x, z, open);
    const wide = (x, z, h) => h > .3 && WORLDS.mangrove.wayDist(x, z) > 4.6 && clear(x, z, open, 3);
    for (let v = 0; v < 2; v++) scatter(bigLeaves(v), feltM, sow(46, wide, 301 + v).map(t => ({ ...t, s: .5 + t.k * .45 })), { cast: true, chunk: 80 });
    scatter(bloom(), feltM, sow(60, land, 311).map(t => ({ ...t, s: .55 + t.k * .7 })), { chunk: 80 });
    scatter(bamboo(), feltM, sow(34, (x, z, h) => h > -.4 && h < .7 && WORLDS.mangrove.wayDist(x, z) > 4 && clear(x, z, open, 3) && Math.hypot(x, z + 90) > 22, 321), { cast: true, chunk: 80 });
    /* les flamants roses */
    const flamingo = () => {
      const g = new THREE.Group(), pink = 0xff7fa0, P = [sph(.62, pink, 0, 1.75, 0, .75, .8, 1.3, 16, 12), sph(.34, 0xff5f88, 0, 1.85, -.75, .5, .45, 1.4, 10, 8)];
      for (const s of [-1, 1]) P.push(sph(.45, 0xff94b0, s * .42, 1.82, -.1, .3, .65, 1.35, 10, 8));
      P.push(limb(.16, 0, 0, .16, 1.4, -.05, .04, .06, 0xe85a70, 6), limb(-.16, .75, .35, -.16, 1.4, -.05, .04, .06, 0xe85a70, 6), limb(-.16, .75, .35, -.16, .55, -.15, .035, .035, 0xe85a70, 6));
      g.add(solidMesh(P.map(q => { if (q.attributes.sway) q.deleteAttribute('sway'); return q; })));
      const neck = new THREE.Group(); neck.position.set(0, 1.95, .6); g.add(neck);
      neck.add(solidMesh([limb(0, 0, 0, 0, .65, .42, .13, .1, pink, 8), limb(0, .65, .42, 0, 1.25, .08, .1, .085, pink, 8), sph(.19, pink, 0, 1.33, .15, 1, 1, 1.15), pc(new THREE.ConeGeometry(.1, .42, 8), 0xfff0e8, 0, 1.26, .46, 1, 1, 1, Math.PI * .62), pc(new THREE.ConeGeometry(.06, .2, 8), 0x2a1a20, 0, 1.13, .6, 1, 1, 1, Math.PI * .72), sph(.035, 0x17110c, .15, 1.38, .25), sph(.035, 0x17110c, -.15, 1.38, .25)].map(q => { if (q.attributes.sway) q.deleteAttribute('sway'); return q; })));
      g.userData.neck = neck; return g;
    };
    const birds = [];
    const wade = [[-9, 12], [-13, 9], [-7, 6], [15, 22], [18, 19], [-22, 34], [-25, 30], [20, -12], [23, -15], [17, -17], [-18, -68], [-22, -64]];
    wade.forEach(([x, z], i) => { if (heightAt(x, z) > .5) return; const f = flamingo(); f.position.set(x, Math.max(heightAt(x, z), -1) + .1, z); f.rotation.y = i * 2.2; f.scale.setScalar(.95 + (i % 3) * .15); scene.add(f); birds.push({ f, i }); addCollider(x, z, .4); });
    const fly = [];
    for (let i = 0; i < 9; i++) { const g = new THREE.Group(); g.add(solidMesh([sph(.3, 0xff7fa0, 0, 0, 0, .8, .8, 1.8), limb(0, 0, .4, 0, .08, 1.15, .07, .05, 0xff7fa0, 6), sph(.11, 0xff7fa0, 0, .09, 1.2), pc(new THREE.ConeGeometry(.05, .24, 6), 0x2a1a20, 0, .06, 1.38, 1, 1, 1, Math.PI / 2), limb(0, -.05, -.4, 0, -.1, -1.3, .03, .03, 0xe85a70, 5)].map(q => { if (q.attributes.sway) q.deleteAttribute('sway'); return q; })));
      const wings = [-1, 1].map(s => { const w = new THREE.Group(); w.add(solidMesh([sph(.5, 0xff5f88, s * .55, 0, 0, 1.25, .07, .55, 12, 6), sph(.2, 0x3a2030, s * 1.15, 0, -.05, 1.3, .1, .6, 8, 5)])); g.add(w); return w; });
      scene.add(g); fly.push({ g, wings, i }); }
    movers.push((dt, t) => {
      for (const { f, i } of birds) { const k = Math.max(0, Math.sin(t * .45 + i * 1.7)); f.userData.neck.rotation.x = smooth(.55, .95, k) * 1.9; }
      for (const { g, wings, i } of fly) { const a = t * .09 + i * .085 + (i % 2) * .03, R0 = 34 + (i % 3) * 2.5; g.position.set(Math.sin(a) * R0, 8.5 + Math.sin(t * .7 + i) * .5 + (i % 3) * .7, -6 + Math.cos(a) * R0); g.rotation.y = a + Math.PI / 2; const flap = Math.sin(t * 5 + i * .9) * .6; wings[0].rotation.z = -flap; wings[1].rotation.z = flap; }
    });
  });

  /* ---------- le ciel ---------- */
  Object.assign(WORLDS.ciel, {
    tod: .45, sky: [0x1f1760, 0xb97fd6, 0xffdcee, 2.3, 1.2], fog: .0032,
    grade: { tint: [1.03, .95, 1.13], lift: [.028, .008, .06], sat: 1.22 },
    scat: 'vec3(.09,.05,.3)',
    css: theme('rgba(92,72,160,.93)', 'rgba(58,44,112,.93)', 'rgba(255,230,160,.85)', '#9a7fd8', '#54409a'),
    floor: `if(vW.y>.12){
        vec2 p=vW.xz; float near=1.-smoothstep(28.,75.,length(vViewPosition));
        vec2 g=p*.6; vec2 ci=floor(g); float ph=h21(ci); vec2 f=fract(g)-.5-(vec2(h21(ci+3.),h21(ci+7.))-.5)*.4;
        float rad=.1+.14*h21(ci+11.);
        float spot=(1.-smoothstep(rad-.02,rad,length(f)))*step(.3,h21(ci+19.));
        vec3 dc= ph<.33? vec3(1.,.5,.75) : ph<.66 ? vec3(.5,.8,1.) : vec3(1.,.82,.3);
        diffuseColor.rgb=mix(diffuseColor.rgb,dc,spot*.55*near);
        diffuseColor.rgb*=1.+.22*smoothstep(.4,.5,abs(fract(length(p-vec2(vn(p*.06)*9.))*.3)-.5));
        totalEmissiveRadiance+=dc*spot*.22*near;
      }`,
    skyFx: `{
      vec3 m=normalize(d);
      float neb=vn(vec2(m.x*3.+m.z*2.,m.y*7.)+uTime*.004)*vn(vec2(m.z*5.,m.y*9.+3.));
      c+=vec3(.42,.1,.5)*smoothstep(.18,.62,neb)*smoothstep(.0,.25,m.y);
      vec2 sp=vec2(atan(m.z,m.x)*80.,m.y*130.); float sh=h21(floor(sp));
      c+=vec3(1.,.96,.85)*step(.975,sh)*smoothstep(.5,.08,length(fract(sp)-.5))*smoothstep(.04,.2,m.y)*(.6+.4*sin(uTime*2.+sh*40.));
      vec3 md=normalize(vec3(.1,.17,-1.)); float a=acos(clamp(dot(m,md),-1.,1.));
      const float MR=.2;
      c+=vec3(1.,.8,.85)*exp(-max(a-MR,0.)*13.)*.4*step(MR,a);
      if(a<MR){ vec2 rel=vec2(m.x-md.x,m.y-md.y)/MR;
        float pit=smoothstep(.55,.72,vn(rel*3.+3.))*.2+smoothstep(.62,.72,vn(rel*9.))*.12;
        c=mix(c,vec3(1.,.94,.8)*(1.-pit)*(1.-.22*pow(a/MR,4.)),1.-smoothstep(MR-.004,MR,a)); }
      vec3 pd=normalize(vec3(-1.,.3,-.45)); vec3 pu=normalize(cross(pd,vec3(0.,1.,0.))), pv=cross(pu,pd);
      if(dot(m,pd)>0.){ vec2 q=vec2(dot(m,pu),dot(m,pv)); float r=length(q);
        if(r<.075) c=mix(vec3(.35,.8,.8),vec3(.95,.55,.72),.5+.5*sin(q.y*140.))*(1.-.35*smoothstep(-.04,.07,q.x));
        float re=length(vec2(q.x+q.y*.35,(q.y-q.x*.35)*3.6));
        if(re>.098 && re<.15 && (q.y-q.x*.35<0. || r>.075)) c=mix(c,vec3(1.,.86,.55),.85); }
    }`,
    outfit(o, who) {
      const cape = { moi: 0xe2483c, aty: 0xf2b52e, ui: 0x2fb3a6 }[who];
      const G0 = [pc(new THREE.TorusGeometry(.19, .017, 6, 28), 0x6a4326, 0, .15, .045, 1, 1, 1, Math.PI / 2 - .1)];
      for (const s of [-1, 1]) G0.push(pc(new THREE.TorusGeometry(.058, .018, 8, 18), 0xf2c14a, s * .072, .212, .19, 1, 1, 1, -.55), sph(.052, 0x9fe8ff, s * .072, .212, .19, 1, 1, .4, 10, 8, -.55));
      onHead(o, G0);
      const g = new THREE.PlaneGeometry(1, 1, 6, 10), p = g.attributes.position, base = [];
      for (let i = 0; i < p.count; i++) { const u = p.getX(i), k = .5 - p.getY(i); base.push([u * (.34 + k * .42), .215 - k * .1 + (.25 - u * u) * .16 * (1 - k), -.02 - k * .92, k, u]); p.setXYZ(i, base[i][0], base[i][1], base[i][2]); }
      g.computeVertexNormals(); paint(g, cape, (c, x, y, z) => { if (z < -.83) c.set(0xfff2c8); });
      const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.castShadow = true; m.frustumCulled = false; o.bones.neck.add(m);
      neckScarf(o, cape);
      movers.push((dt, t) => { for (let i = 0; i < p.count; i++) { const [x, y, z, k, u] = base[i]; p.setY(i, y + Math.sin(t * 7 - k * 5 + u * 3) * .075 * k + k * k * .1); } p.needsUpdate = true; g.computeVertexNormals(); });
    }
  });
  also('ciel', () => {
    /* montgolfières */
    const balloons = [];
    [[-30, 14, -28, 0xe2483c, 0xffe6a0], [34, 20, -48, 0x2fb3a6, 0xfff4e0], [-22, 30, -104, 0x8a5ad8, 0xffb0d0], [40, 12, 14, 0xf08a3c, 0x5ad0e0], [-66, 22, -62, 0x3f7ae0, 0xffe6a0]].forEach(([x, y, z, a, b], i) => {
      const g = new THREE.Group();
      g.add(solidMesh([stripes(new THREE.SphereGeometry(3.6, 32, 20), a, b, 12).scale(1, 1.15, 1).translate(0, 4.6, 0), stripes(new THREE.CylinderGeometry(2.3, .8, 2.6, 24, 1, true), a, b, 12).translate(0, .85, 0), boxg(1.5, 1.1, 1.5, 0x9a6a3c, 0, -2.2, 0), boxg(1.65, .2, 1.65, 0x6a4326, 0, -1.65, 0), ...[-1, 1].flatMap(s => [-1, 1].map(t => limb(s * .65, -1.7, t * .65, s * .7, -.35, t * .7, .04, .04, 0x6a4326, 4)))].map(q => { if (q.attributes.sway) q.deleteAttribute('sway'); if (q.attributes.uv) q.deleteAttribute('uv'); return q; })));
      g.position.set(x, y, z); scene.add(g); balloons.push({ g, x, y, z, i });
    });
    /* petites fleurs-lanternes */
    const lamp = c => merge([limb(0, -.05, 0, .06, .55, 0, .025, .018, 0x3f8a8a, 5), sph(.13, c, .09, .62, 0, 1, 1.15, 1, 10, 8), sph(.07, 0xfff6c0, .09, .75, 0, 1.6, .35, 1.6, 8, 5)].map(q => { if (q.attributes.sway) q.deleteAttribute('sway'); return q; }));
    [0xffe27a, 0x8ff0ff, 0xff9ad0].forEach((c, k) => {
      const list = sow(70, (x, z, h) => h > .2 && clear(x, z, [[0, 0, 6]]), 411 + k).map(t => ({ ...t, s: .6 + t.k * .8 }));
      scatter(lamp(c), new THREE.MeshStandardMaterial({ vertexColors: true, emissive: c, emissiveIntensity: .35, roughness: .7 }), list, { chunk: 80 });
    });
    /* petits rochers en lévitation */
    const rocks = [], r = rng(33), cols = [0xf2a3c8, 0xb9a4f0, 0x8fe3cf, 0x8fc4f5, 0xffd98a];
    for (let i = 0; i < 26; i++) {
      const x = -80 + r() * 160, z = -145 + r() * 180; if (heightAt(x, z) > -30) continue;
      const s = .8 + r() * 1.8, m = solidMesh([pc(new THREE.ConeGeometry(s, s * 1.8, 7), 0x8a6a86, 0, -s * .9, 0, 1, 1, 1, Math.PI), sph(s * 1.02, cols[i % 5], 0, 0, 0, 1, .28, 1, 10, 6), ...(i % 3 ? [] : [pc(new THREE.OctahedronGeometry(s * .35), 0xfff2a8, 0, s * .6, 0, .7, 1.7, .7)])]);
      m.position.set(x, -3 + r() * 16, z); scene.add(m); rocks.push({ m, y: m.position.y, i });
    }
    movers.push((dt, t) => {
      for (const b of balloons) b.g.position.set(b.x + Math.sin(t * .07 + b.i * 2) * 5, b.y + Math.sin(t * .4 + b.i) * 1.2, b.z + Math.cos(t * .06 + b.i) * 4);
      for (const o of rocks) { o.m.position.y = o.y + Math.sin(t * .6 + o.i) * .8; o.m.rotation.y += dt * .08; }
    });
  });
}
