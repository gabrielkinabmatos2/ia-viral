/* Vídeo "6 trocas no prompt que mudam tudo" — motor de animação quadro a quadro.
   Tudo é função do tempo t (segundos): window.renderAt(t) desenha o quadro exato.
   Os tempos vêm de timing.js (palavra por palavra da narração). Identidade visual igual ao vídeo do Pomelli. */
(() => {
'use strict';
const WD = window.WORDS;
const W = i => WD[i].s, WE = i => WD[i].e;
const DUR = +(window.VOICE_DURATION + 1.6).toFixed(3);   // respiro no fim: a trilha fecha em vez de cortar
window.DURATION = DUR;

/* ---------------- utilidades ---------------- */
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const P = (t, t0, d = 0.4) => clamp((t - t0) / d);
const mix = (a, b, k) => a + (b - a) * k;
const E = {
  lin: x => x,
  out: x => 1 - Math.pow(1 - x, 3),
  in: x => x * x * x,
  io: x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2,
  back: x => { const c1 = 1.55, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); },
  expo: x => x >= 1 ? 1 : 1 - Math.pow(2, -10 * x),
  el: x => x <= 0 ? 0 : x >= 1 ? 1 : Math.pow(2, -9 * x) * Math.sin((x * 9 - .75) * 2 * Math.PI / 3) + 1,
};
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

const SFX = []; window.SFX = SFX;
/* efeito sonoro da biblioteca (videos/biblioteca-sfx): t = instante do "acerto" do som (o audio.py alinha o ponto de sincronia),
   id = nome no catálogo, db = ganho, o.rate = tom/velocidade, o.pan = -1..1 ou [início, fim] */
const sfx = (t, id, db = 0, o = {}) => SFX.push({ t: +Math.max(0, t).toFixed(3), id, db, rate: o.rate || 1, pan: o.pan ?? 0 });
const GLITCHES = [];
const glitch = (t, a = 1, d = .18) => GLITCHES.push({ t, a, d });
const SHAKES = [], FLASHES = [];
const shake = (t, a = 16, d = 0.4) => SHAKES.push({ t, a, d });
const flash = (t, a = .5, d = .3) => FLASHES.push({ t, a, d });

function D(parent, cls = '', html = '', css = '') {
  const d = document.createElement('div'); if (cls) d.className = cls; if (html) d.innerHTML = html;
  if (css) d.style.cssText = css; parent.appendChild(d); return d;
}
function B(parent, x, y, w, h, cls = '', html = '', css = '') {
  return D(parent, 'abs ' + cls, html, `left:${x - w / 2}px;top:${y - h / 2}px;width:${w}px;height:${h}px;` + css);
}
function R(parent, y, cls = '', html = '', css = '') {
  return D(parent, 'abs row ' + cls, html, `left:0;top:${y}px;width:1080px;` + css);
}
function tf(e, o = {}) {
  const { x = 0, y = 0, z = 0, s = 1, sx, sy, r = 0, rx = 0, ry = 0, op = 1, b = 0 } = o;
  e.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,${z.toFixed(1)}px) rotate(${r.toFixed(2)}deg) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) scale(${(sx ?? s).toFixed(4)},${(sy ?? s).toFixed(4)})`;
  const o2 = op < 0.002 ? 0 : Math.min(1, op);
  e.style.opacity = o2; e.style.visibility = o2 === 0 ? 'hidden' : 'visible';
  e.style.filter = b > 0.15 ? `blur(${b.toFixed(1)}px)` : '';
}
/* entrada + saída padrão. Retorna o progresso da entrada (com easing). */
function A(e, t, t0, o = {}) {
  const { d = 0.5, from = 0.6, dx = 0, dy = 0, r0 = 0, ease = E.back, x = 0, y = 0, r = 0, s = 1, rx = 0, ry = 0, rx0 = 0, ry0 = 0,
    blur = 10, out = 1e9, od = 0.3, ox = 0, oy = 0, os = 1, ob = 8 } = o;
  const k = P(t, t0, d), ke = ease(k), q = E.in(P(t, out, od));
  tf(e, { x: x + dx * (1 - ke) + ox * q, y: y + dy * (1 - ke) + oy * q, s: s * mix(from, 1, ke) * mix(1, os, q),
    r: r + r0 * (1 - ke), rx: rx + rx0 * (1 - ke), ry: ry + ry0 * (1 - ke), op: clamp(k * 2.5) * (1 - q), b: blur * (1 - clamp(k * 2)) + q * ob });
  return ke;
}
/* "carimbo": entra grande e bate no lugar */
function stampIn(e, t, t0, o = {}) {
  const { r = -6, from = 2.4, d = 0.28, out = 1e9, od = .3, x = 0, y = 0 } = o;
  const k = P(t, t0, d), ke = E.in(k), q = E.in(P(t, out, od));
  const bounce = t > t0 + d ? 1 + 0.07 * Math.exp(-(t - t0 - d) * 14) * Math.sin((t - t0 - d) * 40) : 1;
  tf(e, { x, y, s: mix(from, 1, ke) * bounce * mix(1, .8, q), r: r + (1 - ke) * 8, op: clamp(k * 3) * (1 - q), b: (1 - ke) * 10 + q * 8 });
}

/* ---------------- ícones (SVG próprios) ---------------- */
const IC = {
  spark: '<path d="M12 1.5c.7 5.6 2.9 7.8 10.5 10.5-7.6 2.7-9.8 4.9-10.5 10.5-.7-5.6-2.9-7.8-10.5-10.5C9.1 9.3 11.3 7.1 12 1.5z" fill="currentColor" stroke="none"/>',
  cam: '<rect x="2" y="6" width="14" height="12" rx="3"/><path d="M16 10.5l6-3.5v10l-6-3.5z"/>',
  pen: '<path d="M4 20h4L19.5 8.5a2.1 2.1 0 0 0-3-3L5 17v3z"/><path d="M14.5 7.5l2 2"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  grid: '<rect x="3" y="3" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2"/>',
  repeat: '<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>',
  chart: '<path d="M4 20V11M10 20V5M16 20v-6M2 20h20"/>',
  moon: '<path d="M20.5 13.5A8.5 8.5 0 1 1 10.5 3.5a6.6 6.6 0 0 0 10 10z"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M3.5 6l1 1 2-2M3.5 12l1 1 2-2M3.5 18l1 1 2-2"/>',
  bookmark: '<path d="M6 3h12v18l-6-4.5L6 21z"/>',
  check: '<path d="M4.5 12.5l5 5L20 7"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  play: '<path d="M8 4.5l12 7.5-12 7.5z" fill="currentColor"/>',
  download: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="9" cy="9" r="1.8"/><path d="M21 15.5l-5-5L5 21"/>',
  video: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9.5l5 2.5-5 2.5z" fill="currentColor"/>',
  type: '<path d="M4 7V4h16v3M12 4v16M8.5 20h7"/>',
  drop: '<path d="M12 2.5s7 7.6 7 12a7 7 0 0 1-14 0c0-4.4 7-12 7-12z"/>',
  send: '<path d="M21.5 2.5L10.8 13.2"/><path d="M21.5 2.5l-6.8 19-3.9-8.3-8.3-3.9z"/>',
  heart: '<path d="M12 20.5s-7.5-4.6-9.6-9.4A5.3 5.3 0 0 1 12 5.9a5.3 5.3 0 0 1 9.6 5.2c-2.1 4.8-9.6 9.4-9.6 9.4z"/>',
  comment: '<path d="M21 11.5a8.5 8.5 0 0 1-12.3 7.6L3.5 20.5l1.4-4.8A8.5 8.5 0 1 1 21 11.5z"/>',
  link: '<path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  inf: '<path d="M6.5 8a4 4 0 1 0 0 8c3.5 0 7.5-8 11-8a4 4 0 1 1 0 8c-3.5 0-7.5-8-11-8z"/>',
  bolt: '<path d="M13 2L4 14h7l-1 8 10-13h-7z" fill="currentColor"/>',
  doc: '<path d="M14 2.5H6.5a2 2 0 0 0-2 2v15a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V8z"/><path d="M14 2.5V8h5.5M8.5 13h7M8.5 17h5"/>',
  chev: '<path d="M6 9l6 6 6-6"/>',
  dots: '<circle cx="5" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="19" cy="12" r="1.6" fill="currentColor"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18"/>',
  arrowR: '<path d="M4 12h15M13 6l6 6-6 6"/>',
  flask: '<path d="M9 2.5h6M10 2.5v6.2L4.4 18.6a2 2 0 0 0 1.8 2.9h11.6a2 2 0 0 0 1.8-2.9L14 8.7V2.5"/><path d="M6.8 15h10.4"/>',
  note: '<path d="M9 18V5.5l11-2.5v12.5"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="15.5" r="2.5"/>',
  alert: '<path d="M12 3.2L22 20.5H2z"/><path d="M12 10v4.8M12 17.6v.2"/>',
  paste: '<rect x="5" y="4" width="14" height="17" rx="2.5"/><path d="M9 4V2.8h6V4M9 10h6M9 14h6"/>',
};
function icon(n, size = 40, color = 'currentColor', sw = 2.2) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" color="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" style="display:block">${IC[n]}</svg>`;
}
const SPARK_GRAD = (size, id) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" style="display:block"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5B9BFF"/><stop offset=".55" stop-color="#B48CFF"/><stop offset="1" stop-color="#FF7AC2"/></linearGradient></defs><path d="M12 1.5c.7 5.6 2.9 7.8 10.5 10.5-7.6 2.7-9.8 4.9-10.5 10.5-.7-5.6-2.9-7.8-10.5-10.5C9.1 9.3 11.3 7.1 12 1.5z" fill="url(#${id})"/></svg>`;
const CURSOR = '<svg width="64" height="64" viewBox="0 0 24 24"><path d="M4.5 2.5l15 8.3-6.6 1.9 3.9 7.4-3 1.6-3.9-7.4-5.4 4.6z" fill="#fff" stroke="#111" stroke-width="1.3" stroke-linejoin="round"/></svg>';
function cursor(parent) {
  const c = D(parent, 'cursor', CURSOR); const rp = D(c, 'ripple'); c._rp = rp; return c;
}
/* move o cursor por uma lista de [t, x, y] e mostra "clique" nos tempos de clicks */
function moveCursor(c, t, path, clicks = [], show = [0, 1e9]) {
  let x = path[0][1], y = path[0][2];
  for (let i = 0; i < path.length - 1; i++) {
    const [t0, x0, y0] = path[i], [t1, x1, y1] = path[i + 1];
    if (t >= t0 && t <= t1) { const k = E.io(P(t, t0, t1 - t0)); x = mix(x0, x1, k); y = mix(y0, y1, k); }
    else if (t > t1) { x = x1; y = y1; }
  }
  let press = 1, rk = -1;
  for (const ct of clicks) { if (t >= ct - .08 && t < ct + .12) press = .82; if (t >= ct && t < ct + .45) rk = P(t, ct, .45); }
  const op = clamp(P(t, show[0], .2)) * (1 - clamp(P(t, show[1], .2)));
  tf(c, { x: x - 10, y: y - 6, s: press, op });
  if (rk >= 0) tf(c._rp, { x: 10, y: 6, s: mix(.2, 1.4, E.out(rk)), op: 1 - rk }); else tf(c._rp, { op: 0 });
}


/* ---------------- ícones extra ---------------- */
Object.assign(IC, {
  robot: '<rect x="4" y="7.5" width="16" height="12" rx="3.5"/><path d="M12 3.5v4M8.8 12.6h.01M15.2 12.6h.01M9.5 16.2h5M2 12.5v3M22 12.5v3"/><circle cx="12" cy="3" r="1" fill="currentColor"/>',
  bulb: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1 2V16h5.2v-.2c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/>',
  share: '<path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7"/><path d="M16 6l-4-4-4 4M12 2v13"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  rocket: '<path d="M4.5 16.5c-1.5 1.3-2 5-2 5s3.7-.5 5-2c.7-.8.7-2.1-.1-2.9a2.2 2.2 0 0 0-2.9-.1z"/><path d="M12 15l-3-3a22 22 0 0 1 2-3.9A12.9 12.9 0 0 1 22 2c0 2.7-.8 7.5-6 11a22.4 22.4 0 0 1-4 2z"/><path d="M9 12H4s.6-3 2-4c1.6-1.1 5 0 5 0M12 15v5s3-.6 4-2c1.1-1.6 0-5 0-5"/>',
  clap: '<path d="M4 11v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8z"/><path d="M4 11l-.9-3.4 15-4 .9 3.4z"/><path d="M7.5 6.6l2.6 3.2M12.3 5.3l2.6 3.2"/>',
  trend: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  hand: '<path d="M18 11V6a2 2 0 0 0-4 0v5M14 10V4a2 2 0 0 0-4 0v6M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.9-6-2.4l-3.6-3.6a2 2 0 0 1 2.8-2.8L7 15"/>',
  timer: '<circle cx="12" cy="13.5" r="8"/><path d="M12 9.5v4l2.5 2M9.5 2.5h5"/>',
  brain: '<path d="M9.5 3.5a3 3 0 0 0-3 3 3 3 0 0 0-2.5 4.6A3.5 3.5 0 0 0 6 17.5a3 3 0 0 0 5.5 1.7V5.8a2.5 2.5 0 0 0-2-2.3z"/><path d="M14.5 3.5a3 3 0 0 1 3 3 3 3 0 0 1 2.5 4.6 3.5 3.5 0 0 1-2 6.4 3 3 0 0 1-5.5 1.7"/>',
  cross: '<path d="M12 2v6M12 16v6M2 12h6M16 12h6"/><circle cx="12" cy="12" r="7"/>',
  scissors: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4L8.1 15.9M14.5 14.5L20 20M8.1 8.1L12 12"/>',
});

/* ================================================================
   FUNDO (igual ao vídeo anterior: blobs de cor, chão em grade, poeira, grão de filme)
   ================================================================ */
const bg = document.getElementById('bg');
const blobs = [
  { c: '76,141,255', x: -260, y: 120, ax: 140, ay: 90, sp: .23 },
  { c: '155,123,255', x: 340, y: 760, ax: 160, ay: 120, sp: .19 },
  { c: '255,77,109', x: -200, y: 1150, ax: 120, ay: 100, sp: .27 },
  { c: '255,200,61', x: 420, y: -80, ax: 120, ay: 70, sp: .21 },
  { c: '61,220,132', x: 300, y: 1300, ax: 150, ay: 80, sp: .17 },
].map(b => { b.el = D(bg, 'blob', '', `background:radial-gradient(circle,rgba(${b.c},.55) 0%,rgba(${b.c},.18) 35%,rgba(${b.c},0) 68%)`); return b; });
const floor = D(bg, 'floor');
const dots = []; { const Rn = rng(42); for (let i = 0; i < 46; i++) dots.push({ el: D(bg, 'dot'), x: Rn() * 1080, y: Rn() * 1920, sp: 20 + Rn() * 50, ph: Rn() * 6.28, s: .4 + Rn() * .9 }); }
const grainEl = document.getElementById('grain'); const GRAINS = [];
for (let k = 0; k < 4; k++) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); const im = g.createImageData(256, 256); const Rn = rng(100 + k);
  for (let i = 0; i < im.data.length; i += 4) { const v = Rn() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
  g.putImageData(im, 0, 0); GRAINS.push(`url(${c.toDataURL()})`);
}
const mosaicEl = document.getElementById('mosaic'); const MZ = [];
{ const cols = ['#2f7bff', '#2f7bff', '#8a4dff', '#0b0e1c', '#5B9BFF', '#0b0e1c', '#B48CFF']; const Rn = rng(9);
  for (let j = 0; j < 16; j++) for (let i = 0; i < 9; i++) MZ.push({ el: D(mosaicEl, 'mz', '', `left:${i * 120}px;top:${j * 120}px;background:${cols[Math.floor(Rn() * cols.length)]}`), i, j }); }
const flashEl = document.getElementById('flash');
const slicesEl = document.getElementById('slices');
const SLICES = Array.from({ length: 7 }, (_, i) => D(slicesEl, 'slice', '', `background:${['rgba(0,229,255,.35)', 'rgba(255,46,138,.35)', 'rgba(255,255,255,.25)'][i % 3]}`));
// partículas (explosão de energia, confete): cada rajada tem tempo, origem e cores
const sparksEl = document.getElementById('sparks');
const SPK = Array.from({ length: 140 }, () => D(sparksEl, 'spark'));
const BURSTS = [];
function burst(t, x, y, o = {}) { BURSTS.push({ t, x, y, n: o.n || 60, cols: o.cols || ['#5B9BFF', '#B48CFF', '#FF7AC2', '#fff'], sp: o.sp || 1500, life: o.life || 1.1, grav: o.grav ?? 900, conf: !!o.conf, seed: o.seed || 7 }); }

/* ================================================================
   ROTEIRO — as palavras são achadas pelo texto, então se a narração mudar um pouco o vídeo não desalinha.
   F('textao') = índice da palavra; F('reescreva', 30) = a próxima a partir do índice 30.
   ================================================================ */
const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
function F(w, from = 0) { for (let i = from; i < WD.length; i++) if (norm(WD[i].w) === w) return i; throw new Error(`palavra "${w}" não encontrada a partir de ${from}`); }
// âncoras de cada troca
const I = {};
I.nao1 = F('nao'); I.faca = F('faca'); I.texto = F('texto', I.faca); I.escreva2 = F('escreva', I.texto); I.reesc = F('reescreva'); I.trinta = F('trinta');
I.segundos = F('segundos'); I.a1 = I.segundos + 1; I.para = F('para', I.a1); I.textao = F('textao'); I.generico = F('generico');
I.nao2 = F('nao', I.generico); I.me1 = F('me', I.nao2); I.ideias = F('ideias'); I.peca2 = I.ideias + 1; I.me2 = F('me', I.peca2); I.cinco = F('cinco');
I.ninguem = F('ninguem'); I.tema = F('tema'); I.quando = F('quando', I.tema); I.filtro = F('filtro'); I.resultado = F('resultado'); I.completamente = F('completamente');
I.tire = F('tire'); I.bom1 = F('bom', I.tire); I.coloque = F('coloque'); I.especifico = F('especifico'); I.a3 = I.especifico + 1; I.sabe1 = F('sabe', I.a3);
I.bom2 = F('bom', I.a3); I.voce3 = F('voce', I.bom2); I.mas = F('mas', I.voce3); I.especifica = F('especifica');
I.troque = F('troque'); I.resuma = F('resuma'); I.isso1 = I.resuma + 1; I.por = F('por', I.resuma); I.extraia = F('extraia'); I.tres = F('tres');
I.pontos = F('pontos'); I.compart = F('compartilhaveis'); I.agora = F('agora', I.compart); I.criador = F('criador'); I.robo = F('robo');
I.em = F('em', I.robo); I.escreva5 = F('escreva', I.em); I.legenda = F('legenda'); I.diga5 = F('diga', I.legenda); I.escreva5b = F('escreva', I.diga5);
I.hook = F('hook'); I.sete = F('sete'); I.palavras = F('palavras', I.sete); I.pare = F('pare'); I.scroll = F('scroll'); I.quanto = F('quanto');
I.preciso = F('preciso'); I.comando = F('comando'); I.precisa = F('precisa'); I.resposta = F('resposta');
I.e6 = I.resposta + 1; I.nunca = F('nunca'); I.melhore = F('melhore'); I.texto6 = F('texto', I.melhore); I.diga6 = F('diga', I.texto6);
I.reesc6 = F('reescreva', I.diga6); I.tom = F('tom', I.reesc6); I.alguem = F('alguem'); I.testou = F('testou'); I.isso6 = F('isso', I.testou); I.pratica = F('pratica');
I.uma = F('uma', I.pratica); I.palavra = F('palavra', I.uma); I.trocada = F('trocada'); I.prompt = F('prompt', I.trocada); I.muda7 = F('muda', I.prompt);
I.tudo = F('tudo'); I.entrega = F('entrega'); I.principalmente = F('principalmente'); I.criar = F('criar'); I.conteudo = F('conteudo', I.criar);
I.viraliza = F('viraliza'); I.quer = F('quer', I.viraliza); I.usar = F('usar', I.quer); I.crescer = F('crescer'); I.verdade = F('verdade');
I.me9 = F('me', I.verdade); I.segue = F('segue'); I.comenta = F('comenta'); I.qual = F('qual'); I.trocas = F('trocas', I.qual); I.testar = F('testar'); I.primeiro = F('primeiro');
const Wn = k => W(I[k]), WEn = k => WE(I[k]);

/* ================================================================
   TOPO FIXO + CAPÍTULOS (6 trocas + a regra + sua vez)
   ================================================================ */
const top = document.getElementById('top');
const SC = {   // limites das cenas (troca de cena = troca de capítulo)
  s1: 0, s2: W(I.nao2) - .06, s3: W(I.tire) - .08, s4: W(I.troque) - .08, s5: W(I.em) - .06, s6: W(I.e6) - .08,
  s7: W(I.uma) - .1, s8: W(I.principalmente) - .1, s9: W(I.quer) - .12,
};
const CH = [[SC.s1, SC.s2, 'TEXTO → ROTEIRO'], [SC.s2, SC.s3, 'IDEIAS → ÂNGULOS'], [SC.s3, SC.s4, 'BOM → ESPECÍFICO'], [SC.s4, SC.s5, 'RESUMA → EXTRAIA'],
  [SC.s5, SC.s6, 'LEGENDA → HOOK'], [SC.s6, SC.s7, 'MELHORE → REESCREVA'], [SC.s7, SC.s9, 'A REGRA'], [SC.s9, DUR, 'SUA VEZ']];
const topTitle = R(top, 138, 'toptitle', '6 trocas no prompt que mudam tudo 🤯');
const prog = D(top, 'prog'); const segs = CH.map((c, i) => D(prog, 'seg' + (i >= 6 ? ' star' : ''), '<i></i>').firstChild);
const chapEls = CH.map((c, i) => R(top, 238, 'chap', i < 6 ? `<b>${String(i + 1).padStart(2, '0')}/06</b>${c[2]}` : `<b class="gold">★</b>${c[2]}`));

/* ================================================================
   LEGENDAS (1–3 palavras; palavra-chave em serif itálica colorida, palavra "ruim" em vermelho)
   Some quando a própria barra de prompt já está mostrando o texto falado (o que está entre aspas).
   ================================================================ */
const DISP = { [I.trinta]: '30', [I.cinco]: '5', [I.tres]: '3', [I.sete]: '7' };
const KEYW = new Set(['roteiro', 'segundos', 'trinta', 'angulos', 'ninguem', 'filtro', 'completamente', 'especifico', 'especifica', 'extraia', 'compartilhaveis',
  'criador', 'hook', 'scroll', 'preciso', 'precisa', 'testou', 'pratica', 'palavra', 'tudo', 'viraliza', 'crescer', 'verdade', 'segue', 'comenta', 'trocas', 'primeiro', 'ia']);
const BADW = new Set(['textao', 'generico', 'robo', 'nunca']);
const KEY = new Set(WD.filter(w => KEYW.has(norm(w.w))).map(w => w.i));
const BAD = new Set(WD.filter(w => BADW.has(norm(w.w))).map(w => w.i));
const GROUPS = [];
{
  let a = 0;
  for (let i = 0; i < WD.length; i++) {
    const n = i - a + 1, chars = WD.slice(a, i + 1).map(w => w.w).join(' ').length, nx = WD[i + 1];
    const end = /[.,:;?!]$/.test(WD[i].w) || !nx || /["”][.,:;!?]*$/.test(WD[i].w) || (nx && /^["“]/.test(nx.w));
    const gap = nx && nx.s - WD[i].e > .3;
    const tooLong = nx && (n >= 3 || chars + 1 + nx.w.length > 16);
    if (end || gap) { GROUPS.push([a, i]); a = i + 1; }
    else if (tooLong) {
      if (i > a && norm(WD[i].w).length <= 2) { GROUPS.push([a, i - 1]); a = i; }
      else { GROUPS.push([a, i]); a = i + 1; }
    }
  }
}
// trechos em que o texto falado já está na tela (prompts digitados, palavra gigante)
const HIDE_CAPS = [
  [W(I.faca) - .05, W(I.escreva2) - .05], [W(I.reesc) - .05, W(I.a1) - .05],
  [W(I.me1) - .05, W(I.peca2) - .05], [W(I.me2) - .05, W(I.quando) - .05],
  [W(I.bom1) - .05, W(I.a3) - .05],
  [W(I.resuma) - .05, W(I.por) - .02], [W(I.extraia) - .05, W(I.agora) - .05],
  [W(I.escreva5) - .05, W(I.diga5) - .02], [W(I.escreva5b) - .05, W(I.quanto) - .05],
  [W(I.melhore) - .05, W(I.diga6) - .02], [W(I.reesc6) - .05, W(I.uma) - .05],
  [W(I.tudo) - .05, W(I.tudo) + .9],
];
const capsEl = document.getElementById('caps');
const CAPS = GROUPS.map(([a, b], gi) => {
  const el = D(capsEl, 'cap'); const inner = D(el, 'capin');
  const words = [];
  for (let i = a; i <= b; i++) {
    let txt = (i in DISP) ? DISP[i] : WD[i].w;
    txt = txt.replace(/["“”]/g, '').replace(/[.,!:;…]+$/, '').replace(/\.\.\.$/, '');
    if (txt.length > 3 && txt === txt.toUpperCase() && /[A-ZÀ-Ý]/.test(txt)) txt = txt.toLowerCase();
    if (/\?$/.test(WD[i].w) && !/\?$/.test(txt)) txt += '?';
    const s = D(inner, 'cw' + (KEY.has(i) ? ' k' : BAD.has(i) ? ' bad' : ''), txt);
    words.push({ el: s, s: W(i), e: WE(i) });
  }
  const t0 = W(a) - 0.06;
  const nextStart = gi + 1 < GROUPS.length ? W(GROUPS[gi + 1][0]) - 0.06 : 1e9;
  const t1 = Math.min(nextStart, WE(b) + 0.5);
  return { el, inner, words, t0, t1, fit: 1 };
});
function updateCaps(t) {
  for (const c of CAPS) {
    const hidden = HIDE_CAPS.some(([a, b]) => c.t0 + .07 >= a && c.t0 + .07 < b);
    if (hidden || t < c.t0 || t >= c.t1) { if (c.el.style.display !== 'none') c.el.style.display = 'none'; continue; }
    c.el.style.display = 'block';
    if (!c.measured) { c.measured = true; const w = c.inner.offsetWidth; c.fit = Math.min(1, 900 / Math.max(1, w)); }
    const k = E.back(P(t, c.t0, .22));
    tf(c.el, { y: (1 - k) * 34, s: c.fit * mix(.86, 1, k), op: clamp(P(t, c.t0, .1)) });
    for (const w of c.words) {
      const active = t >= w.s - .03 && t < w.e + .06, past = t >= w.e + .06;
      const pk = E.back(P(t, w.s - .03, .18));
      w.el.style.opacity = (active || past) ? 1 : .34;
      w.el.style.transform = `translateY(${active ? -6 * pk : 0}px) scale(${active ? mix(1, 1.08, pk) : 1})`;
    }
  }
}

/* ================================================================
   BARRA DE PROMPT — o elemento-assinatura do vídeo.
   Prompt fraco (vermelho) é digitado junto com a fala, "morre" de um jeito diferente em cada troca,
   e o prompt forte (azul/violeta) é digitado por cima, com as palavras-chave em gradiente.
   ================================================================ */
const PH = (txt) => txt.split(/(\[[^\]]+\])/).filter(Boolean).map(x => x[0] === '[' ? [x.slice(1, -1), 'hl'] : [x, '']);
function pbar(parent, y, h = 230) {
  const el = B(parent, 540, y, 960, h, 'pbar weak');
  const tag = D(el, 'pb-tag weak', '❌ PROMPT FRACO');
  const txt = D(el, 'pb-txt');
  const send = D(el, 'pb-send off', icon('send', 46, '#fff', 2.4));
  const strike = D(el, 'pb-strike', '', 'top:68px');
  const xm = B(el, 870, h / 2, 150, 150, 'xmark', icon('x', 90, '#fff', 3.4));
  return { el, tag, txt, send, strike, xm, h, mode: '' };
}
/* p = { weak:[texto, t0, t1], kill:[t, tipo], strong:[texto, t0, t1], send:t }
   tipos de "morte": laser | x | melt | pixel | shred | backspace */
function pbConfig(pb, p) {
  pb.p = p; pb.wp = PH(p.weak[0]); pb.sp = PH(p.strong ? p.strong[0] : '');
  pb.wl = pb.wp.reduce((n, x) => n + x[0].length, 0); pb.sl = pb.sp.reduce((n, x) => n + x[0].length, 0);
  const [w, w0, w1] = p.weak;
  // digitação do prompt fraco: tecla por tecla (fala devagar), variando o tom de cada tecla
  const Rn = rng(Math.round(w0 * 100));
  const ks = ['keyboard-letter-soft', 'keyboard-letter-medium', 'keyboard-letter-firm'];
  for (let i = 0; i < pb.wl; i++) { const tt = mix(w0, w1, i / pb.wl); if (w[i] === ' ') sfx(tt, 'keyboard-space-soft', -9, { rate: .95 + Rn() * .1 }); else sfx(tt, ks[i % 3], -8, { rate: .88 + Rn() * .24, pan: (Rn() - .5) * .3 }); }
  if (p.strong) {
    const [s, s0, s1] = p.strong, d = s1 - s0;
    // prompt forte: digitação rápida e contínua (gravação de digitação real), curta o bastante para não brigar com a voz
    const id = d > 2.6 ? 'keyboard-typing-quick-long' : d > 1.3 ? 'keyboard-typing-quick-medium' : 'keyboard-typing-quick-short';
    sfx(s0, id, -10, { pan: [-.15, .15] });
    if (p.send) { sfx(p.send - .02, 'keyboard-return-firm', -6); sfx(p.send + .05, 'ui-scifi-send', -5); }
  }
}
function partsHTML(parts, n, cls = '', letter = null) {
  let out = '', c = 0;
  for (const [str, k] of parts) {
    if (c >= n) break;
    const take = str.slice(0, Math.max(0, n - c)); c += str.length;
    let inner = take;
    if (letter) inner = [...take].map((ch, j) => `<span class="lt" style="${letter(c - str.length + j)}">${ch}</span>`).join('');
    out += k ? `<span class="${k}">${inner}</span>` : inner;
  }
  return out;
}
function pbUpdate(pb, t) {
  const p = pb.p, [, w0, w1] = p.weak, [kt, kind] = p.kill || [1e9, ''];
  const KD = .36;
  const strongOn = p.strong && t >= kt + KD;
  const mode = strongOn ? 'strong' : 'weak';
  if (pb.mode !== mode) { pb.mode = mode; pb.el.className = 'abs pbar ' + mode; pb.tag.className = 'pb-tag ' + mode; pb.tag.innerHTML = mode === 'weak' ? '❌ PROMPT FRACO' : '✅ PROMPT FORTE'; }
  const blink = Math.floor(t * 2.4) % 2 === 0;
  let html = '', txtT = { op: 1 };
  tf(pb.xm, { op: 0 }); pb.strike.style.width = '0px';
  if (!strongOn) {
    const n = Math.round(pb.wl * clamp((t - w0) / Math.max(.05, w1 - w0)));
    const k = t >= kt ? clamp((t - kt) / KD) : -1;
    let letter = null, n2 = n, cls = '';
    if (k >= 0) {
      if (kind === 'backspace') n2 = Math.round(pb.wl * (1 - E.in(k)));
      if (kind === 'melt') letter = j => { const d = clamp(k * 1.6 - (j % 7) * .06); return `transform:translateY(${(d * d * 260).toFixed(1)}px) rotate(${((j % 2 ? 1 : -1) * d * 50).toFixed(1)}deg);opacity:${(1 - d).toFixed(2)};color:#FF5C7A`; };
      if (kind === 'shred') letter = j => `transform:translateY(${((j % 2 ? -1 : 1) * E.in(k) * 90).toFixed(1)}px);opacity:${(1 - E.in(k)).toFixed(2)};color:#FF5C7A`;
      if (kind === 'pixel') txtT = { b: k * 16, op: 1 - E.in(k), sx: 1 + k * .25 };
      if (kind === 'laser') { pb.strike.style.width = (Math.min(1, k * 3) * (pb.wlen || 520)).toFixed(0) + 'px'; txtT = { op: 1 - E.in(clamp((k - .45) / .55)), y: E.in(clamp((k - .45) / .55)) * 30 }; }
      if (kind === 'x') { const xk = E.back(clamp(k * 3)); tf(pb.xm, { s: mix(2.2, 1, xk), r: (1 - xk) * 40, op: clamp(k * 4) * (1 - clamp((k - .75) * 4)) }); txtT = { op: 1 - E.in(clamp((k - .5) * 2)) }; }
      cls = 'color:#FF7A90';
    }
    html = `<span style="${cls}">` + partsHTML(pb.wp, n2, '', letter) + '</span>' + ((k < 0 && blink) || (k < 0 && n < pb.wl) ? '<span class="caret"></span>' : '');
  } else {
    const [, s0, s1] = p.strong;
    const n = Math.round(pb.sl * clamp((t - s0) / Math.max(.05, s1 - s0)));
    const sent = p.send && t >= p.send;
    html = partsHTML(pb.sp, n) + (!sent && (n < pb.sl || blink) ? '<span class="caret"></span>' : '');
    txtT = { op: clamp((t - kt - KD) / .08 + .3) };
  }
  if (pb._html !== html) { pb.txt.innerHTML = html; pb._html = html; }
  if (!pb.wlen && pb.mode === 'weak' && t >= w1 && t < kt && pb.txt.firstChild) pb.wlen = Math.min(780, pb.txt.firstChild.offsetWidth + 30);
  tf(pb.txt, txtT);
  const sk = p.send ? P(t, p.send, .4) : 0;
  pb.send.className = 'pb-send' + (p.send && t >= p.send - .3 ? '' : ' off');
  tf(pb.send, { s: sk > 0 && sk < 1 ? 1 - .25 * Math.sin(sk * Math.PI) : 1 });
}

/* ================================================================
   CENAS
   ================================================================ */
const cam = document.getElementById('cam');
const scenes = [];
function scene(o) { o.root = D(cam, 'scene'); o.root.style.display = 'none'; o.build(o.root); scenes.push(o); return o; }
const CAMK = [];   // movimentos de câmera: {t, d, s, y} (zoom e enquadramento)
const camMove = (t, d, s, y = 0, ease = E.io) => CAMK.push({ t, d, s, y, ease });
const glitchWord = (txt, cls = 'grad-r') => `<span class="glitch"><span class="gl" style="color:#00E5FF;mix-blend-mode:screen">${txt}</span><span class="gl" style="color:#FF2E8A;mix-blend-mode:screen">${txt}</span><span class="${cls}" style="position:relative">${txt}</span></span>`;
const fall = (e, t, t0, o = {}) => { const k = Math.max(0, t - t0); tf(e, { x: (o.x || 0) + (o.vx || 0) * k, y: (o.y || 0) + (o.vy || -200) * k + 1800 * k * k, r: (o.vr || 120) * k, s: o.s || 1, op: 1 - clamp(k / .5) }); };
const pulse = (t, t0, a = .12, sp = 9) => t > t0 ? 1 + a * Math.exp(-(t - t0) * sp) : 1;

/* ---------- 1. TEXTO → ROTEIRO DE 30 SEGUNDOS (gancho) ---------- */
scene({
  start: SC.s1, end: SC.s2, mood: [1, .6, .9, .2, .1], tin: 'cut',
  build(r) {
    this.no = R(r, 400, 'anton', glitchWord('NÃO'), 'font-size:330px');
    this.glC = this.no.querySelectorAll('.gl')[0]; this.glM = this.no.querySelectorAll('.gl')[1];
    this.es = R(r, 710, 'anton', 'ESCREVA', 'font-size:220px;color:#fff');
    this.esG = R(r, 710, 'anton grad-g', 'ESCREVA', 'font-size:220px');
    this.pb = pbar(r, 640);
    this.tRot = W(F('roteiro'));
    this.tl = B(r, 540, 850, 900, 150, 'glass');
    D(this.tl, 'abs kicker', `<span style="display:inline-block;vertical-align:-6px;margin-right:10px">${icon('timer', 32, '#9fc0ff', 2.4)}</span>ROTEIRO`, 'left:30px;top:18px;font-size:24px;color:#cfd6f5');
    this.clock = D(this.tl, 'abs mono', '00:00', 'right:30px;top:12px;font-size:34px;font-weight:800;color:#fff');
    const tlr = D(this.tl, 'abs tl', '', 'left:24px;right:24px;top:64px;height:64px');
    this.blk = [['HOOK', .14, '#FF4D6D'], ['DESENVOLVIMENTO', .64, '#6E5BFF'], ['CTA', .22, '#18B26B']].map(([n, f, c]) =>
      { const d = D(tlr, '', n, `flex:${f};background:${c}33;font-size:22px`); d._c = c; return d; });
    this.wall = B(r, 540, 1140, 900, 300, 'wall');
    this.wtxt = D(this.wall, 'abs', '', 'left:0;right:0;top:0');
    const Rn = rng(5); let h = '';
    for (let i = 0; i < 30; i++) h += '<p>' + 'Lorem ipsum conteúdo genérico que serve pra qualquer pessoa e não fala com ninguém, com introdução longa e conclusão óbvia. '.slice(0, 60 + Math.floor(Rn() * 70)) + '</p>';
    this.wtxt.innerHTML = h;
    this.wtag = D(this.wall, 'abs chip gray', 'ANTES', 'left:24px;top:20px;height:52px;font-size:24px');
    this.wcnt = D(this.wall, 'abs mono', '', 'right:28px;top:26px;font-size:26px;font-weight:800;color:#FF8FA3');
    this.st = B(r, 540, 1140, 760, 150, 'stamp', 'TEXTÃO GENÉRICO', 'font-size:86px');
    pbConfig(this.pb, { weak: ['faça um texto', W(I.faca) - .05, W(I.texto) + .3], kill: [W(I.escreva2) - .03, 'laser'],
      strong: ['reescreva como se fosse um [roteiro de 30 segundos]', W(I.reesc) - .02, W(I.segundos) + .4], send: W(I.a1) - .06 });
    // som: abre com impacto + glitch no quadro 0 (nunca em silêncio)
    sfx(0, 'cinematic-slam-big', -1); sfx(0.02, 'digital-glitch-clear', -6); glitch(0, 1, .3); shake(0, 16, .45); flash(0, .3, .25);
    sfx(W(I.faca) - .2, 'move-zoom-out', -8);
    sfx(W(I.escreva2) - .02, 'digital-denied', -4); glitch(W(I.escreva2) - .02, .7, .16); shake(W(I.escreva2), 8);
    sfx(W(I.escreva2) + .25, 'notification-success-pluck', -9);
    sfx(this.tRot, 'pop-medium-in', -6);
    sfx(W(I.trinta), 'time-stopwatch', -11);
    sfx(W(I.a1) + .02, 'whoosh-medium-soft', -6);
    sfx(W(I.para) + .05, 'digital-power-down', -7);
    sfx(W(I.textao), 'impact-heavy-firm', -2); shake(W(I.textao), 14);
    sfx(W(I.generico) + .5, 'transform-deflate', -8);
  },
  update(t) {
    // "NÃO" gigante já no quadro 0, encolhe para o topo quando o prompt começa; no "Escreva:" ele cai e o "ESCREVA" fica verde
    const tUp = W(I.faca) - .2, kUp = E.io(P(t, tUp, .45)), tK = W(I.escreva2) - .03;
    const g = Math.max(.5 * Math.exp(-t * 6), t > tK ? Math.exp(-(t - tK) * 7) : 0), j = Math.sin(t * 91) * 10 * g;
    this.glC.style.transform = `translate(${(-14 * g + j).toFixed(1)}px,0)`; this.glC.style.opacity = g > .02 ? .9 : 0;
    this.glM.style.transform = `translate(${(14 * g - j).toFixed(1)}px,0)`; this.glM.style.opacity = g > .02 ? .9 : 0;
    if (t < tK) tf(this.no, { x: mix(0, -165, kUp), y: mix(0, -130, kUp), s: mix(1, .36, kUp) * mix(1.12, 1, E.out(P(t, 0, .4))) * pulse(t, 0, .1) });
    else fall(this.no, t, tK, { x: -165, y: -130, s: .36, vx: -300, vr: -160 });
    const esS = mix(1, .5, kUp), esX = mix(0, 130, kUp) * (1 - E.io(P(t, tK + .1, .4))), esY = mix(0, -450, kUp);
    tf(this.es, { x: esX, y: esY, s: esS * mix(1.08, 1, E.out(P(t, 0, .4))), op: t < tK + .12 ? 1 : 0 });
    tf(this.esG, { x: esX, y: esY, s: esS * pulse(t, tK + .1, .15), op: t >= tK + .12 ? 1 : 0 });
    A(this.pb.el, t, tUp + .1, { dy: 80, from: .9, ease: E.out, y: 170 * (1 - E.io(P(t, this.tRot - .35, .4))) });
    pbUpdate(this.pb, t);
    // linha do tempo do roteiro de 30 s
    A(this.tl, t, this.tRot - .05, { dy: 40, from: .85 });
    const fk = P(t, W(I.trinta), W(I.a1) + .3 - W(I.trinta));
    this.clock.textContent = '00:' + String(Math.round(30 * fk)).padStart(2, '0');
    let acc = 0; const fr = [.14, .64, .22];
    this.blk.forEach((b, i) => { const on = fk > acc; b.style.background = on ? b._c : b._c + '33'; acc += fr[i]; });
    // textão genérico: rola sem parar, congela no "para", leva o carimbo
    const wIn = W(I.a1) - .02;
    A(this.wall, t, wIn, { dy: 160, from: .9, ease: E.out, out: W(I.generico) + .5, os: .4, oy: 120 });
    const tStop = W(I.para) + .05, sc = (Math.min(t, tStop) - wIn) * 420;
    tf(this.wtxt, { y: -Math.max(0, sc) % 900 });
    this.wcnt.textContent = Math.round(1200 + Math.max(0, Math.min(t, tStop) - wIn) * 640).toLocaleString('pt-BR') + ' palavras';
    this.wall.style.filter = t > tStop ? `grayscale(1) brightness(${(1 - .35 * P(t, tStop, .3)).toFixed(2)})` : '';
    stampIn(this.st, t, W(I.textao) - .02, { r: -6, out: W(I.generico) + .5 });
  }
});

/* ---------- 2. IDEIAS → 5 ÂNGULOS QUE NINGUÉM USA (funil) ---------- */
scene({
  start: SC.s2, end: SC.s3, mood: [.7, 1, .4, .3, .2], tin: 'whip',
  build(r) {
    this.pb = pbar(r, 470);
    const IDEAS = [['5 dicas de…', 270, 700], ['motivação', 760, 690], ['tendências', 500, 800], ['rotina', 860, 815], ['bastidores', 250, 910], ['dicas rápidas', 680, 920]];
    this.ideas = IDEAS.map(([txt, x, y]) => { const e = B(r, x, y, 330, 74, 'idea', txt); e._x = x; e._y = y; return e; });
    // funil
    this.fun = B(r, 540, 840, 620, 400, '', `<svg width="620" height="400" viewBox="0 0 620 400" style="display:block;overflow:visible"><defs><linearGradient id="fg" x1="0" x2="1"><stop offset="0" stop-color="#5B9BFF"/><stop offset=".55" stop-color="#B48CFF"/><stop offset="1" stop-color="#FF7AC2"/></linearGradient></defs>
      <path class="fp" d="M20 20 H600 L360 250 V380 H260 V250 Z" fill="rgba(120,130,255,.08)" stroke="#59618a" stroke-width="8" stroke-linejoin="round"/></svg>`);
    this.fpath = this.fun.querySelector('.fp');
    this.parts = []; { const Rn = rng(3); for (let i = 0; i < 26; i++) this.parts.push({ el: B(r, 0, 0, 22, 22, '', '', `border-radius:50%;background:${['#59618a', '#7d849f', '#4a5070'][i % 3]}`), x: 300 + Rn() * 480, ph: Rn(), sp: .55 + Rn() * .5 }); }
    const COLS = ['#FF4D6D', '#FF9F1C', '#FFD43B', '#3DDC84', '#5B9BFF'], ICS = ['eye', 'bolt', 'target', 'bulb', 'spark'];
    this.cards = COLS.map((c, i) => B(r, 140 + i * 200, 1170, 176, 176, 'mini', `<span class="anton" style="font-size:64px">${String(i + 1).padStart(2, '0')}</span>${icon(ICS[i], 40, '#fff', 2.4)}`, `background:linear-gradient(160deg,${c},${c}aa);box-shadow:0 20px 50px ${c}55`));
    this.lab = R(r, 1290, 'kicker', 'ÂNGULOS QUE NINGUÉM USA', 'font-size:26px;color:#fff');
    // enquanto o prompt forte é digitado: 5 vagas vazias (no "cinco") e o contador de quem usa esse ângulo (no "ninguém")
    this.slots = COLS.map((c, i) => B(r, 140 + i * 200, 1170, 176, 176, '', '<span class="anton" style="font-size:72px;color:rgba(255,255,255,.28)">?</span>', `display:flex;align-items:center;justify-content:center;border-radius:30px;border:4px dashed ${c}88;background:rgba(255,255,255,.03)`));
    this.badge = B(r, 540, 820, 600, 96, 'chip', `${icon('eye', 42, '#FF8FA3', 2.4)}<span class="anton" style="font-size:56px;min-width:150px;text-align:right">0</span><span>criadores usando</span>`, 'height:96px;justify-content:center;background:rgba(255,77,109,.12);border:2px solid #FF5C7A;color:#FFB3C1');
    this.badgeN = this.badge.querySelector('.anton');
    this.slots.forEach((_, i) => sfx(W(I.cinco) + .05 + i * .07, 'ui-scifi-hover', -12, { rate: .92 + i * .05, pan: (i - 2) * .3 }));
    sfx(W(I.ninguem) - .02, 'appear-flip-quick', -9); sfx(W(I.ninguem) + .12, 'data-decrease-short', -11);
    pbConfig(this.pb, { weak: ['me dê ideias', W(I.me1) - .05, W(I.ideias) + .35], kill: [W(I.peca2) - .03, 'x'],
      strong: ['me dê [5 ângulos] que [ninguém está usando] sobre esse tema', W(I.me2) - .02, W(I.tema) + .3], send: W(I.quando) - .05 });
    const pops = ['pop-small-in', 'pop-small-bubble', 'pop-medium-bubble'];
    this.ideas.forEach((_, i) => sfx(W(I.ideias) + .08 + i * .085, pops[i % 3], -11, { rate: .9 + i * .05, pan: (this.ideas[i]._x - 540) / 600 }));
    sfx(W(I.peca2) - .03, 'notification-error-clear', -6); shake(W(I.peca2), 9);
    sfx(W(I.peca2) + .05, 'faller-1s-soft', -10);
    sfx(W(I.quando) - .02, 'whoosh-medium-soft', -8);
    sfx(W(I.filtro) - .05, 'digital-process-clear', -8);
    this.cards.forEach((_, i) => sfx(W(I.resultado) + i * .1, `tone-step-${i + 1}`, -7, { pan: (i - 2) * .3 }));
    sfx(W(I.completamente), 'impact-deep-hard', -1); sfx(W(I.completamente) + .02, 'shimmer-medium-bright', -9);
    shake(W(I.completamente), 16); flash(W(I.completamente), .3); burst(W(I.completamente), 540, 1170, { n: 50, sp: 1300, seed: 2 });
  },
  update(t) {
    A(this.pb.el, t, this.start, { dy: -60, from: .92, ease: E.out });
    pbUpdate(this.pb, t);
    const tK = W(I.peca2) - .03;
    this.ideas.forEach((e, i) => {
      const t0 = W(I.ideias) + .08 + i * .085;
      if (t < tK) { const k = E.back(P(t, t0, .35)); tf(e, { x: mix(540 - e._x, 0, k), y: mix(520 - e._y, 0, k) + Math.sin(t * 3 + i) * 5, s: mix(.3, 1, k), op: clamp(P(t, t0, .1)) }); }
      else fall(e, t, tK + i * .03, { vx: (e._x - 540) * .8, vy: -300, vr: (i % 2 ? 1 : -1) * 140 });
    });
    const tf0 = W(I.quando) - .05;
    A(this.fun, t, tf0, { dy: 60, from: .8, ease: E.out });
    const glow = P(t, W(I.filtro) - .05, .3);
    this.fpath.setAttribute('stroke', glow > 0 ? 'url(#fg)' : '#59618a');
    this.fun.style.filter = glow > 0 ? `drop-shadow(0 0 ${(30 * (1 + .3 * Math.sin(t * 12))).toFixed(0)}px rgba(150,130,255,.7))` : '';
    this.parts.forEach((p, i) => {
      const on = t > tf0 + .1 && t < W(I.completamente);
      const k = ((t * p.sp + p.ph) % 1);
      const y = 560 + k * 420, x = mix(p.x, 540 + (p.x - 540) * .12, clamp((y - 660) / 230));
      tf(p.el, { x: x, y: y, op: on ? (y > 1000 ? 0 : .9) * clamp(P(t, tf0 + .1, .3)) : 0, s: y > 900 ? .6 : 1 });
    });
    this.cards.forEach((e, i) => {
      const t0 = W(I.resultado) + i * .1, k = E.back(P(t, t0, .4));
      tf(e, { x: mix(540 - (140 + i * 200), 0, k), y: mix(-180, 0, k), s: mix(.2, 1, k) * pulse(t, W(I.completamente) + i * .03, .25, 8), op: clamp(P(t, t0, .08)), r: (1 - k) * (i - 2) * 20 });
    });
    A(this.lab, t, W(I.completamente) + .1, { dy: 20, from: .9 });
    this.slots.forEach((e, i) => { const k = E.back(P(t, W(I.cinco) + .05 + i * .07, .3)); tf(e, { s: mix(.4, 1, k) * (1 + .03 * Math.sin(t * 5 + i)), op: clamp(P(t, W(I.cinco) + .05 + i * .07, .08)) * (1 - clamp(P(t, W(I.resultado) + i * .1, .1))) }); });
    A(this.badge, t, W(I.ninguem) - .02, { from: .6, ease: E.back, out: W(I.quando) - .15, od: .2, os: .8 });
    const nb = Math.round(1240 * (1 - E.out(P(t, W(I.ninguem) + .12, .6))));
    this.badgeN.textContent = nb.toLocaleString('pt-BR');
  }
});

/* ---------- 3. BOM → ESPECÍFICO (zoom na palavra, a IA confusa, alvo) ---------- */
scene({
  start: SC.s3, end: SC.s4, mood: [.4, .8, .2, 1, .5], tin: 'zoom',
  build(r) {
    this.pb = pbar(r, 420, 180);
    this.lab = R(r, 560, 'kicker', 'VAGO', 'font-size:30px;color:#FF8FA3');
    this.lab2 = R(r, 560, 'kicker', 'ESPECÍFICO ✓', 'font-size:30px;color:#5CFFB0');
    this.w1 = R(r, 620, 'bigword', 'bom', 'color:#9aa1bd;font-size:250px');
    this.strike = B(r, 540, 760, 460, 16, '', '', 'border-radius:16px;background:#FF2E4D;box-shadow:0 0 30px rgba(255,46,77,.8)');
    this.w2 = R(r, 640, 'serif grad', 'específico', 'font-size:200px;line-height:1');
    this.bot = B(r, 540, 1030, 260, 260, '', `<div style="width:260px;height:260px;border-radius:50%;background:radial-gradient(circle,#2a3160,#151a36);display:flex;align-items:center;justify-content:center;box-shadow:0 0 80px rgba(91,155,255,.35)">${icon('robot', 150, '#cfe0ff', 1.6)}</div>`);
    const TH = [['engraçado?', 250, 860], ['formal?', 840, 880], ['curtinho?', 540, 1250]];
    this.th = TH.map(([s, x, y]) => { const e = B(r, x, y, 320, 90, 'thought', s); e._x = x; e._y = y; return e; });
    this.tgt = B(r, 540, 1030, 330, 330, '', `<svg width="330" height="330" viewBox="0 0 330 330" style="display:block"><circle cx="165" cy="165" r="160" fill="#FF2E4D"/><circle cx="165" cy="165" r="118" fill="#fff"/><circle cx="165" cy="165" r="78" fill="#FF2E4D"/><circle cx="165" cy="165" r="38" fill="#fff"/><circle cx="165" cy="165" r="16" fill="#FF2E4D"/></svg>`);
    this.arrow = B(r, 540, 1030, 420, 60, '', `<svg width="420" height="60" viewBox="0 0 420 60" style="display:block"><path d="M0 30 H360" stroke="#FFD43B" stroke-width="12" stroke-linecap="round"/><path d="M330 8 L410 30 L330 52 Z" fill="#FFD43B"/><path d="M0 30 L-10 8 M0 30 L-10 52" stroke="#FFD43B" stroke-width="10"/></svg>`);
    pbConfig(this.pb, { weak: ['escreva um post bom', this.start + .08, this.start + .5], kill: [W(I.especifico) - .42, 'backspace'],
      strong: ['escreva um post [específico]', W(I.especifico) - .06, W(I.especifico) + .25] });
    camMove(W(I.bom1) + .1, 1.3, 1.1, -220); camMove(W(I.a3) - .1, .5, 1, 0);
    sfx(W(I.bom1), 'impact-light-firm', -5);
    sfx(W(I.bom1) + .35, 'move-zoom-in', -9);
    sfx(W(I.coloque) + .05, 'writing-marker-draw', -7);
    sfx(W(I.especifico) - .05, 'swish-medium', -7); sfx(W(I.especifico) + .06, 'shimmer-short-bright', -7);
    sfx(W(I.a3) - .08, 'move-zoom-out', -9); sfx(W(I.a3) + .1, 'digital-power-up', -10);
    [W(I.sabe1), W(I.bom2), W(I.voce3)].forEach((x, i) => sfx(x, ['ui-scifi-notification', 'ui-scifi-info', 'ui-scifi-mention'][i], -7, { pan: [-.5, .5, 0][i] }));
    sfx(W(I.mas) - .02, 'appear-poof', -8);
    sfx(W(I.especifica) - .02, 'whoosh-fast-medium', -6, { pan: [-.6, 0] }); sfx(W(I.especifica) + .1, 'impact-medium-hard', -2); shake(W(I.especifica) + .1, 12);
    burst(W(I.especifica) + .1, 540, 1030, { n: 36, cols: ['#FFD43B', '#fff', '#FF2E4D'], sp: 1100, seed: 4 });
  },
  update(t) {
    A(this.pb.el, t, this.start, { dy: -40, from: .9, ease: E.out });
    pbUpdate(this.pb, t);
    const tS = W(I.especifico) - .1, up = E.io(P(t, W(I.a3) - .1, .5));
    const gY = -mix(0, 150, up), gS = mix(1, .62, up);
    A(this.lab, t, W(I.bom1), { from: .9, out: tS, od: .15, y: gY });
    A(this.lab2, t, tS + .15, { from: .9, y: gY, out: W(I.a3) - .15, od: .2 });
    const k1 = P(t, W(I.bom1) - .05, .25), out1 = E.in(P(t, tS, .2));
    tf(this.w1, { s: mix(1.7, 1, E.in(k1)) * pulse(t, W(I.bom1) + .2, .06), op: clamp(k1 * 4) * (1 - out1), y: -out1 * 220, b: out1 * 14 });
    this.strike.style.width = (460 * E.out(P(t, W(I.coloque) + .05, .25))).toFixed(0) + 'px';
    tf(this.strike, { op: t < tS ? 1 : 0, x: 0 });
    const k2 = E.back(P(t, tS + .05, .35));
    tf(this.w2, { y: mix(220, 0, k2) + gY * 1.15, s: gS * pulse(t, tS + .3, .08), op: clamp(P(t, tS + .05, .1)), b: (1 - clamp(k2 * 2)) * 14 });
    // a IA não sabe o que é "bom pra você"
    const tB = W(I.a3) + .05, tM = W(I.mas) - .02;
    const bo = E.in(P(t, tM, .25));
    tf(this.bot, { s: mix(.4, 1, E.back(P(t, tB, .45))) * (1 - bo * .6), op: clamp(P(t, tB, .1)) * (1 - bo), r: t > tB ? Math.sin(t * 5) * 6 : 0 });
    this.th.forEach((e, i) => {
      const t0 = [W(I.sabe1), W(I.bom2), W(I.voce3)][i];
      const k = E.back(P(t, t0, .35)), q = E.in(P(t, tM, .2));
      tf(e, { x: (540 - e._x) * (1 - k), y: (1030 - e._y) * (1 - k) + Math.sin(t * 2.4 + i) * 8, s: mix(.2, 1, k) * mix(1, 1.4, q), op: clamp(P(t, t0, .08)) * (1 - q), b: q * 10 });
    });
    // ...mas sabe ser específica: flecha no centro do alvo
    A(this.tgt, t, tM + .08, { from: .3, d: .4 });
    const ta = W(I.especifica) + .1, ka = P(t, ta - .22, .22);
    tf(this.arrow, { x: mix(-760, -190, E.in(ka)), r: 0, op: t > ta - .22 ? 1 : 0, y: (t > ta ? Math.sin((t - ta) * 60) * 6 * Math.exp(-(t - ta) * 8) : 0) });
    tf(this.tgt, { s: clamp(P(t, tM + .08, .4)) > 0 ? E.back(P(t, tM + .08, .4)) * pulse(t, ta, .08) : 0, op: clamp(P(t, tM + .08, .1)) });
  }
});

/* ---------- 4. RESUMA → EXTRAIA 3 PONTOS · CRIADOR × ROBÔ ---------- */
scene({
  start: SC.s4, end: SC.s5, mood: [.9, .3, .6, .7, .2], tin: 'glitch',
  build(r) {
    this.pb = pbar(r, 430, 200);
    const doc = this.doc = B(r, 540, 900, 760, 560, 'doc');
    D(doc, 'abs', '', 'left:44px;top:40px;width:420px;height:34px;border-radius:10px;background:#17153B');
    const LINES = 13; this.mk = [];
    for (let i = 0; i < LINES; i++) { const y = 110 + i * 33; D(doc, 'ln', '', `top:${y}px;width:${560 + ((i * 97) % 110)}px`); }
    [2, 6, 10].forEach(i => this.mk.push(D(doc, 'mk', '', `top:${110 + i * 33 - 9}px`)));
    this.scan = D(doc, 'abs', '', 'left:0;right:0;height:6px;background:#2f7bff;box-shadow:0 0 30px 8px rgba(47,123,255,.6)');
    const PTS = [['O erro que todo mundo comete', '2,4K'], ['O número que ninguém espera', '1,8K'], ['A frase que dá vontade de enviar', '3,1K']];
    this.pts = PTS.map(([s, n], i) => { const e = B(r, 540, 720 + i * 140, 900, 116, 'pt', `<span class="n">${i + 1}</span>${s}<span class="sh">${icon('share', 30, '#2f7bff', 2.6)}<i style="font-style:normal">0</i></span>`); e._n = e.querySelector('.sh i'); e._v = parseFloat(n.replace(',', '.')); return e; });
    // chave robô × criador
    this.bulb = B(r, 540, 700, 140, 140, '', icon('bulb', 140, '#FFD43B', 1.8));
    this.tog = B(r, 540, 930, 700, 220, 'tog');
    this.knob = D(this.tog, 'knob', '', 'left:14px;width:186px;height:186px');
    this.sideL = B(r, 300, 1150, 300, 160, 'side', `${icon('robot', 70, '#9aa1bd', 2)}<span>ROBÔ</span>`, 'color:#9aa1bd');
    this.sideR = B(r, 780, 1150, 300, 160, 'side', `${icon('clap', 70, '#fff', 2)}<span>CRIADOR</span>`, 'color:#fff');
    this.rx = B(r, 300, 1112, 96, 96, 'xmark', icon('x', 54, '#fff', 3.6));
    pbConfig(this.pb, { weak: ['resuma isso', W(I.resuma) - .05, W(I.isso1) + .3], kill: [W(I.por) - .03, 'melt'],
      strong: ['[extraia] os [3 pontos mais compartilháveis]', W(I.extraia) - .02, W(I.compart) + .45], send: W(I.compart) + .5 });
    sfx(W(I.por) - .01, 'transform-deflate', -8);
    sfx(W(I.extraia) + .05, 'digital-scan-subtle', -9);
    [W(I.tres), W(I.pontos) + .05, W(I.pontos) + .42].forEach((x, i) => sfx(x, 'writing-highlighter', -6, { rate: [.95, 1.05, 1.14][i], pan: [-.3, 0, .3][i] }));
    this.tOut = W(I.compart) + .15;
    this.pts.forEach((_, i) => sfx(this.tOut + .1 + i * .12, ['pop-medium-in', 'pop-large-in', 'pop-medium-out'][i], -8));
    sfx(this.tOut + .35, 'data-countup-short', -11);
    sfx(W(I.agora) - .05, 'zip-out-medium', -8);
    sfx(W(I.criador) - .05, 'click-toggle-on-firm', -3); sfx(W(I.criador) + .05, 'shimmer-short-sparkle', -8);
    burst(W(I.criador), 780, 930, { n: 30, cols: ['#FFD43B', '#FF7AC2', '#fff'], sp: 900, seed: 8 });
    sfx(W(I.robo) - .02, 'robo-glitch-1', -9); glitch(W(I.robo) - .02, .5, .2);
  },
  update(t) {
    const tA = W(I.agora) - .05;
    A(this.pb.el, t, this.start, { from: .92, out: tA, oy: -300, od: .3 });
    pbUpdate(this.pb, t);
    A(this.doc, t, this.start + .08, { dy: 120, from: .92, ease: E.out, out: this.tOut, ox: -420, os: .5, od: .35 });
    const sp = P(t, W(I.extraia), W(I.tres) - W(I.extraia) + .1);
    this.scan.style.top = (70 + sp * 440).toFixed(0) + 'px'; this.scan.style.opacity = sp > 0 && sp < 1 ? 1 : 0;
    [W(I.tres), W(I.pontos) + .05, W(I.pontos) + .42].forEach((x, i) => { this.mk[i].style.width = (600 * E.out(P(t, x, .25))).toFixed(0) + 'px'; });
    this.pts.forEach((e, i) => {
      const t0 = this.tOut + .1 + i * .12, k = E.out(P(t, t0, .4));
      tf(e, { x: mix(-260, 0, k), y: mix(180 - i * 140 + (i * 33 * 4 - 140), 0, k), s: mix(.5, 1, k), op: clamp(P(t, t0, .1)) * (1 - E.in(P(t, tA, .25))), r: (1 - k) * -8 });
      e._n.textContent = (e._v * E.out(P(t, t0 + .2, .8))).toFixed(1).replace('.', ',') + 'K';
    });
    const on = E.back(P(t, W(I.criador) - .05, .3));
    A(this.tog, t, tA + .05, { dy: 80, from: .8 });
    this.knob.style.left = mix(14, 700 - 14 - 186 - 6, on).toFixed(1) + 'px';
    this.tog.style.background = on > .5 ? 'linear-gradient(90deg,rgba(91,155,255,.35),rgba(180,140,255,.55),rgba(255,122,194,.55))' : 'rgba(255,255,255,.08)';
    A(this.sideL, t, tA + .12, { dy: 40, from: .9 }); A(this.sideR, t, tA + .18, { dy: 40, from: .9 });
    this.sideR.style.filter = on > .5 ? 'drop-shadow(0 0 20px rgba(255,200,80,.8))' : 'opacity(.6)';
    tf(this.bulb, { s: mix(.6, 1, on) * pulse(t, W(I.criador), .2), op: clamp(P(t, tA + .1, .2)) * mix(.25, 1, on) });
    this.bulb.style.filter = on > .5 ? 'drop-shadow(0 0 40px rgba(255,212,59,.9))' : 'grayscale(1)';
    stampIn(this.rx, t, W(I.robo) - .02, { r: 0, from: 2 });
    if (t > W(I.robo)) { this.sideL.style.color = '#FF5C7A'; this.sideL.style.textDecoration = 'line-through'; } else { this.sideL.style.color = '#9aa1bd'; this.sideL.style.textDecoration = ''; }
  }
});

/* ---------- 5. LEGENDA → HOOK DE 7 PALAVRAS QUE PARA O SCROLL · PRECISÃO ---------- */
scene({
  start: SC.s5, end: SC.s6, mood: [.6, .5, 1, .4, .3], tin: 'swipe',
  build(r) {
    this.pb = pbar(r, 450, 190);
    const ph = this.ph = B(r, 540, 1000, 470, 780, 'phone');
    const sc = D(ph, 'screen');
    this.feed = D(sc, 'abs', '', 'left:0;right:0;top:0');
    const GR = [['#FF7A59', '#5A1F78'], ['#0F5864', '#A6EBD8'], ['#83400F', '#FFC870'], ['#1E3A8A', '#66AFFF'], ['#3b1d60', '#FF7AC2'], ['#18B26B', '#0B3D20']];
    let h = '';
    for (let i = 0; i < 14; i++) { const [a, b] = GR[i % GR.length]; h += `<div class="post" style="top:${i * 380}px;height:380px;background:linear-gradient(160deg,${a},${b})"><div style="position:absolute;left:24px;top:24px;display:flex;align-items:center;gap:12px"><span style="width:44px;height:44px;border-radius:50%;background:#fff3"></span><span style="width:160px;height:16px;border-radius:8px;background:#fff6"></span></div><div style="position:absolute;left:24px;bottom:30px;width:300px;height:14px;border-radius:7px;background:#fff5"></div><div style="position:absolute;left:24px;bottom:58px;width:220px;height:14px;border-radius:7px;background:#fff5"></div></div>`; }
    this.feed.innerHTML = h;
    const HOOK = ['Ninguém', 'te', 'contou', 'isso', 'sobre', 'a', 'IA'];
    this.hookBox = D(sc, 'abs', '', 'left:20px;right:20px;top:250px;display:flex;flex-wrap:wrap;gap:10px;justify-content:center');
    this.hw = HOOK.map((w, i) => D(this.hookBox, 'wblk', `<span style="font:800 18px JetBrains Mono;color:#8a4dff;margin-right:6px">${i + 1}</span>${w}`));
    this.st = B(r, 540, 1000, 420, 150, 'stamp', '✋ PAROU', 'font-size:84px');
    // lente de precisão
    this.lens = B(r, 540, 800, 560, 560, '', '', 'border-radius:50%;background:radial-gradient(circle,#1a2046,#0c0f22 72%);box-shadow:0 0 0 4px rgba(255,255,255,.12),0 0 120px rgba(91,155,255,.35)');
    this.ans = D(this.lens, 'abs', '<div style="font:700 24px JetBrains Mono;letter-spacing:3px;color:#9AA6D6;margin-bottom:12px">RESPOSTA</div>“Ninguém te contou isso sobre a IA.”', 'left:70px;right:70px;top:190px;text-align:center;font-weight:800;font-size:44px;line-height:1.15;color:#fff');
    this.cross = D(this.lens, 'abs', `<svg width="560" height="560" viewBox="0 0 560 560" style="display:block"><circle cx="280" cy="280" r="250" fill="none" stroke="#5CFFB0" stroke-width="5" stroke-dasharray="40 18"/><path d="M280 0v90M280 470v90M0 280h90M470 280h90" stroke="#5CFFB0" stroke-width="6"/></svg>`, 'left:0;top:0');
    this.pct = D(this.lens, 'abs mono', '', 'left:0;right:0;bottom:70px;text-align:center;font-size:40px;font-weight:800;color:#5CFFB0');
    this.m1 = B(r, 540, 1170, 880, 60, 'meter', '<span style="width:200px">COMANDO</span><div class="mtrack"><i></i></div>');
    this.m2 = B(r, 540, 1250, 880, 60, 'meter', '<span style="width:200px">RESPOSTA</span><div class="mtrack"><i></i></div>');
    pbConfig(this.pb, { weak: ['escreva uma legenda', W(I.escreva5) - .05, W(I.legenda) + .4], kill: [W(I.diga5) - .03, 'pixel'],
      strong: ['escreva um [hook de 7 palavras] que [pare o scroll]', W(I.escreva5b) - .02, W(I.scroll) + .2] });
    sfx(this.start + .15, 'swipe-fast-soft', -9); sfx(this.start + 1.3, 'swipe-medium-soft', -12); sfx(W(I.diga5) + .6, 'swipe-fast-firm', -13);
    sfx(W(I.diga5) - .02, 'appear-dissolve', -6);
    this.hw.forEach((_, i) => sfx(W(I.sete) + .05 + i * .075, 'ui-glass-press', -10, { rate: 1 + i * .06 }));
    this.tStop = W(I.scroll) + .02;
    sfx(W(I.pare) - .12, 'vinil-backspin', -6); sfx(this.tStop, 'impact-heavy-hard', -1); shake(this.tStop, 18); flash(this.tStop, .2);
    sfx(W(I.quanto) + .25, 'whoosh-medium-medium', -8);
    sfx(W(I.preciso) + .02, 'data-bar-grow', -8); sfx(W(I.preciso) + .1, 'mechanical-slider-light', -10);
    sfx(W(I.precisa) + .02, 'data-progress-short', -9); sfx(W(I.precisa) + .35, 'mechanical-lock-light', -2); sfx(W(I.precisa) + .4, 'digital-blip-clear', -9);
  },
  update(t) {
    const tQ = W(I.quanto) + .22;
    A(this.pb.el, t, this.start, { dy: -60, from: .92, ease: E.out, out: tQ, oy: -320, od: .3 });
    pbUpdate(this.pb, t);
    A(this.ph, t, this.start + .05, { dy: 400, from: .9, ease: E.out, out: tQ, os: .6, oy: 300, od: .3 });
    // feed rolando rápido e freando de uma vez no "scroll"
    const v = 2300, t0 = this.start, tA = W(I.pare) - .12, tB = this.tStop;
    let y;
    if (t < tA) y = v * (t - t0);
    else if (t < tB) { const d = t - tA, T = tB - tA; y = v * (tA - t0) + v * (d - d * d / (2 * T)); }
    else y = v * (tA - t0) + v * (tB - tA) / 2;
    const yStop = v * (tA - t0) + v * (tB - tA) / 2, snap = Math.round(yStop / 380) * 380 + 110;
    if (t >= tB) { const k = E.back(P(t, tB, .3)); y = mix(yStop, snap, k); }
    const speed = t < tA ? v : t < tB ? v * (1 - (t - tA) / (tB - tA)) : 0;
    this.feed.style.transform = `translateY(${(-(y % (380 * 6))).toFixed(1)}px)`;
    this.feed.style.filter = speed > 200 ? `blur(${(speed / 300).toFixed(1)}px)` : '';
    this.hw.forEach((e, i) => { const k = E.back(P(t, W(I.sete) + .05 + i * .075, .25)); e.style.transform = `scale(${k.toFixed(3)})`; e.style.opacity = clamp(k * 3).toFixed(2); });
    stampIn(this.st, t, tB + .02, { r: -8, d: .18, out: tQ, od: .2 });
    // lente: a resposta entra em foco conforme o comando fica preciso
    A(this.lens, t, tQ + .1, { from: .5, d: .45 });
    const f1 = E.out(P(t, W(I.preciso), .5)), f2 = E.out(P(t, W(I.precisa), .5));
    this.m1.querySelector('i').style.width = (100 * f1) + '%'; this.m2.querySelector('i').style.width = (100 * f2) + '%';
    A(this.m1, t, tQ + .25, { dy: 30, from: .95 }); A(this.m2, t, tQ + .32, { dy: 30, from: .95 });
    tf(this.ans, { b: mix(18, 0, (f1 * .45 + f2 * .55)), s: 1 });
    const lk = E.back(P(t, W(I.precisa) + .33, .3));
    tf(this.cross, { r: (1 - lk) * 90 + (t < W(I.precisa) + .33 ? t * 40 : 0), s: mix(1.25, 1, lk) });
    this.pct.textContent = t > W(I.precisa) + .33 ? 'ALVO TRAVADO ✓' : Math.round(30 + 40 * f1 + 30 * f2) + '%';
  }
});

/* ---------- 6. MELHORE → REESCREVA COM O TOM DE QUEM JÁ TESTOU ---------- */
scene({
  start: SC.s6, end: SC.s7, mood: [.3, .7, .9, .2, .6], tin: 'mosaic',
  build(r) {
    this.nv = R(r, 330, 'anton', glitchWord('NUNCA'), 'font-size:150px');
    this.glC = this.nv.querySelectorAll('.gl')[0]; this.glM = this.nv.querySelectorAll('.gl')[1];
    this.pb = pbar(r, 665, 240);
    this.sl = B(r, 540, 920, 940, 180, 'glass');
    D(this.sl, 'abs kicker', 'TOM DE VOZ', 'left:34px;top:22px;font-size:24px');
    this.trk = D(this.sl, 'abs slider', '', 'left:60px;right:60px;top:92px');
    this.kn = D(this.trk, 'sknob');
    D(this.sl, 'abs', '🤖 genérico', 'left:40px;bottom:14px;font-weight:700;font-size:26px;color:#9aa1bd');
    D(this.sl, 'abs', '🧠 quem já testou', 'right:40px;bottom:14px;font-weight:800;font-size:26px;color:#fff');
    const CK = ['um exemplo real', 'o erro que eu cometi', 'o resultado na prática'];
    this.ck = CK.map((s, i) => { const e = B(r, 540, 1080 + i * 78, 700, 70, 'check', `<span class="cbox"></span>${s}`); e._b = e.querySelector('.cbox'); return e; });
    this.st = B(r, 540, 1372, 820, 130, 'stamp green', 'TESTADO NA PRÁTICA ✓', 'font-size:74px');
    pbConfig(this.pb, { weak: ['melhore esse texto', W(I.melhore) - .05, W(I.texto6) + .35], kill: [W(I.diga6) - .03, 'shred'],
      strong: ['reescreva com o [tom de alguém que já testou] isso [na prática]', W(I.reesc6) - .02, W(I.pratica) + .45], send: W(I.pratica) + .5 });
    this.tCk = [W(I.testou), W(I.isso6) + .05, W(I.pratica) - .12];
    sfx(W(I.nunca) - .02, 'impact-medium-firm', -3); glitch(W(I.nunca) - .02, .6, .2); shake(W(I.nunca), 10);
    sfx(W(I.diga6) - .02, 'props-scissors', -5);
    sfx(W(I.reesc6) + .15, 'transform-grow', -11);
    sfx(W(I.tom), 'mechanical-slider-heavy', -8);
    this.tCk.forEach((x, i) => sfx(x, ['writing-pen-tick', 'writing-marker-tick', 'writing-pencil-tick'][i], -5));
    sfx(W(I.pratica) + .12, 'impact-deep-firm', -8); sfx(W(I.pratica) + .16, 'notification-success-warm', -10); shake(W(I.pratica) + .12, 10);
  },
  update(t) {
    const tN = W(I.nunca) - .04, tD = W(I.diga6) - .03;
    const g = t > tN ? Math.exp(-(t - tN) * 5) : 0, j = Math.sin(t * 91) * 10 * g;
    this.glC.style.transform = `translate(${(-12 * g + j).toFixed(1)}px,0)`; this.glC.style.opacity = g > .02 ? .9 : 0;
    this.glM.style.transform = `translate(${(12 * g - j).toFixed(1)}px,0)`; this.glM.style.opacity = g > .02 ? .9 : 0;
    const kn = P(t, tN, .25);
    if (t < tD) tf(this.nv, { s: mix(1.8, 1, E.in(kn)) * pulse(t, tN + .25, .08), op: clamp(kn * 4) });
    else fall(this.nv, t, tD, { vy: -500, vr: 30 });
    A(this.pb.el, t, this.start + .05, { dy: 60, from: .92, ease: E.out });
    pbUpdate(this.pb, t);
    A(this.sl, t, W(I.reesc6) + .12, { dy: 60, from: .9 });
    const kp = E.io(P(t, W(I.tom), W(I.testou) - W(I.tom) + .1));
    this.kn.style.left = (mix(-10, 820 - 66, kp)).toFixed(1) + 'px';
    this.ck.forEach((e, i) => {
      A(e, t, W(I.reesc6) + .3 + i * .1, { dx: -40, from: 1, ease: E.out });
      const on = t >= this.tCk[i];
      e._b.innerHTML = on ? icon('check', 40, '#5CFFB0', 3.4) : ''; e._b.style.borderColor = on ? '#5CFFB0' : 'rgba(255,255,255,.35)';
      e.style.color = on ? '#fff' : '#cfd6f5';
      if (on) tf(e._b, { s: pulse(t, this.tCk[i], .4, 10) });
    });
    stampIn(this.st, t, W(I.pratica) + .1, { r: -4 });
  }
});

/* ---------- 7. UMA PALAVRA TROCADA MUDA TUDO ---------- */
const PAIRS = [['texto', 'roteiro'], ['ideias', 'ângulos'], ['bom', 'específico'], ['resuma', 'extraia'], ['legenda', 'hook'], ['melhore', 'reescreva']];
scene({
  start: SC.s7, end: SC.s8, mood: [.8, 1, .5, .6, .3], tin: 'flash',
  build(r) {
    this.one = R(r, 360, 'anton', '<span class="grad">1</span> PALAVRA', 'font-size:150px;color:#fff');
    this.row = B(r, 540, 700, 980, 160, '', '', 'display:flex;align-items:center;justify-content:center;gap:28px');
    this.wa = D(this.row, 'chip', '', 'height:120px;font-size:58px;background:#3a2030;color:#FF8FA3;border-color:#FF5C7A;text-decoration:line-through;text-decoration-thickness:6px');
    D(this.row, '', icon('arrowR', 80, '#fff', 3));
    this.wb = D(this.row, 'chip', '', 'height:120px;font-size:66px;font-family:Instrument Serif;font-style:italic;font-weight:400;background:linear-gradient(90deg,#2f7bff,#8a4dff);border-color:rgba(255,255,255,.4)');
    this.tudo = R(r, 350, 'anton grad', 'MUDA TUDO', 'font-size:196px');
    const MINI = [['timer', 'ROTEIRO 30s', '#FF4D6D'], ['eye', '5 ÂNGULOS', '#FF9F1C'], ['target', 'ESPECÍFICO', '#FFD43B'], ['share', '3 PONTOS', '#3DDC84'], ['hand', 'HOOK 7', '#5B9BFF'], ['brain', 'TESTADO', '#B48CFF']];
    this.mini = MINI.map(([ic, s, c], i) => { const x = 210 + (i % 3) * 330, y = 800 + Math.floor(i / 3) * 230; const e = B(r, x, y, 300, 200, 'mini', `${icon(ic, 64, '#fff', 2.2)}<span>${s}</span>`, `background:linear-gradient(160deg,${c}dd,${c}66);box-shadow:0 20px 60px ${c}55`); e._x = x; e._y = y; return e; });
    this.tSpin = W(I.uma) + .05; this.tLand = W(I.trocada) + .1;
    sfx(this.tSpin, 'mechanical-ratchet-light', -7);
    sfx(this.tLand, 'click-latch-firm', -4);
    sfx(W(I.tudo) - .01, 'reverse-whoosh-medium-strong', -7);
    sfx(W(I.tudo), 'cinematic-slam-massive', -2); sfx(W(I.tudo) + .02, 'bass-sub-drop-long', -9);
    shake(W(I.tudo), 26, .6); flash(W(I.tudo), .65, .35); glitch(W(I.tudo), .8, .15);
    burst(W(I.tudo), 540, 700, { n: 120, sp: 2200, life: 1.3, grav: 300, seed: 11 });
    camMove(W(I.muda7) - .05, .35, .9, 0, E.in); camMove(W(I.tudo), .5, 1, 0, E.out);
  },
  update(t) {
    const tT = W(I.tudo);
    A(this.one, t, this.start + .05, { from: 1.3, ease: E.out, out: tT - .05, os: .3, od: .15 });
    const spin = t < this.tLand ? Math.floor((t - this.tSpin) * 14) : 2;
    const pr = PAIRS[((spin % 6) + 6) % 6];
    if (this.wa.textContent !== pr[0]) { this.wa.textContent = pr[0]; this.wb.textContent = pr[1]; }
    const jig = t < this.tLand && t > this.tSpin ? Math.sin(t * 80) * 4 : 0;
    A(this.row, t, this.start + .1, { from: .7, y: jig, out: tT - .05, os: .2, od: .15 });
    tf(this.row, { y: jig, s: (t < tT - .05 ? 1 : mix(1, .2, E.in(P(t, tT - .05, .12)))) * pulse(t, this.tLand, .1), op: t < tT ? clamp(P(t, this.start + .1, .15)) : 0 });
    tf(this.tudo, { s: mix(2.4, 1, E.out(P(t, tT, .3))) * (1 + .02 * Math.sin(t * 6)), op: clamp(P(t, tT, .06)) });
    this.mini.forEach((e, i) => {
      const k = E.back(P(t, tT + .02 + i * .04, .5));
      tf(e, { x: (540 - e._x) * (1 - k), y: (700 - e._y) * (1 - k) + (k >= 1 ? Math.sin(t * 2 + i) * 6 : 0), s: mix(.1, 1, k), r: (1 - k) * (i - 2.5) * 30, op: clamp(P(t, tT, .05)) });
    });
  }
});

/* ---------- 8. ...CONTEÚDO QUE REALMENTE VIRALIZA (contador + gráfico) ---------- */
scene({
  start: SC.s8, end: SC.s9, mood: [.5, .7, .8, 1, .7], tin: 'spin',
  build(r) {
    this.lab = R(r, 370, 'kicker', `<span style="display:inline-block;vertical-align:-8px;margin-right:12px">${icon('eye', 40, '#9AA6D6', 2.4)}</span>VISUALIZAÇÕES`, 'font-size:30px');
    this.num = R(r, 430, 'views', '0');
    this.st = B(r, 540, 720, 640, 140, 'stamp', 'VIRALIZOU 🚀', 'font-size:84px;background:linear-gradient(90deg,#FF4D6D,#FF9F1C)');
    this.gc = B(r, 540, 1050, 900, 400, 'glass');
    let grid = ''; for (let i = 1; i < 4; i++) grid += `<path d="M40 ${i * 90 + 20} H860" stroke="rgba(255,255,255,.08)" stroke-width="2"/>`;
    this.gc.innerHTML = `<svg width="900" height="400" viewBox="0 0 900 400" style="display:block;overflow:visible"><defs><linearGradient id="lg" x1="0" x2="1"><stop offset="0" stop-color="#5B9BFF"/><stop offset=".6" stop-color="#B48CFF"/><stop offset="1" stop-color="#FF7AC2"/></linearGradient><linearGradient id="la" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="rgba(180,140,255,.45)"/><stop offset="1" stop-color="rgba(180,140,255,0)"/></linearGradient></defs>${grid}<path class="ar" fill="url(#la)"/><path class="ln" fill="none" stroke="url(#lg)" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    this.ln = this.gc.querySelector('.ln'); this.ar = this.gc.querySelector('.ar');
    this.rk = B(this.gc, 0, 0, 90, 90, '', icon('rocket', 90, '#FFD43B', 2));
    this.t0 = W(I.criar) - .1; this.t1 = W(I.viraliza);
    sfx(this.t0 + .05, 'data-countup-long', -12);
    sfx(this.t1, 'boom-hit-strong', -1); sfx(this.t1 + .02, 'data-number-land', -6); sfx(this.t1 + .08, 'celebration-popper', -7);
    shake(this.t1, 18); flash(this.t1, .3);
    burst(this.t1 + .05, 540, 720, { n: 110, conf: true, cols: ['#FFD43B', '#FF4D6D', '#5B9BFF', '#3DDC84', '#fff', '#B48CFF'], sp: 1700, life: 1.8, grav: 1400, seed: 21 });
  },
  update(t) {
    A(this.lab, t, this.start + .05, { dy: 20, from: .9 });
    const k = P(t, this.t0, this.t1 - this.t0), ke = Math.pow(k, 2.6);
    const v = Math.round(1248903 * ke);
    this.num.textContent = v.toLocaleString('pt-BR');
    tf(this.num, { s: mix(.8, 1, E.out(P(t, this.start, .3))) * pulse(t, this.t1, .18), op: clamp(P(t, this.start, .12)) });
    this.num.style.color = t >= this.t1 ? '#FFD43B' : '#fff';
    A(this.gc, t, this.start + .1, { dy: 80, from: .9 });
    // curva exponencial desenhada até onde o contador está
    const N = 60, pts = [];
    for (let i = 0; i <= N; i++) { const x = i / N; if (x > Math.max(.02, k)) break; pts.push([40 + x * 800, 360 - 320 * Math.pow(x, 2.6)]); }
    const d = 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L');
    this.ln.setAttribute('d', d); const lp = pts[pts.length - 1];
    this.ar.setAttribute('d', d + ` L${lp[0].toFixed(1)} 380 L40 380 Z`);
    const fly = E.in(P(t, this.t1 + .35, .6));
    tf(this.rk, { x: lp[0] - 45 + fly * 400, y: lp[1] - 60 - fly * 900, r: -10, op: t > this.t0 ? 1 : 0 });
    stampIn(this.st, t, this.t1 + .02, { r: -5 });
  }
});

/* ---------- 9. CTA: SEGUE + COMENTA ---------- */
scene({
  start: SC.s9, end: DUR, mood: [.6, .9, .4, .8, .5], tin: 'dissolve', last: true,
  build(r) {
    const pr = this.pr = D(r, 'abs', '', 'left:0;top:0;width:1080px;height:1920px;transform-origin:540px 560px');
    this.av = B(pr, 540, 450, 190, 190, 'ring', '<div class="avatar" style="width:176px;height:176px;font-size:90px">G</div>');
    this.nm = R(pr, 570, '', '@gabriel_km_1', 'font-weight:800;font-size:54px');
    this.bio = R(pr, 640, '', 'IA pra crescer de verdade', 'font-weight:600;font-size:34px;color:#AEB6D9');
    this.coins = [3, 5, 8].map((n, ci) => Array.from({ length: n }, (_, k) => B(pr, 410 + ci * 130, 880 - k * 22, 100, 30, '', '', 'border-radius:50%;background:linear-gradient(180deg,#FFE27A,#E0A800);border:3px solid #9a6b00')));
    this.fb = B(pr, 540, 990, 520, 112, 'follow', 'Seguir', 'background:#2f7bff');
    this.cur = cursor(pr);
    const pn = this.pn = B(r, 540, 1110, 960, 470, 'card');
    D(pn, 'abs', '💬 Comenta: qual você testa primeiro?', 'left:34px;top:26px;font-weight:800;font-size:38px');
    const OPT = ['roteiro de 30s', '5 ângulos', 'específico', '3 pontos', 'hook de 7', 'tom de quem testou'];
    const OC = ['#FF4D6D', '#FF9F1C', '#E0B000', '#18B26B', '#2f7bff', '#8a4dff'];
    this.opts = OPT.map((s, i) => D(pn, 'opt', `<span class="n" style="background:${OC[i]}">${i + 1}</span>${s}`, `position:absolute;left:${34 + (i % 2) * 452}px;top:${100 + Math.floor(i / 2) * 92}px;width:430px`));
    this.bub = D(pn, 'abs', '', 'right:30px;bottom:-34px;padding:18px 28px;border-radius:30px 30px 8px 30px;background:#2b3563;font-weight:700;font-size:36px;white-space:nowrap');
    sfx(W(I.quer) + .02, 'appear-burst', -9);
    sfx(W(I.crescer) + .05, 'money-coin-stack', -5);
    sfx(W(I.segue) + .02, 'click-button-firm', -2); sfx(W(I.segue) + .1, 'notification-success-pluck', -7);
    sfx(W(I.comenta) - .05, 'swipe-medium-firm', -8);
    const GL = ['ui-glass-select', 'ui-glass-focus', 'ui-glass-check', 'ui-glass-snap', 'ui-glass-press', 'ui-glass-reaction'];
    this.tO = i => W(I.qual) + i * .1;
    OPT.forEach((_, i) => sfx(this.tO(i), GL[i], -11, { rate: 1 + i * .04, pan: (i % 2 ? .3 : -.3) }));
    this.tTy = W(I.testar) - .05; this.tSend = W(I.primeiro) + .55;
    sfx(this.tTy, 'keyboard-typing-quick-short', -12); sfx(this.tSend, 'notification-message-out-clear', -9);
    sfx(DUR - 1.3, 'sting-tech-short', -8);
  },
  update(t) {
    const tC = W(I.comenta) - .05, up = E.io(P(t, tC, .45));
    tf(this.pr, { y: -mix(0, 105, up), s: mix(1, .78, up) });
    A(this.av, t, this.start + .1, { from: .3, d: .5 });
    A(this.nm, t, this.start + .2, { dy: 30, from: .9 }); A(this.bio, t, this.start + .28, { dy: 30, from: .9 });
    this.coins.forEach((st, ci) => st.forEach((c, k) => { const t0 = W(I.crescer) - .05 + ci * .08 + k * .035; const kk = E.out(P(t, t0, .18)); tf(c, { y: -60 * (1 - kk), op: clamp(P(t, t0, .05)) * (1 - clamp(up * 3)) }); }));
    const followed = t >= W(I.segue) + .02;
    A(this.fb, t, this.start + .35, { dy: 40, from: .8 });
    this.fb.innerHTML = followed ? `${icon('check', 42, '#fff', 3)}Seguindo` : 'Seguir';
    this.fb.style.background = followed ? '#262c4a' : '#2f7bff';
    if (followed) tf(this.fb, { s: pulse(t, W(I.segue) + .02, .12) });
    moveCursor(this.cur, t, [[W(I.me9) - .5, 760, 1200], [W(I.segue) - .05, 600, 1010]], [W(I.segue) + .02], [W(I.me9) - .5, tC]);
    A(this.pn, t, tC, { dy: 500, from: 1, ease: E.out, d: .45 });
    this.opts.forEach((e, i) => { const k = E.back(P(t, this.tO(i), .3)); e.style.transform = `scale(${mix(.6, 1, k).toFixed(3)})`; e.style.opacity = clamp(k * 3).toFixed(2);
      const sel = i === 4 && t > this.tSend; e.style.borderColor = sel ? '#5CFFB0' : 'rgba(255,255,255,.1)'; e.style.background = sel ? 'rgba(92,255,176,.12)' : 'rgba(255,255,255,.06)'; });
    const msg = 'a 5, com certeza 🔥', n = Math.round(msg.length * P(t, this.tTy, .7));
    this.bub.textContent = [...msg].slice(0, n).join('');
    tf(this.bub, { op: t > this.tTy ? 1 : 0, s: pulse(t, this.tSend, .12) });
  }
});

/* ================================================================
   TRANSIÇÕES — cada troca de capítulo tem uma transição e um som diferentes
   ================================================================ */
scenes.forEach((s, i) => { s.next = scenes[i + 1]; s.prev = scenes[i - 1]; });
const TSFX = {
  whip: [[-.0, 'whoosh-fast-hard', -4, { pan: [.7, -.7] }]],
  zoom: [[-.02, 'reverse-whoosh-short-strong', -5], [.02, 'move-zoom-in', -8]],
  glitch: [[0, 'digital-glitch-clear', -5], [.03, 'glitch-perc-3', -10]],
  swipe: [[0, 'swipe-fast-firm', -5], [.02, 'whoosh-fast-soft', -10, { pan: [0, 0] }]],
  mosaic: [[-.05, 'zip-in-hard', -6], [.02, 'digital-scramble', -11]],
  flash: [[-.02, 'reverse-whoosh-long-soft', -6]],
  spin: [[0, 'move-spin', -6], [.02, 'whoosh-medium-hard', -9]],
  dissolve: [[0, 'shimmer-long-soft', -12]],
};
scenes.forEach(s => { if (s.tin && TSFX[s.tin]) TSFX[s.tin].forEach(([dt, id, db, o]) => sfx(s.start + dt, id, db, o || {})); if (s.tin === 'glitch') glitch(s.start, 1, .22); });
const MOSAIC_T = scenes.filter(s => s.tin === 'mosaic').map(s => s.start);
SFX.sort((a, b) => a.t - b.t);
const XO = .2, XI = .3;   // duração da saída e da entrada
function transIn(kind, k) {   // k: 0 -> 1 (entrada)
  const e = E.out(k);
  switch (kind) {
    case 'whip': return { x: 760 * (1 - e), sx: 1 + .25 * (1 - e), b: 30 * (1 - e) };
    case 'zoom': return { s: mix(.5, 1, e), b: 18 * (1 - e) };
    case 'swipe': return { y: 1100 * (1 - e), b: 24 * (1 - e) };
    case 'flash': return { s: mix(1.2, 1, e), b: 10 * (1 - e) };
    case 'spin': return { r: -90 * (1 - e), s: mix(.6, 1, e), b: 16 * (1 - e) };
    case 'dissolve': return { op: e, b: 14 * (1 - e), s: mix(1.06, 1, e) };
    default: return {};
  }
}
function transOut(kind, k) {  // k: 0 -> 1 (saída, antes do corte)
  const e = E.in(k);
  switch (kind) {
    case 'whip': return { x: -760 * e, sx: 1 + .25 * e, b: 30 * e };
    case 'zoom': return { s: mix(1, 2.6, e), b: 20 * e, op: 1 - e * .6 };
    case 'swipe': return { y: -1100 * e, b: 24 * e };
    case 'flash': return { s: mix(1, 1.3, e), b: 8 * e };
    case 'spin': return { r: 90 * e, s: mix(1, 1.6, e), b: 16 * e, op: 1 - e };
    case 'dissolve': return { op: 1 - e, b: 14 * e };
    default: return {};
  }
}
function camAt(t) {
  let s = 1, y = 0;
  for (const k of CAMK) { if (t < k.t) break; const e = k.ease(P(t, k.t, k.d)); s = mix(s, k.s, e); y = mix(y, k.y, e); }
  return { s, y };
}
function moodAt(t) {
  const s = scenes.slice().reverse().find(s => t >= s.start) || scenes[0];
  const k = E.io(P(t, s.start, .8)), pm = s.prev ? s.prev.mood : s.mood;
  return s.mood.map((v, i) => mix(pm[i], v, k));
}

function renderAt(t) {
  t = Math.max(0, Math.min(t, DUR - 1e-3));
  const md = moodAt(t);
  blobs.forEach((b, i) => tf(b.el, { x: b.x + Math.sin(t * b.sp + i) * b.ax, y: b.y + Math.cos(t * b.sp * 1.3 + i * 2) * b.ay, s: 1 + .08 * Math.sin(t * .5 + i), op: .2 + .55 * md[i] }));
  floor.style.backgroundPosition = `0 ${(t * 60) % 120}px`; floor.style.opacity = .22;
  dots.forEach(d => { const y = (d.y - t * d.sp + 1920 * 4) % 1920; tf(d.el, { x: d.x + Math.sin(t + d.ph) * 20, y, s: d.s, op: (.25 + .35 * Math.sin(t * 2 + d.ph)) * .8 }); });
  const fi = Math.floor(t * 30);
  grainEl.style.backgroundImage = GRAINS[fi % 4];
  grainEl.style.backgroundPosition = `${(fi * 73) % 256}px ${(fi * 151) % 256}px`;

  // câmera: tremida + zoom programado + respiro
  let sx = 0, sy = 0, sr = 0;
  for (const s of SHAKES) { if (t >= s.t && t < s.t + s.d) { const k = (t - s.t) / s.d, a = s.a * Math.pow(1 - k, 2); sx += Math.sin(t * 71 + s.t) * a; sy += Math.cos(t * 83 + s.t * 2) * a; sr += Math.sin(t * 57) * a * .03; } }
  let gl = 0; for (const g of GLITCHES) if (t >= g.t && t < g.t + g.d) gl = Math.max(gl, g.a * (1 - (t - g.t) / g.d));
  if (gl > 0) sx += (((fi * 37) % 7) - 3) * 9 * gl;
  const cz = camAt(t);
  tf(cam, { x: sx, y: sy - cz.y * (cz.s - 1) * 4, r: sr, s: cz.s * (1 + .006 * Math.sin(t * .9)) });
  cam.style.filter = gl > .05 ? `drop-shadow(${(14 * gl).toFixed(1)}px 0 0 rgba(255,0,90,.75)) drop-shadow(${(-14 * gl).toFixed(1)}px 0 0 rgba(0,230,255,.75))` : '';
  SLICES.forEach((e, i) => { if (gl > .05) { const Rn = rng(fi * 7 + i); e.style.display = 'block'; e.style.top = (Rn() * 1900).toFixed(0) + 'px'; e.style.height = (4 + Rn() * 40).toFixed(0) + 'px'; e.style.transform = `translateX(${((Rn() - .5) * 120 * gl).toFixed(0)}px)`; } else e.style.display = 'none'; });
  let fl = 0; for (const f of FLASHES) if (t >= f.t && t < f.t + f.d) fl = Math.max(fl, f.a * (1 - (t - f.t) / f.d));
  for (const s of scenes) if (s.tin === 'flash' && t >= s.start - .08 && t < s.start + .3) fl = Math.max(fl, .9 * (1 - Math.abs(t - s.start) / .3));
  flashEl.style.opacity = fl.toFixed(3);

  // cenas + transições
  for (const s of scenes) {
    const nx = s.next, outKind = nx ? nx.tin : null;
    const hasOut = nx && !['cut', 'glitch', 'mosaic'].includes(outKind);
    const visible = t >= s.start - 1e-4 && t < s.end;
    if (!visible) { if (s.root.style.display !== 'none') s.root.style.display = 'none'; continue; }
    s.root.style.display = 'block';
    let o = { x: 0, y: 0, s: 1, sx: undefined, r: 0, b: 0, op: 1 };
    if (s.tin && !['cut', 'glitch', 'mosaic'].includes(s.tin) && t < s.start + XI) Object.assign(o, transIn(s.tin, P(t, s.start, XI)));
    if (hasOut && t >= s.end - XO) { const q = transOut(outKind, P(t, s.end - XO, XO)); o = { ...o, ...q, s: (o.s || 1) * (q.s || 1) }; }
    const drift = 1 + .03 * P(t, s.start, Math.max(1, s.end - s.start));
    tf(s.root, { x: o.x, y: o.y, s: o.s * drift, sx: o.sx !== undefined ? o.sx * drift : undefined, sy: o.sx !== undefined ? drift : undefined, r: o.r, op: o.op, b: o.b });
    s.update(t);
  }

  // mosaico (transição-assinatura do canal)
  let mzOn = false;
  for (const tc of MOSAIC_T) {
    if (t < tc - .3 || t > tc + .36) continue;
    mzOn = true;
    MZ.forEach(m => {
      const d = (m.i * .5 + (15 - m.j) * .6 + ((m.i * 7 + m.j * 13) % 5) * .4) * .012;
      const kin = E.out(P(t, tc - .28 + d, .16)), kout = E.in(P(t, tc + .04 + d, .16));
      const s = kin * (1 - kout);
      m.el.style.transform = `scale(${s.toFixed(3)})`; m.el.style.opacity = s > .01 ? 1 : 0;
    });
  }
  mosaicEl.style.display = mzOn ? 'block' : 'none';

  // partículas
  let pi = 0;
  for (const bu of BURSTS) {
    const dt = t - bu.t; if (dt < 0 || dt > bu.life) continue;
    const Rn = rng(bu.seed);
    for (let k = 0; k < bu.n && pi < SPK.length; k++, pi++) {
      const a = Rn() * Math.PI * 2, sp = bu.sp * (.35 + Rn() * .65), sz = bu.conf ? 1 : .5 + Rn() * 1.1;
      const x = bu.x + Math.cos(a) * sp * dt * (1 - dt * .35), y = bu.y + Math.sin(a) * sp * dt * (1 - dt * .35) - (bu.conf ? 600 * dt : 0) + bu.grav * dt * dt;
      const e = SPK[pi]; e.style.background = bu.cols[k % bu.cols.length];
      e.style.borderRadius = bu.conf ? '3px' : '50%'; e.style.width = bu.conf ? '16px' : '14px'; e.style.height = bu.conf ? '26px' : '14px';
      e.style.boxShadow = bu.conf ? '' : `0 0 18px ${bu.cols[k % bu.cols.length]}`;
      tf(e, { x, y, s: sz * (1 - dt / bu.life * .5), r: bu.conf ? dt * 720 * (Rn() - .5) : 0, op: 1 - Math.pow(dt / bu.life, 2) });
    }
  }
  for (; pi < SPK.length; pi++) if (SPK[pi].style.visibility !== 'hidden') tf(SPK[pi], { op: 0 });

  // topo
  CH.forEach(([a, b], i) => { segs[i].style.width = (100 * clamp((t - a) / (b - a))).toFixed(2) + '%'; });
  CH.forEach(([a, b], i) => {
    const on = t >= a && t < b, k = E.back(P(t, a, .4));
    tf(chapEls[i], { op: on ? (a === 0 ? 1 : clamp(P(t, a, .2))) : 0, y: on && a > 0 ? (1 - k) * 24 : 0, rx: on && a > 0 ? (1 - k) * 60 : 0 });
  });
  tf(topTitle, { op: 1, s: pulse(t, 0, .06) });

  updateCaps(t);
}
window.renderAt = renderAt;

const qs = new URLSearchParams(location.search);
window.READY = Promise.all([
  document.fonts.load('400 100px Anton'), document.fonts.load('800 60px "Inter Tight"'), document.fonts.load('900 60px "Inter Tight"'),
  document.fonts.load('italic 400 60px "Instrument Serif"'), document.fonts.load('700 30px "JetBrains Mono"'), document.fonts.load('60px Emoji', '🤯✨🔥🚀✋💬✅❌🤖🧠'),
]).then(() => document.fonts.ready).then(() => { renderAt(0); return true; });
if (!qs.has('render')) {
  document.body.classList.add('preview');
  const fit = () => { const s = Math.min(innerWidth / 1080, innerHeight / 1920); document.getElementById('stage').style.transform = `scale(${s})`; };
  addEventListener('resize', fit); fit();
  window.READY.then(() => {
    if (qs.has('t')) { renderAt(parseFloat(qs.get('t'))); return; }
    const t0 = performance.now();
    const loop = () => { renderAt(((performance.now() - t0) / 1000) % DUR); requestAnimationFrame(loop); };
    loop();
  });
}
})();
