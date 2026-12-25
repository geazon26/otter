/* ===== Chaîne de rendu : décor → reflets → eau → halo lumineux → étalonnage chaud ===== */
const Post = (() => {
  const floatOK = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float');
  const type = floatOK ? THREE.HalfFloatType : THREE.UnsignedByteType;
  const rt = (depth, samples = 0) => { const t = new THREE.WebGLRenderTarget(4, 4, { type, depthBuffer: depth, samples }); return t; };
  const main = rt(true, MOBILE ? 2 : 4); main.depthTexture = new THREE.DepthTexture(4, 4); main.depthTexture.type = THREE.UnsignedIntType;
  const back = rt(false), refl = rt(true), bA = rt(false), bB = rt(false), bC = rt(false), bD = rt(false);
  const quad = new THREE.Mesh(new THREE.BufferGeometry(), null); quad.geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); quad.frustumCulled = false;
  const qScene = new THREE.Scene(); qScene.add(quad); const qCam = new THREE.Camera();
  const pass = (frag, uniforms) => new THREE.ShaderMaterial({ uniforms, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vU; void main(){vU=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 vU;\n' + frag });
  const draw = (mat, target) => { quad.material = mat; renderer.setRenderTarget(target); renderer.render(qScene, qCam); };
  const copyM = pass(`uniform sampler2D tC,tD; uniform float near,far;
    void main(){ float d=texture2D(tD,vU).r; float z=(near*far)/(far-d*(far-near)); gl_FragColor=vec4(texture2D(tC,vU).rgb, d>=1. ? 6e4 : z); }`,
    { tC: { value: main.texture }, tD: { value: main.depthTexture }, near: { value: camera.near }, far: { value: camera.far } });
  const brightM = pass(`uniform sampler2D tC; uniform vec2 px; uniform float th;
    void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec2 o=vec2(i<2?-1.:1., mod(float(i),2.)<.5?-1.:1.); c+=texture2D(tC,vU+o*px).rgb; } c*=.25;
      float l=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(min(c*smoothstep(th,th+.7,l),vec3(4.)),1.); }`,
    { tC: { value: main.texture }, px: { value: new THREE.Vector2() }, th: { value: .85 } });
  const blurM = pass(`uniform sampler2D tC; uniform vec2 dir;
    void main(){ vec3 c=texture2D(tC,vU).rgb*.227; c+=(texture2D(tC,vU+dir*1.385).rgb+texture2D(tC,vU-dir*1.385).rgb)*.316; c+=(texture2D(tC,vU+dir*3.231).rgb+texture2D(tC,vU-dir*3.231).rgb)*.07; gl_FragColor=vec4(c,1.); }`,
    { tC: { value: null }, dir: { value: new THREE.Vector2() } });
  const finalM = pass(`uniform sampler2D tC,tB1,tB2; uniform float uTime,uUnder,uNight,uWarm; uniform vec2 uSunS; uniform float uRays;
    vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
    void main(){
      vec2 uv=vU; if(uUnder>.5) uv+=vec2(sin(uv.y*22.+uTime*2.1),cos(uv.x*19.+uTime*1.7))*.0028;
      vec3 c=texture2D(tC,uv).rgb;
      vec3 b=texture2D(tB1,uv).rgb*.55+texture2D(tB2,uv).rgb*.8; c+=b*(.55+uNight*.5);
      if(uRays>.01){ vec2 d=(uSunS-vU)/14.; vec2 q=vU; float acc=0., w=1.; for(int i=0;i<14;i++){ q+=d; acc+=dot(texture2D(tB2,q).rgb,vec3(.33))*w; w*=.9; } c+=vec3(1.,.78,.45)*acc*.11*uRays; }
      if(uUnder>.5){ float ray=pow(.5+.5*sin(vU.x*23.+vU.y*6.+uTime*.6)*sin(vU.x*11.-uTime*.4),3.); c+=vec3(.05,.2,.2)*ray*smoothstep(.25,1.,vU.y)*(1.-uNight); }
      c=aces(c*.96);
      float l=dot(c,vec3(.2126,.7152,.0722));
      c+=mix(vec3(-.006,.006,.022),vec3(.028,.008,-.026),smoothstep(.1,.75,l))*uWarm;
      c=mix(vec3(l),c,1.07);
      c=pow(clamp(c,0.,1.),vec3(1./2.2)); c=mix(c, c*c*(3.-2.*c), .18);
      vec2 v=vU-.5; c*=1.-dot(v,v)*.42;
      c+=(fract(sin(dot(vU*913.7+uTime,vec2(12.9898,78.233)))*43758.5)-.5)/180.;
      gl_FragColor=vec4(c,1.); }`,
    { tC: { value: main.texture }, tB1: { value: bA.texture }, tB2: { value: bD.texture }, uTime, uUnder: { value: 0 }, uNight: { value: 0 }, uWarm: { value: 1 }, uSunS: { value: new THREE.Vector2() }, uRays: { value: 0 } });

  const reflCam = new THREE.PerspectiveCamera(); const dir = new THREE.Vector3(), up = new THREE.Vector3(), tgt = new THREE.Vector3();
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
  }
  function blur(src, tmp, out, w, h) { blurM.uniforms.tC.value = src.texture; blurM.uniforms.dir.value.set(1 / w, 0); draw(blurM, tmp); blurM.uniforms.tC.value = tmp.texture; blurM.uniforms.dir.value.set(0, 1 / h); draw(blurM, out); }
  function glow() {
    brightM.uniforms.tC.value = main.texture; brightM.uniforms.px.value.set(1 / W, 1 / H); draw(brightM, bA); blur(bA, bB, bA, W >> 2, H >> 2); blur(bA, bB, bA, W >> 2, H >> 2);
    blur(bA, bC, bD, W >> 3, H >> 3); blur(bD, bC, bD, W >> 3, H >> 3);
  }
  return {
    get quality() { return quality; }, set quality(q) { quality = q; W = 0; },
    resize,
    render(waterU, under) {
      resize(); frameNo++;
      /* sur téléphone, ombres et reflets sont recalculés une image sur deux, en alternance */
      renderer.shadowMap.needsUpdate = quality > 1 || frameNo % 2 === 0 || frameNo < 3;
      renderer.setRenderTarget(main); renderer.autoClear = true; renderer.render(scene, camera);
      /* reflets : la scène vue depuis sous la surface */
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
      draw(finalM, null);
    },
    /* scène d'intérieur : décor + halo, sans eau */
    renderInside(sc, cam2) {
      resize(); renderer.shadowMap.needsUpdate = true;
      renderer.setRenderTarget(main); renderer.render(sc, cam2); glow();
      const u = finalM.uniforms; u.uUnder.value = 0; u.uNight.value = .35; u.uWarm.value = .8; u.uRays.value = 0; draw(finalM, null);
    }
  };
})();
