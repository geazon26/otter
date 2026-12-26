/* ===== v2 : loutres tricotées, couture ventrale et yeux en boutons ===== */
skinMat.onBeforeCompile = s => {
  s.vertexShader = 'varying vec3 vK; varying vec3 vKN;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvK=position; vKN=normal;');
  s.fragmentShader = rimPatch(`varying vec3 vK; varying vec3 vKN;
    float knit(vec2 p){ p*=vec2(21.,24.); float x=abs(fract(p.x)-.5)*2.; float v=fract(p.y+x*.6); return smoothstep(0.,.4,v)*(1.-smoothstep(.6,1.,v))*(1.-smoothstep(.72,1.,x))*(.75+.25*smoothstep(0.,.3,x)); }
    ` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    vec3 kw=pow(abs(normalize(vKN)),vec3(4.)); kw/=kw.x+kw.y+kw.z;
    float k = knit(vK.zy)*kw.x + knit(vK.xz)*kw.y + knit(vK.xy)*kw.z;
    diffuseColor.rgb = diffuseColor.rgb*(.98+.82*k) + vec3(.012,.007,.003);
    float seam = (1.-smoothstep(.012,.018,abs(vK.x))) * step(fract((vK.z-vK.y)*12.),.56);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86,.7,.45), seam);`));
};
skinMat.customProgramCacheKey = () => 'knit';
/* la fourrure devient un léger duvet de laine */
furMats.forEach((m, i) => {
  const prev = m.onBeforeCompile; m.visible = i === 1 || i === 4;
  m.onBeforeCompile = s => { prev(s); s.vertexShader = s.vertexShader.replace(`aLen*${FUR_LEN.toFixed(3)}`, 'aLen*0.026'); s.fragmentShader = s.fragmentShader.replace('h < uK*.8+.04', 'h < uK*.6+.55'); };
});
/* un bouton = un seul maillage : disque de feutre crème, bouton sombre bombé, fil en croix */
const buttonM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .2, metalness: .3 }), buttonGeos = new Map();
function buttonGeo(color) {
  if (!buttonGeos.has(color)) {
    const part = (g, c) => { g.deleteAttribute('uv'); return paint(g, c); };
    const P = [part(new THREE.CylinderGeometry(.072, .072, .012, 22).rotateX(Math.PI / 2).translate(0, 0, .004), 0xf6e7c4),
      part(new THREE.CylinderGeometry(.056, .056, .018, 22).rotateX(Math.PI / 2).translate(0, 0, .016), color),
      part(new THREE.TorusGeometry(.047, .011, 8, 24).translate(0, 0, .025), color)];
    for (const r of [.78, -.78]) P.push(part(new THREE.CylinderGeometry(.0045, .0045, .05, 5).rotateZ(r).translate(0, 0, .027), 0xf2dfb4));
    buttonGeos.set(color, merge(P));
  }
  return buttonGeos.get(color);
}
const BaseOtter = Otter;
Otter = class extends BaseOtter {
  constructor(o = {}) {
    super(o);
    const color = this.species === 'cat' ? o.iris || 0x8fd14f : 0x17100e;
    for (const e of this.eyes) {
      for (const c of e.children) if (c.material !== glintM) c.visible = false; else { c.position.z = .036; c.scale.setScalar(.85); }
      e.add(new THREE.Mesh(buttonGeo(color), buttonM));
    }
  }
};
