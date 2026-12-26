/* ===== v2 « cousu main » : matières (feutrine, tricot, carton, fil) ===== */
const CR = rng(555), cr = (a, b) => a + CR() * (b - a), cpick = a => a[CR() * a.length | 0];
const baseTextures = buildTextures;
buildTextures = () => {
  baseTextures();
  const S = 512, fill = (g, c) => { g.fillStyle = c; g.fillRect(0, 0, S, S); };
  const fibres = (g, n, len, w, cols) => strokes(g, S, S, n, len, w, cols);
  const felt = (base, k = 1) => canvasTex(S, S, g => { fill(g, base); speckle(g, S, S, 260, 10, 30, ['#7e7e7e', '#a6a6a6'], .3); fibres(g, 5200 * k, 13, 1.5, ['#767676', '#aeaeae', '#c4c4c4', '#848484', '#9a9a9a']); speckle(g, S, S, 700, .8, 2, ['#e2e2e2', '#5e5e5e'], .8); });
  /* carton ondulé : cannelures et fibres */
  const cardboard = vertical => canvasTex(S, S, g => {
    for (let i = 0; i < S; i += 16) { const gr = vertical ? g.createLinearGradient(i, 0, i + 16, 0) : g.createLinearGradient(0, i, 0, i + 16); gr.addColorStop(0, '#6c6c6c'); gr.addColorStop(.5, '#b4b4b4'); gr.addColorStop(1, '#6c6c6c'); g.fillStyle = gr; vertical ? g.fillRect(i, 0, 16, S) : g.fillRect(0, i, S, 16); }
    fibres(g, 1800, 14, 1.4, ['#6a6a6a', '#c0c0c0', '#8e8e8e']); speckle(g, S, S, 900, .7, 2.2, ['#555', '#d0d0d0']);
  });
  /* tricot : mailles en V */
  const knit = canvasTex(S, S, g => {
    fill(g, '#4e4e4e'); const w = 32, h = 32;
    for (let y = -1; y <= S / h; y++) for (let x = 0; x < S / w; x++) for (const s of [-1, 1]) {
      const cx = x * w + w / 2 + s * 7, cy = y * h + h / 2, gr = g.createRadialGradient(cx - 2, cy - 4, 1, cx, cy, 20); gr.addColorStop(0, '#d0d0d0'); gr.addColorStop(1, '#686868');
      g.fillStyle = gr; g.beginPath(); g.ellipse(cx, cy, 8, 20, -s * .55, 0, TAU); g.fill();
    }
    fibres(g, 1500, 9, 1, ['#bbb', '#777']);
  });
  TEX.grass = felt('#909090'); TEX.sand = felt('#a0a0a0', .6); TEX.dirt = cardboard(false); TEX.rock = knit; TEX.bark = cardboard(true);
  TEX.plaster = felt('#b0b0b0', .8); TEX.cloth = knit; TEX.felt = felt('#969696');
  TEX.thatch = canvasTex(S, S, g => { fill(g, '#666'); g.lineCap = 'round'; for (let i = 0; i < 1400; i++) { const x = CR() * S, y = CR() * S, l = cr(30, 70), a = Math.PI / 2 + cr(-.2, .2); for (const [lw, c] of [[6, '#5c5c5c'], [4, cpick(['#a0a0a0', '#c8c8c8', '#888'])], [1.2, '#e8e8e8']]) { g.strokeStyle = c; g.lineWidth = lw; wrapDraw(g, S, S, x, y, l, (px, py) => { g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); g.stroke(); }); } } });
};
