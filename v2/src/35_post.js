/* ===== v2 : rendu « maquette » — reflets, occlusion ambiante, halo, flou de profondeur, étalonnage ===== */
const Post = (() => {
  const floatOK = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float');
  const type = floatOK ? THREE.HalfFloatType : THREE.UnsignedByteType;
  const rt = (depth, samples = 0) => new THREE.WebGLRenderTarget(4, 4, { type, depthBuffer: depth, samples });
  const main = rt(true, MOBILE ? 2 : 4); main.depthTexture = new THREE.DepthTexture(4, 4); main.depthTexture.type = THREE.UnsignedIntType;
  const back = rt(false), refl = rt(true), bA = rt(false), bB = rt(false), bC = rt(false), bD = rt(false);
  const aoA = rt(false), aoB = rt(false), dA = rt(false), dB = rt(false);
  const quad = new THREE.Mesh(new THREE.BufferGeometry(), null); quad.geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); quad.frustumCulled = false;
  const qScene = new THREE.Scene(); qScene.add(quad); const qCam = new THREE.Camera();
  const pass = (frag, uniforms) => new THREE.ShaderMaterial({ uniforms, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vU; void main(){vU=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 vU;\n' + frag });
  const draw = (mat, target) => { quad.material = mat; renderer.setRenderTarget(target); renderer.render(qScene, qCam); };
  const uNear = { value: .2 }, uFar = { value: 1600 };
  const LIN = 'uniform sampler2D tD; uniform float near,far; float lin(vec2 u){ float d=texture2D(tD,u).r; return d>=1. ? 6e4 : (near*far)/(far-d*(far-near)); }\n';
  const copyM = pass(LIN + `uniform sampler2D tC; void main(){ gl_FragColor=vec4(texture2D(tC,vU).rgb, lin(vU)); }`,
    { tC: { value: main.texture }, tD: { value: main.depthTexture }, near: uNear, far: uFar });
  /* creux et contacts : chaque paire d'échantillons opposés compare le centre à la moyenne (en 1/z, les plans restent neutres) */
  const aoM = pass(LIN + `uniform float proj; uniform vec2 px;
    void main(){ float z=lin(vU); if(z>80.){ gl_FragColor=vec4(1.); return; }
      float r=clamp(proj*.75/z, 3., 56.); float a=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.283; float occ=0.;
      for(int i=0;i<8;i++){ float k=(float(i)+.5)/8.; float an=a+float(i)*2.4; vec2 o=vec2(cos(an),sin(an))*r*sqrt(k)*px;
        float p=lin(vU+o), q=lin(vU-o); float zh=2./(1./p+1./q); float d=z-zh-.02-z*.002;
        occ+=clamp(d*6./(.5+z*.06),0.,1.)*(1.-smoothstep(.9,2.6,z-min(p,q))); }
      gl_FragColor=vec4(vec3(clamp(1.-occ/5.5,0.,1.)),1.); }`,
    { tD: { value: main.depthTexture }, near: uNear, far: uFar, proj: { value: 800 }, px: { value: new THREE.Vector2() } });
  const brightM = pass(`uniform sampler2D tC; uniform vec2 px; uniform float th;
    void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec2 o=vec2(i<2?-1.:1., mod(float(i),2.)<.5?-1.:1.); c+=texture2D(tC,vU+o*px).rgb; } c*=.25;
      float l=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(min(c*smoothstep(th,th+.7,l),vec3(4.)),1.); }`,
    { tC: { value: main.texture }, px: { value: new THREE.Vector2() }, th: { value: .8 } });
  const blurM = pass(`uniform sampler2D tC; uniform vec2 dir;
    void main(){ vec3 c=texture2D(tC,vU).rgb*.227; c+=(texture2D(tC,vU+dir*1.385).rgb+texture2D(tC,vU-dir*1.385).rgb)*.316; c+=(texture2D(tC,vU+dir*3.231).rgb+texture2D(tC,vU-dir*3.231).rgb)*.07; gl_FragColor=vec4(c,1.); }`,
    { tC: { value: null }, dir: { value: new THREE.Vector2() } });
  const finalM = pass(LIN + `uniform sampler2D tC,tB1,tB2,tAO,tF; uniform float uTime,uUnder,uNight,uWarm,uFocus,uDof,uAO; uniform vec2 uSunS; uniform float uRays,uSat; uniform vec3 uTint,uLift;
    vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
    float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
    void main(){
      vec2 uv=vU; if(uUnder>.5) uv+=vec2(sin(uv.y*22.+uTime*2.1),cos(uv.x*19.+uTime*1.7))*.0028;
      float z=lin(uv);
      vec3 c=texture2D(tC,uv).rgb;
      /* mise au point sur la loutre : le proche et le lointain fondent comme sur une photo de maquette */
      float coc=max(smoothstep(uFocus*1.9+3.,uFocus*4.5+16.,z), 1.-smoothstep(uFocus*.25,uFocus*.6,z));
      coc=clamp(max(coc, smoothstep(.37,.53,abs(vU.y-.47))*.55),0.,1.)*uDof;
      if(uAO>0.){ float ao=texture2D(tAO,uv).r; c*=mix(vec3(1.), mix(vec3(.34,.25,.33),vec3(1.),ao), uAO*(1.-coc)); }
      if(uDof>0.) c=mix(c, texture2D(tF,uv).rgb, smoothstep(0.,.8,coc));
      vec3 b=texture2D(tB1,uv).rgb*.55+texture2D(tB2,uv).rgb*.8; c+=b*(.6+uNight*.5);
      if(uRays>.01){ vec2 d=(uSunS-vU)/14.; vec2 q=vU; float acc=0., w=1.; for(int i=0;i<14;i++){ q+=d; acc+=dot(texture2D(tB2,q).rgb,vec3(.33))*w; w*=.9; } c+=vec3(1.,.78,.45)*acc*.11*uRays; }
      if(uUnder>.5){ float ray=pow(.5+.5*sin(vU.x*23.+vU.y*6.+uTime*.6)*sin(vU.x*11.-uTime*.4),3.); c+=vec3(.05,.2,.2)*ray*smoothstep(.25,1.,vU.y)*(1.-uNight); }
      c=aces(c*1.18);
      float l=dot(c,vec3(.2126,.7152,.0722));
      c+=mix(vec3(-.004,.004,.022),vec3(.034,.012,-.03),smoothstep(.1,.75,l))*uWarm;
      c=max(mix(vec3(l),c,uSat),0.);
      c=c*uTint+uLift*(1.-c);
      c=pow(clamp(c,0.,1.),vec3(1./2.2)); c=mix(c, c*c*(3.-2.*c), .2);
      vec2 v=vU-.5; c*=1.-dot(v,v)*.5;
      c+=(h21(floor(gl_FragCoord.xy*.5))-.5)*.022;
      gl_FragColor=vec4(c,1.); }`,
    { tC: { value: main.texture }, tD: { value: main.depthTexture }, near: uNear, far: uFar, tB1: { value: bA.texture }, tB2: { value: bD.texture }, tAO: { value: aoA.texture }, tF: { value: dA.texture },
      uTime, uUnder: { value: 0 }, uNight: { value: 0 }, uWarm: { value: 1 }, uFocus: { value: 10 }, uDof: { value: 1 }, uAO: { value: 1 }, uSunS: { value: new THREE.Vector2() }, uRays: { value: 0 }, uSat: { value: 1.16 }, uTint: { value: new THREE.Vector3(1, 1, 1) }, uLift: { value: new THREE.Vector3() } });

  const reflCam = new THREE.PerspectiveCamera(); const dir = new THREE.Vector3(), up = new THREE.Vector3(), tgt = new THREE.Vector3(), foc = new THREE.Vector3();
  const bias = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
  const size = new THREE.Vector2(); let W = 0, H = 0, quality = MOBILE ? 1 : 2, frameNo = 0;
  function resize() {
    renderer.getDrawingBufferSize(size); if (size.x === W && size.y === H) return; W = size.x; H = size.y;
    main.setSize(W, H); back.setSize(W, H);
    /* certains téléphones refusent l'anticrénelage en flottant : on le retire plutôt que d'afficher du noir */
    const gl = renderer.getContext(); renderer.setRenderTarget(main);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { main.samples = 0; main.dispose(); }
    const k = quality > 1 ? .5 : .33; refl.setSize(Math.ceil(W * k), Math.ceil(H * k));
    bA.setSize(W >> 2, H >> 2); bB.setSize(W >> 2, H >> 2); bC.setSize(W >> 3, H >> 3); bD.setSize(W >> 3, H >> 3);
    aoA.setSize(W >> 1, H >> 1); aoB.setSize(W >> 1, H >> 1); dA.setSize(W >> 1, H >> 1); dB.setSize(W >> 1, H >> 1);
  }
  function blur(src, tmp, out, w, h) { blurM.uniforms.tC.value = src.texture; blurM.uniforms.dir.value.set(1 / w, 0); draw(blurM, tmp); blurM.uniforms.tC.value = tmp.texture; blurM.uniforms.dir.value.set(0, 1 / h); draw(blurM, out); }
  function glow() {
    brightM.uniforms.tC.value = main.texture; brightM.uniforms.px.value.set(1 / W, 1 / H); draw(brightM, bA); blur(bA, bB, bA, W >> 2, H >> 2); blur(bA, bB, bA, W >> 2, H >> 2);
    blur(bA, bC, bD, W >> 3, H >> 3); blur(bD, bC, bD, W >> 3, H >> 3);
  }
  /* occlusion et copie floue, puis composition */
  function finish(cam, focus, dof) {
    const u = finalM.uniforms;
    u.uFocus.value = clamp(focus, 3, 45); u.uDof.value = quality > 0 ? dof : 0; u.uAO.value = quality > 0 ? .9 : 0;
    if (quality > 0) {
      aoM.uniforms.px.value.set(1 / W, 1 / H); aoM.uniforms.proj.value = H / (2 * Math.tan(cam.fov * Math.PI / 360));
      draw(aoM, aoA); blur(aoA, aoB, aoA, (W >> 1) * .8, (H >> 1) * .8);
      blur(main, dB, dA, (W >> 1) * .75, (H >> 1) * .75); blur(dA, dB, dA, (W >> 1) * .55, (H >> 1) * .55);
    }
    draw(finalM, null);
  }
  return {
    grade(g) { const u = finalM.uniforms; u.uTint.value.set(...g.tint); u.uLift.value.set(...g.lift); u.uSat.value = g.sat; },
    get quality() { return quality; }, set quality(q) { quality = q; W = 0; },
    resize,
    render(waterU, under) {
      resize(); frameNo++; uNear.value = camera.near; uFar.value = camera.far;
      /* sur téléphone, ombres et reflets sont recalculés une image sur deux, en alternance */
      renderer.shadowMap.needsUpdate = quality > 1 || frameNo % 2 === 0 || frameNo < 3;
      renderer.setRenderTarget(main); renderer.autoClear = true; renderer.render(scene, camera);
      const wantRefl = !under && quality > 0 && camera.position.y < 45;
      waterU.uHasRefl.value = wantRefl ? 1 : 0;
      if (wantRefl && (quality > 1 || frameNo % 2 === 1 || !this.had)) {
        camera.getWorldDirection(dir); up.set(0, 1, 0).applyQuaternion(camera.quaternion);
        reflCam.position.set(camera.position.x, -camera.position.y, camera.position.z); dir.y *= -1; up.y *= -1;
        reflCam.up.copy(up); tgt.copy(reflCam.position).add(dir); reflCam.lookAt(tgt); reflCam.projectionMatrix.copy(camera.projectionMatrix); reflCam.updateMatrixWorld();
        waterU.uReflM.value.copy(bias).multiply(reflCam.projectionMatrix).multiply(reflCam.matrixWorldInverse);
        clipPlane.constant = .06; renderer.setRenderTarget(refl); renderer.render(scene, reflCam); clipPlane.constant = 1e6;
      }
      this.had = wantRefl;
      draw(copyM, back);
      waterU.uBack.value = back.texture; waterU.uRefl.value = refl.texture; waterU.uRes.value.set(W, H);
      renderer.autoClear = false; renderer.setRenderTarget(main); renderer.render(fxScene, camera); renderer.autoClear = true;
      glow();
      const u = finalM.uniforms; u.uUnder.value = under ? 1 : 0; u.uNight.value = nightness; u.uWarm.value = 1 - nightness;
      tgt.copy(skyU.uSunDir.value).multiplyScalar(500).add(camera.position).project(camera);
      camera.getWorldDirection(dir);
      u.uSunS.value.set(tgt.x * .5 + .5, tgt.y * .5 + .5);
      u.uRays.value = under ? 0 : smooth(.35, .9, dir.dot(skyU.uSunDir.value)) * (1 - nightness);
      if (G.started) foc.copy(player.pos); else foc.set(HOME.x - 9, 1.5, HOME.z);
      finish(camera, camera.position.distanceTo(foc), under ? .35 : G.cine?.type === 'jeu' ? 0 : G.started ? 1 : .8);
    },
    /* scène d'intérieur : décor + halo, sans eau */
    renderInside(sc, cam2) {
      resize(); renderer.shadowMap.needsUpdate = true; uNear.value = cam2.near; uFar.value = cam2.far;
      renderer.setRenderTarget(main); renderer.render(sc, cam2); glow();
      const u = finalM.uniforms; u.uUnder.value = 0; u.uNight.value = .35; u.uWarm.value = .8; u.uRays.value = 0;
      finish(cam2, cam2.position.distanceTo(foc.set(0, .8, -1.4)), .7);
    }
  };
})();
