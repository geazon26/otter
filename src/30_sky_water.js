/* ===== Ciel, lumière, cycle jour/nuit ===== */
const skyU = { uTop: { value: col(0x3f8fd8) }, uHor: { value: col(0xcdeaf0) }, uSunDir: { value: new THREE.Vector3(.4, .7, .3).normalize() }, uSunCol: { value: col(0xfff0cc) }, uNight: { value: 0 }, uTime };
const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 40, 24), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
  vertexShader: 'varying vec3 vD; void main(){vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform vec3 uTop,uHor,uSunDir,uSunCol; uniform float uNight,uTime; varying vec3 vD;
  float h21(vec2 p){p=fract(p*vec2(234.34,435.345));p+=dot(p,p+34.23);return fract(p.x*p.y);}
  float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
  float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+1.7;a*=.5;}return s;}
  void main(){ vec3 d=normalize(vD); float y=max(d.y,0.);
    vec3 c=mix(uHor,uTop,pow(y,.55));
    float sd=max(dot(d,uSunDir),0.);
    c+=uSunCol*(pow(sd,900.)*3.+pow(sd,12.)*.22);
    if(uNight>0.01){ vec2 sp=d.xz/(d.y+0.35)*120.; vec2 id=floor(sp); float st=step(0.985,h21(id))*smoothstep(.35,.0,length(fract(sp)-.5));
      c+=vec3(st*uNight*(0.7+0.3*sin(uTime*2.+h21(id)*30.)))*smoothstep(0.02,0.2,d.y);
      float md=dot(d,normalize(vec3(-uSunDir.x,max(-uSunDir.y,.25),-uSunDir.z))); c+=vec3(.9,.95,1.)*uNight*(smoothstep(.9993,.9996,md)+pow(max(md,0.),200.)*.18); }
    if(d.y>0.){ vec2 p=d.xz/(d.y+0.12)*1.4+vec2(uTime*.006,uTime*.002);
      float cl=smoothstep(.57,.86,fb(p)); float sh=fb(p+uSunDir.xz*.12);
      vec3 cc=mix(uHor*1.02+uSunCol*.16, mix(uHor,uTop,.45)*.82, smoothstep(.45,.8,sh));
      c=mix(c,cc,cl*smoothstep(0.,.18,d.y)*.92); }
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`
}));
sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);
const hemi = new THREE.HemisphereLight(0xcfeaff, 0x556b38, 1.35); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff1d0, 2.3); scene.add(sun, sun.target);
sun.castShadow = true; sun.shadow.mapSize.setScalar(MOBILE ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -38, right: 38, top: 38, bottom: -38, near: 10, far: 300 });
sun.shadow.bias = -.0004; sun.shadow.normalBias = .12; sun.shadow.radius = 3;
sun.shadow.camera.layers.enable(1);
/* heure : 0 = minuit, .25 = aube, .5 = midi, .75 = crépuscule */
const SKY_KEYS = [
  [0, 0x0a1433, 0x2a3c66, 0x9db8ff, .7, .55], [.2, 0x121f48, 0x46497c, 0x9db8ff, .7, .55], [.27, 0x5a78bd, 0xffb48c, 0xffb377, 2.2, .75],
  [.37, 0x3c86d2, 0xd8e8ea, 0xffe7c0, 3.1, .95], [.55, 0x2f74c6, 0xc4dcea, 0xffe9c2, 3.0, 1], [.63, 0x3a70b8, 0xffdcae, 0xffcb82, 3.25, .85], [.68, 0x4670b4, 0xffc890, 0xffc375, 3.3, .85], [.76, 0x565a9c, 0xff9a66, 0xff8a46, 2.4, .7],
  [.83, 0x1c2756, 0x6e5480, 0xa0b0ff, .8, .6], [1, 0x0a1433, 0x2a3c66, 0x9db8ff, .7, .55]];
const kc = new THREE.Color(), fogBase = new THREE.Color();
let nightness = 0;
function updateSky(tod, focus) {
  let i = 0; while (tod > SKY_KEYS[i + 1][0]) i++;
  const a = SKY_KEYS[i], b = SKY_KEYS[i + 1], t = (tod - a[0]) / (b[0] - a[0]);
  skyU.uTop.value.set(a[1]).lerp(kc.set(b[1]), t); skyU.uHor.value.set(a[2]).lerp(kc.set(b[2]), t);
  sun.color.set(a[3]).lerp(kc.set(b[3]), t); sun.intensity = lerp(a[4], b[4], t); hemi.intensity = lerp(a[5], b[5], t);
  const ang = (tod - .25) * TAU, elev = Math.sin(ang);
  skyU.uSunDir.value.set(Math.cos(ang) * .8, elev * .66, .42).normalize();
  skyU.uSunCol.value.copy(sun.color).multiplyScalar(elev > -.08 ? 1 : .1);
  nightness = smooth(.12, -.2, elev); skyU.uNight.value = nightness; uSun.value = 1 - nightness * .8;
  const ld = skyU.uSunDir.value, up = elev > 0 ? 1 : -1;
  hemi.color.copy(skyU.uTop.value).lerp(kc.set(0xffffff), .55); hemi.groundColor.set(0x6e5a32);
  sun.position.set(focus.x + ld.x * up * 110, Math.max(Math.abs(ld.y), .3) * 120, focus.z + ld.z * up * 110);
  sun.target.position.copy(focus);
  fogBase.copy(skyU.uHor.value);
}

/* ===== Eau ===== */
function makeNormalMap() {
  const N = 256, data = new Uint8Array(N * N * 4), waves = [], r = rng(5);
  for (let i = 0; i < 26; i++) { const kx = Math.round((r() - .5) * 18), ky = Math.round((r() - .5) * 18); if (kx || ky) waves.push([kx, ky, r() * TAU, 1 / Math.pow(Math.hypot(kx, ky), 1.55)]); }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let gx = 0, gy = 0;
    for (const [kx, ky, p, a] of waves) { const c = Math.cos(TAU * (kx * x + ky * y) / N + p) * a; gx += c * kx; gy += c * ky; }
    const o = (y * N + x) * 4; data[o] = clamp(128 + gx * 55, 0, 255); data[o + 1] = clamp(128 + gy * 55, 0, 255); data[o + 2] = 255; data[o + 3] = 255;
  }
  const t = new THREE.DataTexture(data, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
function buildWater() {
  const N = 512, data = new Uint16Array(N * N * 4), H = THREE.DataUtils.toHalfFloat;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = GX0 + (i + .5) / N * 720, z = GZ0 + (j + .5) / N * 780, o = (j * N + i) * 4;
    const [riv, ri] = riverInfo(x, z); let fx = 0, fz = 0;
    if (riv < 6) { const a = RIVER[ri], b = RIVER[ri + 1], l = Math.hypot(b.x - a.x, b.z - a.z), k = smooth(6, -6, riv); fx = (b.x - a.x) / l * k; fz = (b.z - a.z) / l * k; }
    const sea = smooth(20, -25, coastZ(x) - z);
    data[o] = H(heightAt(x, z)); data[o + 1] = H(fx * (1 - sea)); data[o + 2] = H(fz * (1 - sea)); data[o + 3] = H(sea);
  }
  const info = new THREE.DataTexture(data, N, N, THREE.RGBAFormat, THREE.HalfFloatType);
  info.magFilter = info.minFilter = THREE.LinearFilter; info.needsUpdate = true;
  const u = { uInfo: { value: info }, uNorm: { value: makeNormalMap() }, uTime, uTop: skyU.uTop, uHor: skyU.uHor, uSunDir: skyU.uSunDir, uSunCol: skyU.uSunCol, uSun, fogColor: { value: scene.fog.color }, fogDensity: { value: .0032 },
    uBack: { value: null }, uRefl: { value: null }, uReflM: { value: new THREE.Matrix4() }, uRes: { value: new THREE.Vector2(1, 1) }, uHasRefl: { value: 1 }, uMagic: { value: 1 } };
  const g = new THREE.PlaneGeometry(1800, 1800, 300, 300); g.rotateX(-Math.PI / 2);
  const m = new THREE.ShaderMaterial({
    uniforms: u, side: THREE.DoubleSide,
    vertexShader: `uniform sampler2D uInfo; uniform float uTime; uniform mat4 uReflM; varying vec3 vW; varying float vD; varying vec4 vR;
    void main(){ vec4 w=modelMatrix*vec4(position,1.); vec2 uv=(w.xz-vec2(-360.,-360.))/vec2(720.,780.);
      vec4 inf=texture2D(uInfo,uv); float sea=inf.a;
      w.y += sea*(sin(w.z*.16+uTime*1.3+w.x*.05)*.24+sin(w.x*.23-uTime*.9)*.1)*smoothstep(0.,-4.,inf.r)
             + sin(w.x*.5+uTime*1.4)*sin(w.z*.43+uTime*1.1)*.022;
      vW=w.xyz; vR=uReflM*vec4(w.x,0.,w.z,1.); vec4 mv=viewMatrix*w; vD=-mv.z; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform sampler2D uInfo,uNorm,uBack,uRefl; uniform vec2 uRes; uniform float uTime,uSun,fogDensity,uHasRefl,uMagic; uniform vec3 uTop,uHor,uSunDir,uSunCol,fogColor; varying vec3 vW; varying float vD; varying vec4 vR;
    void main(){
      vec2 uv=(vW.xz-vec2(-360.,-360.))/vec2(720.,780.); vec4 inf=texture2D(uInfo,uv);
      vec2 scr=gl_FragCoord.xy/uRes; vec4 back0=texture2D(uBack,scr);
      float depth=-inf.r; if(depth<-0.12 || depth>30. || back0.a < vD-.02) discard;
      vec2 flow=inf.gb; float sea=inf.a; vec2 p=vW.xz;
      float ph1=fract(uTime*.11), ph2=fract(uTime*.11+.5), wg=abs(1.-2.*ph1);
      vec2 f1=texture2D(uNorm,p*.06-flow*ph1*.95+vec2(uTime*.006,0.)).xy, f2=texture2D(uNorm,p*.06-flow*ph2*.95+vec2(.37,.61+uTime*.005)).xy;
      vec2 n=mix(f1,f2,wg)*2.-1.;
      vec2 n2=texture2D(uNorm,p*.21+vec2(-uTime*.019,uTime*.015)).xy*2.-1.;
      vec2 n3=texture2D(uNorm,p*.012+vec2(uTime*.008,uTime*.011)).xy*2.-1.;
      float amp=1./(1.+vD*.012);
      vec2 slope=(n*.17+n2*.085+n3*(.05+.25*sea))*amp;
      vec3 N=normalize(vec3(-slope.x,1.,-slope.y));
      vec3 V=normalize(cameraPosition-vW);
      vec2 duv=slope*.09*min(1.,back0.a-vD)*clamp(14./vD,0.,1.);
      vec4 back=texture2D(uBack,scr+duv); if(back.a<vD) { back=back0; duv=vec2(0.); }
      vec3 c;
      if(!gl_FrontFacing){
        float k=max(dot(V,-N),0.); float win=smoothstep(.55,.78,k);
        vec3 above=texture2D(uBack,scr+slope*.2).rgb*vec3(.82,1.,1.);
        c=mix(vec3(.012,.13,.16)*(.35+.65*uSun), above, win);
        c+=uSunCol*pow(max(dot(reflect(-V,-N),vec3(uSunDir.x,-uSunDir.y,uSunDir.z)),0.),40.)*.35;
        float uw=1.-exp(-.03*.03*vD*vD); c=mix(c,fogColor,uw*(1.-win*.7));
      } else {
        float thick=max(back.a-vD,0.);
        vec3 trans=exp(-thick*mix(vec3(.30,.11,.115),vec3(.34,.13,.075),sea));
        vec3 scat=mix(vec3(.016,.105,.075),vec3(.006,.085,.15),sea)*(.2+.8*uSun);
        vec3 under=back.rgb*trans*.95 + scat*(1.-exp(-thick*.3));
        float fr=.02+.98*pow(1.-max(dot(N,V),0.),5.);
        vec3 rd=reflect(-V,N); rd.y=abs(rd.y);
        vec3 skyc=mix(uHor,uTop,pow(rd.y,.5));
        vec3 refl=skyc;
        if(uHasRefl>.5){ vec2 ruv=vR.xy/vR.w + slope*vec2(.11,.2); refl=texture2D(uRefl,clamp(ruv,.002,.998)).rgb; }
        c=mix(under,refl,clamp(fr*1.25+.04,0.,.92));
        float rs=max(dot(rd,uSunDir),0.);
        c+=uSunCol*(pow(rs,420.)*5.+pow(rs,60.)*.14)*step(0.,uSunDir.y);
        float fn=texture2D(uNorm,p*.13+vec2(uTime*.021,-uTime*.014)).x+texture2D(uNorm,p*.37-vec2(uTime*.03,0.)).y-1.;
        float lace=smoothstep(.04,.3,texture2D(uNorm,p*.29+flow*-uTime*.2+vec2(0.,uTime*.02)).x-.5);
        float edge=(1.-smoothstep(0.,.2+sea*.5,depth+fn*.5))*(.35+.65*lace);
        float bands=sea*(1.-smoothstep(.3,2.6,depth))*smoothstep(.7,.98,sin(depth*4.6+uTime*1.9+fn*3.))*(.35+.65*lace)*.8;
        float streak=length(flow)*smoothstep(.22,.45,mix(f1.x,f2.x,wg)-.5)*.1;
        float foam=clamp(edge*.6+bands+streak,0.,1.);
        c=mix(c,vec3(.9,.95,.92)*(.3+.7*uSun),foam);
        /* rivière magique : une eau qui luit et scintille */
        float mz=1.-smoothstep(30.,95.,distance(vW.xz*vec2(.62,1.),vec2(132.,-150.)*vec2(.62,1.)))*uMagic;
        if(mz>0.){ float w1=sin(vW.x*.19+uTime*.7+sin(vW.z*.23-uTime*.4)*2.); c+=mz*mix(vec3(.02,.16,.19),vec3(.14,.05,.22),.5+.5*w1)*(.55+.45*fn);
          vec2 cell=floor(vW.xz*2.2); float h=fract(sin(dot(cell,vec2(127.1,311.7)))*43758.5453); vec2 fp=fract(vW.xz*2.2)-.5;
          c+=mz*vec3(.8,.95,1.)*step(.955,h)*smoothstep(.2,.03,length(fp))*pow(max(sin(uTime*2.2+h*90.),0.),4.)*1.3; }
        c=mix(back0.rgb,c,smoothstep(-.1,.3,depth+fn*.12));
        float fog=1.-exp(-fogDensity*fogDensity*vD*vD); c=mix(c,fogColor,fog);
      }
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 1; fxScene.add(mesh);
  return u;
}

/* ===== Particules ===== */
const PN = 1600, pPos = new Float32Array(PN * 3), pCol = new Float32Array(PN * 4), pSize = new Float32Array(PN), parts = [];
for (let i = 0; i < PN; i++) parts.push({ life: 0 });
let pi = 0;
const pGeo = new THREE.BufferGeometry();
pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3)); pGeo.setAttribute('pc', new THREE.BufferAttribute(pCol, 4)); pGeo.setAttribute('ps', new THREE.BufferAttribute(pSize, 1));
const pMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { uScale: { value: 1 } },
  vertexShader: 'attribute vec4 pc; attribute float ps; uniform float uScale; varying vec4 vC; void main(){vC=pc; vec4 mv=modelViewMatrix*vec4(position,1.); gl_PointSize=min(ps*uScale/-mv.z,64.); gl_Position=projectionMatrix*mv;}',
  fragmentShader: 'varying vec4 vC; void main(){float d=length(gl_PointCoord-.5); if(d>.5)discard; gl_FragColor=vec4(vC.rgb,vC.a*smoothstep(.5,.2,d));\n#include <colorspace_fragment>\n}'
});
const points = new THREE.Points(pGeo, pMat); points.frustumCulled = false; points.renderOrder = 8; fxScene.add(points);
function emit(x, y, z, o = {}) {
  const p = parts[pi]; pi = (pi + 1) % PN;
  const s = o.spread || 0, c = col(o.color || 0xffffff);
  Object.assign(p, { x: x + (Math.random() - .5) * s, y: y + (Math.random() - .5) * s * .4, z: z + (Math.random() - .5) * s,
    vx: (Math.random() - .5) * (o.vr || 0), vy: (o.vy || 0) * (.6 + Math.random() * .8), vz: (Math.random() - .5) * (o.vr || 0),
    g: o.g || 0, life: o.life || 1, max: o.life || 1, size: (o.size || .2) * (.7 + Math.random() * .6), r: c.r, gg: c.g, b: c.b, a: o.alpha || .9, water: o.water });
}
function updateParticles(dt) {
  pMat.uniforms.uScale.value = innerHeight * pixelRatio * .9;
  for (let i = 0; i < PN; i++) {
    const p = parts[i];
    if (p.life <= 0) { pSize[i] = 0; continue; }
    p.life -= dt; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    if (p.water === 'bubble' && p.y > -.05) p.life = 0;
    if (p.water === 'float' && p.y < .03) { p.y = .03; p.vy = 0; p.vx *= .98; p.vz *= .98; }
    pPos[i * 3] = p.x; pPos[i * 3 + 1] = p.y; pPos[i * 3 + 2] = p.z;
    const f = Math.min(1, p.life / p.max * 2, (p.max - p.life) * 6);
    pCol[i * 4] = p.r; pCol[i * 4 + 1] = p.gg; pCol[i * 4 + 2] = p.b; pCol[i * 4 + 3] = p.a * Math.max(0, f);
    pSize[i] = p.size;
  }
  pGeo.attributes.position.needsUpdate = pGeo.attributes.pc.needsUpdate = pGeo.attributes.ps.needsUpdate = true;
}
function splash(x, z, k = 1) {
  for (let i = 0; i < 26 * k; i++) emit(x, .05, z, { spread: .9, vr: 4 * k, vy: 4 * k, g: 11, life: .8, size: .16, color: 0xe8fbff });
  addRipple(x, z, 3.5 * k);
}
/* Ronds dans l'eau */
const ripples = [];
{ const g = new THREE.RingGeometry(.82, 1, 28); g.rotateX(-Math.PI / 2);
  for (let i = 0; i < 40; i++) { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xdffcff, transparent: true, opacity: 0, depthWrite: false })); m.visible = false; m.renderOrder = 6; fxScene.add(m); ripples.push({ m, life: 0 }); } }
let rip = 0;
function addRipple(x, z, size = 2) { const r = ripples[rip]; rip = (rip + 1) % ripples.length; r.life = 1; r.size = size; r.m.position.set(x, .07, z); r.m.visible = true; }
function updateRipples(dt) { for (const r of ripples) if (r.life > 0) { r.life -= dt * .8; r.m.scale.setScalar(.4 + (1 - r.life) * r.size); r.m.material.opacity = Math.max(0, r.life) * .45; if (r.life <= 0) r.m.visible = false; } }
