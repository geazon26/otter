/* ===== Textures peintes au démarrage (aucune image externe) ===== */
function canvasTex(w, h, draw, { repeat = true, srgb = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.userData.canvas = c; return t;
}
const TR = rng(99), tr = (a, b) => a + TR() * (b - a);
/* dessine un motif et ses copies de bord pour un raccord invisible */
function wrapDraw(g, w, h, x, y, r, fn) { for (const ox of [0, -w, w]) for (const oy of [0, -h, h]) if (x + ox > -r && x + ox < w + r && y + oy > -r && y + oy < h + r) fn(x + ox, y + oy); }
function speckle(g, w, h, n, r0, r1, colors, alpha = 1) { g.globalAlpha = alpha; for (let i = 0; i < n; i++) { const x = TR() * w, y = TR() * h, r = tr(r0, r1), c = colors[TR() * colors.length | 0], a = TR() * Math.PI; g.fillStyle = c; wrapDraw(g, w, h, x, y, r * 2, (px, py) => { g.beginPath(); g.ellipse(px, py, r, r * tr(.55, 1), a, 0, TAU); g.fill(); }); } g.globalAlpha = 1; }
function strokes(g, w, h, n, len, wid, colors, angle = null) { g.lineCap = 'round'; for (let i = 0; i < n; i++) { const x = TR() * w, y = TR() * h, a = angle === null ? TR() * TAU : angle + tr(-.25, .25), l = tr(len * .5, len); g.strokeStyle = colors[TR() * colors.length | 0]; g.lineWidth = tr(wid * .5, wid); const bend = tr(-.3, .3) * l; wrapDraw(g, w, h, x, y, l, (px, py) => { g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + Math.cos(a) * l / 2 - Math.sin(a) * bend, py + Math.sin(a) * l / 2 + Math.cos(a) * bend, px + Math.cos(a) * l, py + Math.sin(a) * l); g.stroke(); }); } }

const TEX = {};
function buildTextures() {
  const S = 512, fill = (g, c) => { g.fillStyle = c; g.fillRect(0, 0, S, S); };
  TEX.grass = canvasTex(S, S, g => { fill(g, '#8a8a8a'); speckle(g, S, S, 500, 8, 26, ['#6a6a6a', '#9a9a9a', '#7a7a7a'], .5); strokes(g, S, S, 5200, 17, 2.6, ['#5c5c5c', '#a8a8a8', '#c4c4c4', '#7d7d7d', '#e0e0e0']); speckle(g, S, S, 260, 1, 2.6, ['#fff', '#444']); });
  TEX.sand = canvasTex(S, S, g => { fill(g, '#9a9a9a'); speckle(g, S, S, 160, 14, 40, ['#8a8a8a', '#a8a8a8'], .35); speckle(g, S, S, 9000, .6, 1.8, ['#777', '#bdbdbd', '#d5d5d5', '#8a8a8a']); speckle(g, S, S, 120, 2, 5, ['#e8e8e8', '#666']); });
  TEX.dirt = canvasTex(S, S, g => { fill(g, '#808080'); speckle(g, S, S, 240, 10, 34, ['#666', '#999', '#777'], .5); speckle(g, S, S, 3000, 1, 4, ['#555', '#aaa', '#909090']); for (let i = 0; i < 240; i++) { const x = TR() * S, y = TR() * S, r = tr(3, 11); wrapDraw(g, S, S, x, y, r * 2, (px, py) => { g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(px + 2, py + 3, r, r * .7, 0, 0, TAU); g.fill(); const gr = g.createRadialGradient(px - r * .3, py - r * .3, 1, px, py, r); gr.addColorStop(0, '#d8d8d8'); gr.addColorStop(1, '#777'); g.fillStyle = gr; g.beginPath(); g.ellipse(px, py, r, r * .7, 0, 0, TAU); g.fill(); }); } });
  TEX.rock = canvasTex(S, S, g => { fill(g, '#8c8c8c'); speckle(g, S, S, 300, 12, 46, ['#6c6c6c', '#a6a6a6', '#7c7c7c', '#b4b4b4'], .5); speckle(g, S, S, 4500, .8, 3, ['#565656', '#c4c4c4', '#8a8a8a']); strokes(g, S, S, 90, 70, 2, ['#4e4e4e', '#5e5e5e']); });
  TEX.bark = canvasTex(S, S, g => { fill(g, '#8a8a8a'); strokes(g, S, S, 1500, 70, 7, ['#4a4a4a', '#b0b0b0', '#6a6a6a', '#989898'], Math.PI / 2); strokes(g, S, S, 500, 40, 2.5, ['#333', '#d0d0d0'], Math.PI / 2); });
  TEX.wood = canvasTex(S, S, g => { fill(g, '#a0a0a0'); strokes(g, S, S, 1100, 110, 2.2, ['#7a7a7a', '#b8b8b8', '#8c8c8c', '#cacaca'], 0); for (let i = 0; i < 9; i++) { const x = TR() * S, y = TR() * S; for (let r = 3; r < 16; r += 3.5) { g.strokeStyle = 'rgba(60,60,60,.45)'; g.lineWidth = 1.6; g.beginPath(); g.ellipse(x, y, r * 2.2, r * .7, 0, 0, TAU); g.stroke(); } } });
  TEX.plaster = canvasTex(S, S, g => { fill(g, '#b4b4b4'); speckle(g, S, S, 500, 8, 34, ['#a6a6a6', '#c2c2c2'], .4); speckle(g, S, S, 3500, .7, 2.2, ['#969696', '#d2d2d2']); });
  TEX.thatch = canvasTex(S, S, g => { fill(g, '#707070'); strokes(g, S, S, 4200, 48, 2.8, ['#8a8a8a', '#c8c8c8', '#585858', '#e4e4e4', '#a0a0a0'], Math.PI / 2); });
  TEX.cloth = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#b8b8b8'; g.fillRect(0, 0, w, h); for (let i = 0; i < w; i += 6) { g.fillStyle = 'rgba(70,70,70,.35)'; g.fillRect(i, 0, 3, h); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(0, i, w, 3); } speckle(g, w, h, 900, .6, 1.6, ['#777', '#eee']); });
  /* tapis tissé */
  TEX.rug = canvasTex(S, S, g => { const cols = ['#8e2f2a', '#e0b469', '#2f5d62', '#f0dfc0', '#b4563a', '#3d3a55']; for (let r = 256, i = 0; r > 8; r -= 18, i++) { g.fillStyle = cols[i % cols.length]; g.beginPath(); g.arc(256, 256, r, 0, TAU); g.fill(); g.fillStyle = cols[(i + 3) % cols.length]; const n = Math.max(8, r / 7 | 0); for (let k = 0; k < n; k++) { const a = k / n * TAU; g.beginPath(); g.arc(256 + Math.cos(a) * (r - 9), 256 + Math.sin(a) * (r - 9), 3.6, 0, TAU); g.fill(); } } speckle(g, S, S, 6000, .6, 1.6, ['#000', '#fff'], .16); }, { repeat: false });
  /* grappes de feuilles (détourées) */
  const leaf = (g, x, y, a, L, W, c1, c2, vein) => { g.save(); g.translate(x, y); g.rotate(a); const gr = g.createLinearGradient(0, -W, 0, W); gr.addColorStop(0, c1); gr.addColorStop(1, c2); g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(L * .25, -W, L * .7, -W * .8, L, 0); g.bezierCurveTo(L * .7, W * .8, L * .25, W, 0, 0); g.fill(); g.strokeStyle = vein; g.lineWidth = 1.2; g.beginPath(); g.moveTo(2, 0); g.lineTo(L * .85, 0); g.stroke(); g.restore(); };
  const cluster = (n, L, W, pal, vein) => canvasTex(S, S, g => {
    for (let i = 0; i < n; i++) { const a = TR() * TAU, r = Math.sqrt(TR()) * (250 - L), x = 256 + Math.cos(a) * r, y = 256 + Math.sin(a) * r, p = pal[TR() * pal.length | 0]; leaf(g, x, y, a + tr(-.8, .8), tr(L * .75, L), tr(W * .8, W), p[0], p[1], vein); }
  }, { repeat: false });
  const green = [['#9cc552', '#4f7d2b'], ['#7fae3e', '#355f23'], ['#b7d766', '#6b9433'], ['#5f9234', '#2b4f1f']];
  TEX.leafGreen = cluster(230, 62, 21, green, 'rgba(230,245,170,.55)');
  TEX.leafDeep = cluster(230, 60, 20, [['#6f9b42', '#2a4c22'], ['#578536', '#1f3d1d'], ['#86ac4c', '#3d642a']], 'rgba(200,230,150,.4)');
  TEX.leafAutumn = cluster(200, 66, 26, [['#ffc04a', '#d5631c'], ['#f08a2c', '#a83419'], ['#ffd86a', '#d88a22'], ['#c9491f', '#7c2416']], 'rgba(255,230,160,.55)');
  TEX.willow = canvasTex(256, 512, (g, w, h) => { for (let s = 0; s < 9; s++) { let x = 18 + s * 27 + tr(-8, 8); const end = tr(h * .55, h * .97); g.strokeStyle = '#6d7f36'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, 0); const x2 = x + tr(-14, 14); g.quadraticCurveTo(x + tr(-16, 16), end / 2, x2, end); g.stroke(); for (let y = 4; y < end; y += 9) { const t = y / end, px = lerp(x, x2, t); leaf(g, px, y, Math.PI / 2 + (TR() < .5 ? .65 : -.65), tr(20, 30), 5, pick2(['#c3db6a', '#a9c94f', '#8db341']), '#5d8230', 'rgba(230,240,180,.4)'); } } }, { repeat: false });
  TEX.needles = canvasTex(S, S, g => { g.lineCap = 'round'; for (let b = 0; b < 9; b++) { const a = -Math.PI / 2 + (b - 4) * .38, L = tr(190, 245), ex = 256 + Math.cos(a) * L, ey = 470 + Math.sin(a) * L * 1.6; g.strokeStyle = '#4a3320'; g.lineWidth = 6; g.beginPath(); g.moveTo(256, 500); g.lineTo(ex, ey); g.stroke(); for (let i = 0; i < 90; i++) { const t = TR(), px = lerp(256, ex, t), py = lerp(500, ey, t), an = a + (TR() < .5 ? 1 : -1) * tr(.5, 1.25), l = tr(20, 42); g.strokeStyle = pick2(['#2f6b45', '#1f5137', '#4b8a54', '#6fa45e']); g.lineWidth = tr(2, 3.6); g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(an) * l, py + Math.sin(an) * l); g.stroke(); } } }, { repeat: false });
  TEX.blossom = canvasTex(S, S, g => {
    for (let i = 0; i < 70; i++) { const a = TR() * TAU, r = Math.sqrt(TR()) * 200; leaf(g, 256 + Math.cos(a) * r, 256 + Math.sin(a) * r, TR() * TAU, tr(26, 38), 11, '#8fb65a', '#557d35', 'rgba(220,240,170,.4)'); }
    for (let i = 0; i < 150; i++) { const a = TR() * TAU, r = Math.sqrt(TR()) * 215, x = 256 + Math.cos(a) * r, y = 256 + Math.sin(a) * r, s = tr(13, 25), rot = TR() * TAU, c = pick2(['#ffd9e8', '#ffc1da', '#fff0f5', '#f9a8c9']);
      for (let p = 0; p < 5; p++) { g.save(); g.translate(x, y); g.rotate(rot + p / 5 * TAU); const gr = g.createLinearGradient(0, 0, s, 0); gr.addColorStop(0, '#e8739f'); gr.addColorStop(.6, c); g.fillStyle = gr; g.beginPath(); g.ellipse(s * .55, 0, s * .55, s * .36, 0, 0, TAU); g.fill(); g.restore(); }
      g.fillStyle = '#ffd45a'; g.beginPath(); g.arc(x, y, s * .16, 0, TAU); g.fill(); }
  }, { repeat: false });
}
const pick2 = a => a[TR() * a.length | 0];

/* Matériau à texture projetée sur trois axes, teinté par les couleurs de sommet. moss : mousse sur le dessus */
function triMat(tex, { scale = .5, contrast = 1.5, moss = 0, side = THREE.FrontSide, extra = {} } = {}) {
  const m = new THREE.MeshLambertMaterial(Object.assign({ vertexColors: true, side }, extra));
  m.onBeforeCompile = s => {
    s.uniforms.tTri = { value: tex };
    s.vertexShader = 'varying vec3 vTP; varying vec3 vTN;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vTP = (modelMatrix*instanceMatrix*vec4(position,1.)).xyz; vTN = normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);
      #else
        vTP = (modelMatrix*vec4(position,1.)).xyz; vTN = normalize(mat3(modelMatrix)*normal);
      #endif`);
    s.fragmentShader = 'uniform sampler2D tTri; varying vec3 vTP; varying vec3 vTN;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec3 bw = pow(abs(normalize(vTN)), vec3(4.)); bw /= bw.x+bw.y+bw.z;
      float tx = texture2D(tTri, vTP.zy*${scale.toFixed(3)}).g*bw.x + texture2D(tTri, vTP.xz*${scale.toFixed(3)}).g*bw.y + texture2D(tTri, vTP.xy*${scale.toFixed(3)}).g*bw.z;
      diffuseColor.rgb *= max(0., 1. + (tx-.3)*${contrast.toFixed(2)});
      ${moss ? `float mo = smoothstep(.45,.85,vTN.y + (texture2D(tTri, vTP.xz*.13).g-.3)*1.3) * smoothstep(.05,.4,vTP.y);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.075,.17,.028)*(.6+texture2D(tTri, vTP.xz*1.7).g*1.9), mo*${moss.toFixed(2)});` : ''}`);
  };
  m.customProgramCacheKey = () => 'tri' + scale + '_' + contrast + '_' + moss;
  return m;
}
/* normales lissées pour les formes non indexées */
function smoothNormals(g) {
  g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, map = new Map(), key = i => Math.round(p.getX(i) * 500) + ',' + Math.round(p.getY(i) * 500) + ',' + Math.round(p.getZ(i) * 500);
  for (let i = 0; i < p.count; i++) { const k = key(i), v = map.get(k) || map.set(k, [0, 0, 0]).get(k); v[0] += n.getX(i); v[1] += n.getY(i); v[2] += n.getZ(i); }
  for (let i = 0; i < p.count; i++) { const v = map.get(key(i)), l = Math.hypot(...v) || 1; n.setXYZ(i, v[0] / l, v[1] / l, v[2] / l); }
  return g;
}
