/* Vídeo "Google x Canva x ChatGPT" — motor de animação quadro a quadro.
   Tudo é função do tempo t (segundos): window.renderAt(t) desenha o quadro exato.
   Os tempos vêm de timing.js (palavra por palavra da narração). */
(() => {
'use strict';
const WD = window.WORDS;
const W = i => WD[i].s, WE = i => WD[i].e;
const DUR = +(window.VOICE_DURATION + 0.75).toFixed(3);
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
const sfx = (t, type, g = 1) => SFX.push({ t: +Math.max(0, t).toFixed(3), type, g });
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
};
function icon(n, size = 40, color = 'currentColor', sw = 2.2) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" color="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" style="display:block">${IC[n]}</svg>`;
}
const SPARK_GRAD = (size, id) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" style="display:block"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5B9BFF"/><stop offset=".55" stop-color="#B48CFF"/><stop offset="1" stop-color="#FF7AC2"/></linearGradient></defs><path d="M12 1.5c.7 5.6 2.9 7.8 10.5 10.5-7.6 2.7-9.8 4.9-10.5 10.5-.7-5.6-2.9-7.8-10.5-10.5C9.1 9.3 11.3 7.1 12 1.5z" fill="url(#${id})"/></svg>`;
const CURSOR = '<svg width="64" height="64" viewBox="0 0 24 24"><path d="M4.5 2.5l15 8.3-6.6 1.9 3.9 7.4-3 1.6-3.9-7.4-5.4 4.6z" fill="#fff" stroke="#111" stroke-width="1.3" stroke-linejoin="round"/></svg>';
const GWORD = '<span style="color:#4285F4">G</span><span style="color:#EA4335">o</span><span style="color:#FBBC05">o</span><span style="color:#4285F4">g</span><span style="color:#34A853">l</span><span style="color:#EA4335">e</span>';

/* ---------------- imagens geradas no código ---------------- */
const PAL = {
  sunset: { sky: ['#0B1033', '#5A1F78', '#FF7A59'], sun: '#FFD98A', m: ['#6B2F86', '#46206A', '#2A1448', '#140A26'], water: '#0A0718', haze: 'rgba(255,170,150,.22)' },
  teal: { sky: ['#041A24', '#0F5864', '#A6EBD8'], sun: '#FFF6DA', m: ['#2F8483', '#1F6066', '#12404A', '#08252D'], water: '#03161C', haze: 'rgba(200,255,240,.18)' },
  gold: { sky: ['#160C08', '#83400F', '#FFC870'], sun: '#FFF3C4', m: ['#924F22', '#653516', '#3D1F0F', '#200F07'], water: '#120804', haze: 'rgba(255,220,160,.2)' },
  night: { sky: ['#020617', '#1E3A8A', '#66AFFF'], sun: '#E6F6FF', m: ['#2346B8', '#1E3A8A', '#172554', '#0A1130'], water: '#030818', haze: 'rgba(170,210,255,.18)' },
};
function landscape(w, h, pal, seed = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'), Rn = rng(seed), hz = h * 0.63;
  let gr = g.createLinearGradient(0, 0, 0, hz);
  gr.addColorStop(0, pal.sky[0]); gr.addColorStop(.58, pal.sky[1]); gr.addColorStop(1, pal.sky[2]);
  g.fillStyle = gr; g.fillRect(0, 0, w, hz + 2);
  for (let i = 0; i < w * 0.25; i++) {
    const x = Rn() * w, y = Rn() * hz * 0.6, s = Rn() < .08 ? 2.2 : 1.2;
    g.globalAlpha = Rn() * 0.85 * (1 - y / (hz * 0.6)); g.fillStyle = '#fff'; g.fillRect(x, y, s, s);
  }
  g.globalAlpha = 1;
  const sx = w * (0.5 + (Rn() - .5) * 0.25), sy = hz - h * 0.07, sr = w * 0.12;
  const sg = g.createRadialGradient(sx, sy, 0, sx, sy, sr * 3.4);
  sg.addColorStop(0, pal.sun); sg.addColorStop(.28, pal.sun + '99'); sg.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = sg; g.fillRect(0, 0, w, hz);
  g.fillStyle = pal.sun; g.beginPath(); g.arc(sx, sy, sr, 0, Math.PI * 2); g.fill();
  pal.m.forEach((col, li) => {
    const base = hz - h * (0.19 - li * 0.042), amp = h * (0.11 - li * 0.016);
    const f1 = (0.9 + Rn() * 1.2) / w * 6, f2 = (2 + Rn() * 2) / w * 6, p1 = Rn() * 10, p2 = Rn() * 10;
    g.beginPath(); g.moveTo(0, hz + 2);
    for (let x = 0; x <= w; x += 3) {
      const y = base - amp * (0.62 * Math.sin(x * f1 + p1) + 0.28 * Math.sin(x * f2 + p2) + 0.1 * Math.sin(x * f2 * 3.3 + p1 * 2));
      g.lineTo(x, y);
    }
    g.lineTo(w, hz + 2); g.closePath(); g.fillStyle = col; g.fill();
    const hg = g.createLinearGradient(0, base - amp, 0, hz);
    hg.addColorStop(0, 'rgba(0,0,0,0)'); hg.addColorStop(1, pal.haze); g.fillStyle = hg; g.fill();
  });
  const tmp = document.createElement('canvas'); tmp.width = w; tmp.height = h; tmp.getContext('2d').drawImage(c, 0, 0);
  g.save(); g.translate(0, hz * 2); g.scale(1, -1); g.globalAlpha = 0.5; g.drawImage(tmp, 0, 0, w, hz, 0, 0, w, hz); g.restore();
  const wg = g.createLinearGradient(0, hz, 0, h); wg.addColorStop(0, pal.water + '66'); wg.addColorStop(1, pal.water);
  g.fillStyle = wg; g.fillRect(0, hz, w, h - hz);
  for (let i = 0; i < 16; i++) {
    const y = hz + 4 + i * i * h * 0.0016, ww = sr * (1.7 - i * 0.08) * (0.55 + Rn() * 0.7);
    g.globalAlpha = 0.55 * (1 - i / 16); g.fillStyle = pal.sun; g.fillRect(sx - ww / 2, y, ww, Math.max(2, h * 0.004));
  }
  g.globalAlpha = 1;
  const vg = g.createRadialGradient(w / 2, h / 2, w * 0.3, w / 2, h / 2, w * 0.8);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.45)'); g.fillStyle = vg; g.fillRect(0, 0, w, h);
  return c;
}
function pixelate(src, px) {
  const w = src.width, h = src.height, sw = Math.max(1, Math.round(w / px)), sh = Math.max(1, Math.round(h / px));
  const small = document.createElement('canvas'); small.width = sw; small.height = sh;
  small.getContext('2d').drawImage(src, 0, 0, sw, sh);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(small, 0, 0, w, h); return c;
}
function canvasEl(parent, c, css = '') { c.style.cssText = css; parent.appendChild(c); return c; }

/* ---------------- carrossel "produtividade pra criadores" ---------------- */
const SLIDES = [
  { cover: true, k: 'PRODUTIVIDADE', t: '7 hábitos pra criar mais em menos tempo', ic: 'spark' },
  { n: '01', t: 'Grave em lote', d: '1 dia de gravação = 1 semana de posts.', ic: 'cam' },
  { n: '02', t: 'Roteiro antes da câmera', d: 'Escreva o gancho primeiro.', ic: 'pen' },
  { n: '03', t: 'Blocos de 90 min', d: 'Foco total. Celular longe.', ic: 'clock' },
  { n: '04', t: 'Templates prontos', d: 'Nunca comece do zero.', ic: 'grid' },
  { n: '05', t: 'Reaproveite tudo', d: '1 vídeo vira 5 posts.', ic: 'repeat' },
  { n: '06', t: 'Métricas 1x por semana', d: 'Decida com dados, não com achismo.', ic: 'chart' },
  { n: '07', t: 'Descanso é estratégia', d: 'Criatividade precisa de pausa.', ic: 'moon' },
  { sum: true, t: 'Resumo', ic: 'list' },
  { cta: true, t: 'Salva pra usar depois', d: 'e manda pra um amigo criador.', ic: 'bookmark' },
];
function slideHTML(i) {
  const s = SLIDES[i];
  let h = `<div class="s-top"><span>@gabriel_km_1</span><span>${i + 1}/10</span></div>`;
  if (s.cover) {
    h += `<div class="s-blob"></div><div class="s-kick">${s.k}</div>
      <div class="s-title" style="top:128px;font-size:54px">${s.t}</div>
      <div class="s-foot">ARRASTA →</div>`;
  } else if (s.sum) {
    h += `<div class="s-title" style="top:64px;font-size:50px">${s.t}</div><div style="position:absolute;left:26px;right:20px;top:140px">` +
      ['Grave em lote', 'Roteiro primeiro', 'Blocos de 90 min', 'Templates', 'Reaproveite', 'Métricas semanais', 'Descanse'].map(x => `<div class="s-li"><i></i>${x}</div>`).join('') + '</div>';
  } else if (s.cta) {
    h += `<div class="s-blob"></div><div class="s-ic sicon" style="left:26px;right:auto;top:70px">${icon(s.ic, 50, 'var(--ink)', 2.4)}</div>
      <div class="s-body" style="top:196px"><div class="s-t2" style="font-size:50px">${s.t}</div><div class="s-d2">${s.d}</div></div>
      <div class="s-foot">SEGUE PRA MAIS</div>`;
  } else {
    h += `<div class="s-num">${s.n}</div><div class="s-ic sicon">${icon(s.ic, 50, 'var(--ink)', 2.4)}</div>
      <div class="s-body" style="top:200px"><div class="s-t2" style="font-size:46px">${s.t}</div><div class="s-d2">${s.d}</div></div>
      <div class="s-foot">${s.n} / 07</div>`;
  }
  return h;
}
/* slide com versão "sem marca" (cinza) e "com a sua marca" por cima, revelada por wipe */
function slideWrap(parent, i, x, y) {
  const w = B(parent, x, y, 400, 500, 'sw');
  const plain = D(w, 'slide plain', slideHTML(i));
  const brand = D(w, 'slide brand', slideHTML(i));
  w._brand = brand; w._plain = plain;
  return w;
}
const reveal = (w, k) => { w._brand.style.clipPath = `inset(0 ${(100 - k * 100).toFixed(2)}% 0 0 round 30px)`; };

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

/* ================================================================
   FUNDO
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
// grão de filme: 4 texturas de ruído
const grainEl = document.getElementById('grain'); const GRAINS = [];
for (let k = 0; k < 4; k++) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); const im = g.createImageData(256, 256); const Rn = rng(100 + k);
  for (let i = 0; i < im.data.length; i += 4) { const v = Rn() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
  g.putImageData(im, 0, 0); GRAINS.push(`url(${c.toDataURL()})`);
}
// mosaico (transição de capítulo)
const mosaicEl = document.getElementById('mosaic'); const MZ = [];
{ const cols = ['#2f7bff', '#2f7bff', '#8a4dff', '#0b0e1c', '#5B9BFF', '#0b0e1c', '#B48CFF']; const Rn = rng(9);
  for (let j = 0; j < 16; j++) for (let i = 0; i < 9; i++) { MZ.push({ el: D(mosaicEl, 'mz', '', `left:${i * 120}px;top:${j * 120}px;background:${cols[Math.floor(Rn() * cols.length)]}`), i, j }); } }
const flashEl = document.getElementById('flash');

/* ================================================================
   TOPO FIXO + CAPÍTULOS
   ================================================================ */
const top = document.getElementById('top');
const CH = [[0, W(69) - .05, 'A NOVIDADE'], [W(69) - .05, W(92) - .1, 'O MAIS INSANO'], [W(92) - .1, W(115) - .05, 'O TESTE'], [W(115) - .05, DUR, 'COMO USAR']];
const topTitle = R(top, 138, 'toptitle', 'Google <span style="opacity:.55">vs</span> Canva <span style="opacity:.55">vs</span> ChatGPT 🤯');
const prog = D(top, 'prog'); const segs = CH.map(() => D(prog, 'seg', '<i></i>').firstChild);
const chapEls = CH.map((c, i) => R(top, 238, 'chap', `<b>0${i + 1}/04</b>${c[2]}`));
const MOSAIC_T = [CH[1][0], CH[2][0], CH[3][0]];
MOSAIC_T.forEach(tc => { sfx(tc - .22, 'whoosh', 1); sfx(tc - .02, 'glitch', .7); });

/* ================================================================
   LEGENDAS (1–3 palavras, palavra-chave em serif itálica)
   ================================================================ */
const DISP = { 21: '3', 55: '10', 102: '11', 122: 'AI', 123: '', 133: '2.5', 134: '', 135: '' };
const KEY = new Set([1, 6, 9, 12, 16, 20, 21, 24, 28, 31, 33, 34, 36, 43, 47, 52, 55, 56, 59, 60, 61, 63, 68, 72, 80, 86, 91, 98, 102, 103, 111, 114, 118, 121, 122, 124, 128, 132, 133, 136, 140, 146, 150, 152, 155, 158]);
const GROUPS = [[0, 1], [2, 4], [5, 6], [7, 9], [10, 12], [13, 14], [15, 16], [17, 18], [19, 21], [22, 24], [25, 26], [27, 28], [29, 31], [32, 34], [35, 36], [37, 38],
  [39, 41], [42, 43], [44, 45], [46, 47], [48, 50], [51, 52], [53, 53], [54, 56], [57, 58], [59, 59], [60, 60], [61, 61], [62, 63], [64, 65], [66, 68],
  [69, 71], [72, 72], [73, 75], [76, 77], [78, 80], [81, 83], [84, 86], [87, 88], [89, 90], [91, 91], [92, 93], [94, 96], [97, 98], [99, 100],
  [101, 103], [104, 106], [107, 108], [109, 111], [112, 114], [115, 116], [117, 118], [119, 121], [122, 124], [125, 127], [128, 128], [129, 131], [132, 136],
  [137, 138], [139, 140], [141, 142], [143, 145], [146, 146], [147, 148], [149, 150], [151, 152], [153, 155], [156, 158], [159, 160], [161, 162]];
const HIDE_CAPS = [[W(69) - .05, W(76) - .02], [W(137) - .05, W(141) - .02], [W(155) - .05, 1e9]];
const capsEl = document.getElementById('caps');
const CAPS = GROUPS.map(([a, b], gi) => {
  const el = D(capsEl, 'cap'); const inner = D(el, 'capin');
  const words = [];
  for (let i = a; i <= b; i++) {
    let txt = (i in DISP) ? DISP[i] : WD[i].w;
    if (txt === '') continue;
    txt = txt.replace(/[.,!?:]+$/, '');
    if (/\?$/.test(WD[i].w)) txt += '?';
    const s = D(inner, 'cw' + (KEY.has(i) ? ' k' : ''), txt);
    // palavra mesclada (AI / 2.5) termina no fim da última parte
    let endIdx = i; while (endIdx + 1 <= b && DISP[endIdx + 1] === '') endIdx++;
    words.push({ el: s, s: W(i), e: WE(endIdx) });
  }
  const t0 = W(a) - 0.06;
  const nextStart = gi + 1 < GROUPS.length ? W(GROUPS[gi + 1][0]) - 0.06 : 1e9;
  const t1 = Math.min(nextStart, WE(b) + 0.5);
  return { el, inner, words, t0, t1, fit: 1 };
});

function updateCaps(t) {
  const hidden = HIDE_CAPS.some(([a, b]) => t >= a && t < b);
  for (const c of CAPS) {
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
   CENAS
   ================================================================ */
const cam = document.getElementById('cam');
const scenes = [];
function scene(o) { o.root = D(cam, 'scene'); o.root.style.display = 'none'; o.build(o.root); scenes.push(o); return o; }
const MOODS = []; // [t, [azul, violeta, vermelho, amarelo, verde]]

/* ---------- 1. A GUERRA ---------- */
scene({
  start: 0, end: W(17), mood: [1, .7, .9, .3, .1],
  build(r) {
    this.rays = B(r, 540, 930, 1500, 1500, 'rays');
    this.h1 = R(r, 336, 'hl-small', 'O Google entrou na');
    const gl = R(r, 414, 'anton', '', 'font-size:300px;');
    gl.innerHTML = `<span class="glitch"><span class="gl" style="color:#00E5FF;mix-blend-mode:screen">GUERRA</span><span class="gl" style="color:#FF2E8A;mix-blend-mode:screen">GUERRA</span><span class="grad-r" style="position:relative">GUERRA</span></span>`;
    this.h2 = gl; this.glC = gl.querySelectorAll('.gl')[0]; this.glM = gl.querySelectorAll('.gl')[1];
    this.cT = B(r, 200, 960, 230, 230, 'tile tile-c', '<div class="cword">Canva</div>');
    this.oT = B(r, 880, 960, 230, 230, 'tile tile-o', `<div style="margin-bottom:12px">${icon('spark', 46, '#fff')}</div><div class="oword">ChatGPT</div>`);
    this.gT = B(r, 540, 930, 320, 320, 'tile tile-g', `<div class="gword">${GWORD}</div><div class="tile-sub">VEO 3 · GEMINI</div>`);
    this.v1 = B(r, 345, 1010, 104, 104, 'vs', 'VS', 'z-index:5');
    this.v2 = B(r, 735, 1010, 104, 104, 'vs', 'VS', 'z-index:5');
    this.pill = B(r, 540, 1225, 700, 100, 'pill-big', `${icon('image', 40, '#7FB0FF')}${icon('video', 40, '#B48CFF')}${icon('type', 40, '#FF7AC2')}<span>CRIAÇÃO DE CONTEÚDO</span>`);
    sfx(0, 'hit', 1); sfx(W(1) - .02, 'boom', 1); shake(W(1), 18); flash(W(1), .35);
    sfx(W(6) - .02, 'stamp', .9); sfx(W(6) - .02, 'glitch', .6); shake(W(6), 12);
    sfx(W(9) - .2, 'whoosh', .8); sfx(W(9) + .12, 'thud', .5);
    sfx(W(12) - .2, 'whoosh', .8); sfx(W(12) + .12, 'thud', .5);
    sfx(W(10) + .05, 'pop', .7); sfx(W(12) + .2, 'pop', .7); sfx(W(14), 'pop', .8);
  },
  update(t) {
    A(this.h1, t, -1, { d: .1 }); tf(this.h1, { s: mix(1.06, 1, E.out(P(t, 0, .5))), y: 0 });
    const punch = t > W(6) ? 1 + .22 * Math.exp(-(t - W(6)) * 9) : 1;
    tf(this.h2, { s: mix(1.08, 1, E.out(P(t, 0, .5))) * punch });
    // glitch nos primeiros quadros e em "guerra"
    const g = Math.max(.45 * Math.exp(-t * 7), t > W(6) - .05 ? Math.exp(-(t - W(6) + .05) * 6) : 0);
    const j = Math.sin(t * 91) * 10 * g;
    this.glC.style.transform = `translate(${(-14 * g + j).toFixed(1)}px,${(3 * g).toFixed(1)}px)`; this.glC.style.opacity = g > .02 ? .9 : 0;
    this.glM.style.transform = `translate(${(14 * g - j).toFixed(1)}px,${(-3 * g).toFixed(1)}px)`; this.glM.style.opacity = g > .02 ? .9 : 0;
    // Google cai do céu e bate em "Google"
    const k = P(t, 0, W(1)), ke = E.in(k);
    const land = t > W(1) ? 1 + .09 * Math.exp(-(t - W(1)) * 10) * Math.sin((t - W(1)) * 34) : 1;
    tf(this.gT, { s: mix(1.22, 1, ke) * land, y: Math.sin(t * 2.2) * 8 });
    tf(this.rays, { r: t * 14, op: clamp(P(t, W(1), .4)) * .95, s: 1 + .03 * Math.sin(t * 3) });
    A(this.cT, t, W(9) - .14, { dx: -460, r0: -40, r: -10, from: .7, y: Math.sin(t * 2 + 1) * 8 });
    A(this.oT, t, W(12) - .14, { dx: 460, r0: 40, r: 10, from: .7, y: Math.sin(t * 2 + 2) * 8 });
    A(this.v1, t, W(10) + .05, { from: 0, d: .4 });
    A(this.v2, t, W(12) + .2, { from: 0, d: .4 });
    A(this.pill, t, W(14), { dy: 40, from: .7 });
  }
});

/* ---------- 2. VEO 3 + GEMINI ---------- */
scene({
  start: W(17), end: W(29), mood: [1, 1, .2, .3, .2],
  build(r) {
    this.lab = R(r, 340, 'kicker', '<span class="live"></span>LANÇAMENTO DO GOOGLE');
    this.cv = B(r, 296, 760, 440, 600, 'card');
    const pv = D(this.cv, 'prev'); this.veoImg = canvasEl(pv, landscape(480, 360, PAL.gold, 3), 'width:480px;height:360px;left:-40px;top:-30px');
    D(pv, 'play', icon('play', 46, '#111')); D(pv, 'bar', '<i></i>'); this.vbar = pv.querySelector('.bar i');
    D(this.cv, 'badge-new', 'NOVO');
    D(this.cv, 'ctitle anton', 'VEO 3'); D(this.cv, 'csub serif', 'vídeo com IA');
    this.cg = B(r, 784, 760, 440, 600, 'card');
    const pg = D(this.cg, 'prev', '', 'background:radial-gradient(circle at 50% 50%,#2a2f6b,#0a0c18 70%)');
    this.orb = B(pg, 200, 150, 250, 250, '', '', 'border-radius:50%;border:3px dashed rgba(180,140,255,.45)');
    this.spk = B(pg, 200, 150, 170, 170, '', `<div style="filter:drop-shadow(0 0 30px rgba(140,120,255,.8))">${SPARK_GRAD(170, 'sg1')}</div>`);
    D(this.cg, 'badge-new', 'NOVO');
    D(this.cg, 'ctitle anton grad', 'GEMINI'); D(this.cg, 'csub serif', 'imagem nativa');
    this.pill = B(r, 540, 1135, 760, 100, 'pill-big', `${SPARK_GRAD(44, 'sg2')}<span>GERAÇÃO VISUAL NATIVA</span>`);
    const pals = [PAL.teal, PAL.night, PAL.sunset, PAL.gold];
    this.th = pals.map((p, i) => { const w = B(r, 216 + i * 216, 1290, 150, 150, 'thumb'); canvasEl(w, landscape(150, 150, p, 20 + i), 'display:block'); return w; });
    sfx(W(20) - .2, 'whoosh', .8); sfx(W(24) - .2, 'whoosh', .8); sfx(W(26), 'shimmer', .7);
    this.th.forEach((_, i) => sfx(W(27) + i * .12, 'pop', .45));
  },
  update(t) {
    A(this.lab, t, this.start, { dy: 20, from: .9 });
    const k1 = A(this.cv, t, W(20) - .12, { dy: 160, from: .75, ry: -8 + Math.sin(t * 1.4) * 3, ry0: 40, rx: 4, ease: E.out, d: .55 });
    const k2 = A(this.cg, t, W(24) - .12, { dy: 160, from: .75, ry: 8 + Math.sin(t * 1.4 + 1) * 3, ry0: -40, rx: 4, ease: E.out, d: .55 });
    tf(this.veoImg, { s: 1 + .12 * P(t, W(20), 4), x: -20 * P(t, W(20), 4) });
    this.vbar.style.width = (100 * P(t, W(20), 3.6)).toFixed(1) + '%';
    tf(this.spk, { r: t * 50, s: 1 + .08 * Math.sin(t * 5) });
    tf(this.orb, { r: -t * 30 });
    A(this.pill, t, W(26), { dy: 30, from: .7 });
    this.th.forEach((e, i) => {
      const t0 = W(27) + i * .12, k = E.back(P(t, t0, .5));
      const sx = 784 - (216 + i * 216), sy = 760 - 1290;
      tf(e, { x: sx * (1 - k), y: sy * (1 - k), s: mix(.2, 1, k), r: (1 - k) * 30, op: clamp(P(t, t0, .12)) });
    });
  }
});

/* ---------- 3. R$ 0 — GRÁTIS ---------- */
scene({
  start: W(29), end: W(32), mood: [.2, .3, .1, .4, 1],
  build(r) {
    this.lab = R(r, 470, 'kicker', 'QUANTO CUSTA PRA USAR?');
    this.pr = R(r, 560, 'price', '<span class="cur">R$</span><span class="num grad-g">0</span><span class="cents">,00</span>');
    this.num = this.pr.querySelector('.num'); this.cents = this.pr.querySelector('.cents');
    this.st = B(r, 540, 1210, 600, 170, 'stamp green', 'GRÁTIS');
    for (let i = 0; i < 9; i++) sfx(W(29) + .02 + i * .052, 'tick', .55);
    sfx(W(31) - .02, 'boom', 1); shake(W(31), 20); flash(W(31), .4);
    sfx(W(31) + .2, 'stamp', .9); shake(W(31) + .22, 10);
  },
  update(t) {
    A(this.lab, t, this.start, { dy: 20, from: .9 });
    const k = P(t, W(29), W(31) - W(29)), fr = Math.floor(t * 30);
    this.num.textContent = k >= 1 ? '0' : String((fr * 7 + 3) % 10);
    this.cents.textContent = k >= 1 ? ',00' : ',' + String((fr * 3 + 1) % 10) + String((fr * 9 + 5) % 10);
    this.num.style.filter = k >= 1 ? '' : 'blur(3px)';
    const punch = t > W(31) ? 1 + .18 * Math.exp(-(t - W(31)) * 10) : 1;
    tf(this.pr, { s: mix(.8, 1, E.out(P(t, this.start, .3))) * punch, op: clamp(P(t, this.start, .12)) });
    stampIn(this.st, t, W(31) + .2, { r: -7 });
  }
});

/* ---------- 4. SEM MARCA D'ÁGUA / SEM LIMITE ---------- */
scene({
  start: W(32), end: W(39), mood: [.8, .5, .2, .2, .8],
  build(r) {
    this.r1 = B(r, 540, 640, 940, 300, 'card rcard');
    const th = D(this.r1, 'rthumb'); canvasEl(th, landscape(220, 220, PAL.teal, 31), 'display:block');
    this.wm = D(th, 'wm', Array(14).fill("MARCA D'ÁGUA").map(x => `<span>${x}</span>`).join(''));
    this.wipe = D(th, 'abs', '', 'left:0;top:0;width:12px;height:100%;background:#5CFFB0;box-shadow:0 0 30px 8px rgba(92,255,176,.7)');
    D(this.r1, 'rtxt', `Sem marca d'água<span class="sm">exporta limpo, direto pro feed</span>`);
    this.c1 = D(this.r1, 'bigchk', icon('check', 60, '#06281b', 3.4));
    this.r2 = B(r, 540, 1000, 940, 300, 'card rcard');
    const ex = D(this.r2, 'rthumb exp'); D(ex, '', icon('download', 64, '#9fc0ff', 2.4)); this.expn = D(ex, 'expn', '1');
    D(this.r2, 'rtxt', `Sem limite de exportação<span class="sm">quantas vezes quiser</span>`);
    this.c2 = D(this.r2, 'bigchk', icon('check', 60, '#06281b', 3.4));
    sfx(W(32) - .18, 'whoosh', .7); sfx(W(33), 'scan', .6); sfx(WE(34), 'click', .9); sfx(WE(34) + .02, 'ding', .5);
    sfx(W(35) - .18, 'whoosh', .7); for (let i = 0; i < 6; i++) sfx(W(36) + i * .09, 'tick', .4); sfx(W(38) + .1, 'click', .9); sfx(W(38) + .12, 'ding', .55);
  },
  update(t) {
    A(this.r1, t, W(32) - .1, { dx: -260, from: .9, ease: E.out, d: .45 });
    const wk = E.io(P(t, W(33), WE(34) - W(33)));
    this.wm.style.clipPath = `inset(0 0 0 ${(wk * 100).toFixed(1)}%)`;
    tf(this.wipe, { x: wk * 210, op: wk > 0 && wk < 1 ? 1 : 0 });
    A(this.c1, t, WE(34), { from: 0, d: .45 });
    A(this.r2, t, W(35) - .1, { dx: 260, from: .9, ease: E.out, d: .45 });
    const n = P(t, W(36), W(38) - W(36));
    const inf = n >= 1; if (this._inf !== inf || !inf) { this._inf = inf; this.expn.innerHTML = inf ? icon('inf', 120, '#fff', 2.4) : String(Math.max(1, Math.round(E.in(n) * 999))); }
    this.expn.style.fontSize = '84px';
    A(this.c2, t, W(38) + .1, { from: 0, d: .45 });
  }
});

/* ---------- 5. QUALIDADE ABSURDA ---------- */
scene({
  start: W(39), end: W(44), mood: [.6, 1, .6, .4, .1],
  build(r) {
    this.fr = B(r, 540, 815, 820, 820, 'imgframe');
    const src = landscape(820, 820, PAL.sunset, 7);
    this.lv = [48, 24, 12, 6, 3].map(px => canvasEl(this.fr, pixelate(src, px)));
    this.lv.push(canvasEl(this.fr, src));
    D(this.fr, 'aitag', 'GERADO POR IA');
    this.abs = D(this.fr, 'absurda serif grad', 'absurda');
    this.fl = D(this.fr, 'abs', '', 'inset:0;background:#fff;opacity:0');
    this.me = B(r, 540, 1300, 820, 60, 'meter', `<span>QUALIDADE</span><div class="mtrack"><i></i></div><span class="mval">0%</span>`);
    this.mf = this.me.querySelector('i'); this.mv = this.me.querySelector('.mval');
    this.steps = [W(41), W(41) + .18, W(41) + .36, W(41) + .54, W(42) + .02, W(43)];
    this.steps.slice(0, 5).forEach((s, i) => sfx(s, 'click', .5 + i * .08));
    sfx(W(43) - .02, 'boom', 1); shake(W(43), 16); flash(W(43), .45);
  },
  update(t) {
    A(this.fr, t, this.start, { from: .85, dy: 60, ease: E.out });
    let li = 0; this.steps.forEach((s, i) => { if (t >= s) li = i; });
    this.lv.forEach((c, i) => { c.style.opacity = i === li ? 1 : 0; tf(c, { s: 1 + .08 * P(t, this.start, 2.4), op: i === li ? 1 : 0 }); });
    this.fl.style.opacity = (t > W(43) ? .7 * Math.exp(-(t - W(43)) * 6) : 0).toFixed(3);
    A(this.abs, t, W(43), { from: 1.6, d: .35, ease: E.out, dy: 20 });
    const m = t >= W(43) ? 1 : .86 * E.out(P(t, W(41), W(43) - W(41)));
    this.mf.style.width = (m * 100).toFixed(1) + '%'; this.mv.textContent = m >= 1 ? 'MÁX' : Math.round(m * 100) + '%';
    A(this.me, t, this.start + .15, { dy: 30, from: .9 });
  }
});

/* ---------- 6. UMA FRASE → CARROSSEL DE 10 SLIDES ---------- */
const PROMPT1 = 'um carrossel sobre o meu nicho';
scene({
  start: W(44), end: W(69) - .05, mood: [1, .8, .3, .5, .2],
  build(r) {
    this.pr = B(r, 540, 580, 940, 140, 'prompt', `${SPARK_GRAD(56, 'sg3')}<div class="ptxt"><span class="tx"></span><span class="caret"></span></div><div class="psend">${icon('send', 42, '#fff', 2.4)}</div>`);
    this.tx = this.pr.querySelector('.tx'); this.caret = this.pr.querySelector('.caret'); this.send = this.pr.querySelector('.psend');
    this.fanBox = D(r, 'abs', '', 'left:0;top:0;width:1080px;height:1920px;perspective:1600px');
    this.sl = SLIDES.map((_, i) => slideWrap(this.fanBox, i, 540, 870));
    this.badge = B(r, 540, 1140, 330, 96, 'badge', '01/10');
    const CH6 = [['Design profissional', 'grid'], ['Textos', 'type'], ['Ícones', 'spark'], ['Paleta da sua marca', 'drop']];
    const pos = [[300, 1150], [780, 1150], [300, 1255], [780, 1255]];
    this.ch = CH6.map(([l, ic], i) => B(r, pos[i][0], pos[i][1], 450, 88, 'chip', `<span class="chk">${icon('check', 30, '#06281b', 3.4)}</span><span>${l}</span>`, 'justify-content:center'));
    const sw = D(this.ch[3], '', '', 'display:flex;gap:6px;margin-left:4px');
    this.sws = ['#FF5A36', '#FFC93C', '#17153B', '#F6F1E7'].map(c => D(sw, '', '', `width:26px;height:26px;border-radius:50%;background:${c};border:2px solid rgba(255,255,255,.5)`));
    // tempos
    this.tType0 = W(45); this.tType1 = WE(47) + .05; this.tSend = W(48) + .05;
    for (let i = 0; i < PROMPT1.length; i += 2) sfx(mix(this.tType0, this.tType1, i / PROMPT1.length), 'key', .35);
    sfx(this.tSend, 'click', .8); sfx(this.tSend + .05, 'whoosh', .6);
    this.tSpawn = W(52) - .1;
    for (let i = 0; i < 10; i++) sfx(this.tSpawn + i * .1, 'pop', .32 + i * .02);
    sfx(W(55) - .02, 'boom', .75); shake(W(55), 10);
    sfx(W(58) - .15, 'whoosh', .6);
    this.tCh = [W(58), W(60), W(61), W(63)];
    this.tCh.forEach(x => sfx(x, 'click', .8));
    sfx(W(63) + .1, 'shimmer', .6); sfx(W(68) - .1, 'ding', .5);
  },
  update(t) {
    // prompt
    const up = E.io(P(t, this.tSend + .1, .45));
    A(this.pr, t, this.start, { from: .85, dy: 50, ease: E.out, y: -200 * up, s: mix(1, .88, up) });
    const n = Math.floor(PROMPT1.length * P(t, this.tType0, this.tType1 - this.tType0));
    this.tx.innerHTML = n > 0 ? PROMPT1.slice(0, n) : '<span class="ph">Descreva o que você quer criar…</span>';
    this.caret.style.opacity = (t > this.tSend || Math.floor(t * 3) % 2 === 0) ? 1 : 0;
    const press = t > this.tSend - .06 && t < this.tSend + .1 ? .85 : 1;
    this.send.style.transform = `scale(${press})`;
    // slides: leque → coverflow
    const toFlow = E.io(P(t, W(57) - .1, .6));
    const c = 1.4 + Math.max(0, t - W(58)) * .52;
    const spawnCount = Math.min(10, Math.max(0, Math.floor((t - this.tSpawn) / .1) + 1));
    this.sl.forEach((w, i) => {
      const t0 = this.tSpawn + i * .1, k = E.back(P(t, t0, .5)), kk = P(t, t0, .12);
      const a = (i - 4.5) * 8.5, fx = (i - 4.5) * 64, fy = Math.pow(Math.abs(i - 4.5), 2) * 5.5;
      const o = i - c, ao = Math.abs(o);
      const cx = Math.sign(o) * (ao < 1 ? ao * 230 : 230 + (ao - 1) * 120), cz = -Math.min(ao, 4) * 150, cry = clamp(-o * 40, -58, 58);
      const x = mix(fx, cx, toFlow), y = mix(fy, -40, toFlow), rot = mix(a, 0, toFlow);
      const sc = mix(.62, mix(.84, .7, clamp(ao / 3)), toFlow);
      const fade = toFlow > 0 ? mix(1, clamp(1.3 - (ao - 2.2) * .7), toFlow) : 1;
      w.style.zIndex = String(toFlow > .5 ? 100 - Math.round(ao * 10) : i);
      tf(w, { x: x * k + 0, y: mix(-300, y, k), z: cz * toFlow, r: rot * k, ry: cry * toFlow, s: sc * mix(.3, 1, k), op: kk * fade });
      reveal(w, E.io(P(t, W(63) + i * .07, .45)));
    });
    // ícones "pulam" em "ícones"
    const ib = t > W(61) ? 1 + .35 * Math.exp(-(t - W(61)) * 6) * Math.abs(Math.sin((t - W(61)) * 14)) : 1;
    if (this._ib !== ib) { this._ib = ib; this.fanBox.querySelectorAll('.sicon').forEach(e => e.style.transform = `scale(${ib.toFixed(3)})`); }
    // contador
    const bk = A(this.badge, t, this.tSpawn, { from: .5, dy: 20, out: W(57) - .1, oy: 40, os: .8 });
    const cnt = spawnCount;
    this.badge.textContent = t >= W(55) ? '10 SLIDES' : (String(Math.max(1, cnt)).padStart(2, '0') + '/10');
    if (t >= W(55)) { const pk = 1 + .25 * Math.exp(-(t - W(55)) * 9); this.badge.style.transform += ` scale(${pk.toFixed(3)})`; }
    this.ch.forEach((e, i) => A(e, t, this.tCh[i], { from: .6, dy: 30 }));
    this.sws.forEach((e, i) => { const k = E.back(P(t, W(63) + .1 + i * .08, .35)); e.style.transform = `scale(${k.toFixed(3)})`; });
  }
});

/* ---------- 7. O MAIS INSANO (capítulo 2) ---------- */
scene({
  start: W(69) - .05, end: W(76) - .02, cut: true, mood: [.3, .6, 1, .7, .1],
  build(r) {
    this.a = R(r, 520, 'hl-small', 'O mais', 'font-size:130px;letter-spacing:-2px;text-transform:none');
    const gl = R(r, 668, 'anton', '', 'font-size:310px;');
    gl.innerHTML = `<span class="glitch"><span class="gl" style="color:#00E5FF;mix-blend-mode:screen">INSANO</span><span class="gl" style="color:#FF2E8A;mix-blend-mode:screen">INSANO</span><span class="grad-r" style="position:relative">INSANO</span></span>`;
    this.b = gl; this.glC = gl.querySelectorAll('.gl')[0]; this.glM = gl.querySelectorAll('.gl')[1];
    this.c = R(r, 1000, 'serif', 'é o seguinte', 'font-size:120px;color:#fff');
    this.ar = B(r, 540, 1245, 120, 120, '', icon('chev', 120, '#FFC83D', 2.6));
    sfx(this.start + .02, 'riser', .8);
    sfx(W(72) - .02, 'boom', .9); sfx(W(72), 'glitch', .8); shake(W(72), 18); flash(W(72), .3);
    sfx(W(73), 'whoosh', .5);
  },
  update(t) {
    A(this.a, t, W(70), { dy: 50, from: .8, ease: E.out });
    stampIn(this.b, t, W(72) - .08, { r: 0, from: 1.9, d: .2 });
    const g = t > W(72) - .1 ? Math.exp(-(t - W(72) + .1) * 5) + .15 * (Math.sin(t * 37) > .92 ? 1 : 0) : 0;
    const j = Math.sin(t * 97) * 12 * g;
    this.glC.style.transform = `translate(${(-16 * g + j).toFixed(1)}px,0)`; this.glC.style.opacity = g > .02 ? .9 : 0;
    this.glM.style.transform = `translate(${(16 * g - j).toFixed(1)}px,0)`; this.glM.style.opacity = g > .02 ? .9 : 0;
    A(this.c, t, W(73), { dy: 40, from: .85, ease: E.out });
    A(this.ar, t, W(75), { dy: -30, from: .5, y: Math.abs(Math.sin((t - W(75)) * 7)) * 22 });
  }
});

/* ---------- 8. ANALISA O PERFIL → ADAPTA ---------- */
scene({
  start: W(76) - .02, end: W(92) - .1, mood: [.9, .7, .2, .2, .7],
  build(r) {
    const pc = this.pc = B(r, 540, 615, 900, 520, 'card');
    D(pc, 'abs avatar', 'VC', 'left:44px;top:44px;width:150px;height:150px;font-size:56px');
    D(pc, 'abs', '@seu.perfil', 'left:224px;top:56px;font-weight:800;font-size:50px');
    D(pc, 'abs', 'Criador de conteúdo', 'left:226px;top:122px;font-size:30px;color:#9AA6D6;font-weight:600');
    D(pc, 'abs', '<b style="font-size:38px">248</b><br>posts', 'left:44px;top:224px;font-size:24px;color:#9AA6D6;line-height:1.15');
    D(pc, 'abs', '<b style="font-size:38px">12,4 mil</b><br>seguidores', 'left:224px;top:224px;font-size:24px;color:#9AA6D6;line-height:1.15');
    D(pc, 'abs', '<b style="font-size:38px">380</b><br>seguindo', 'left:470px;top:224px;font-size:24px;color:#9AA6D6;line-height:1.15');
    [PAL.night, PAL.teal, PAL.gold].forEach((p, i) => { const w = D(pc, 'abs thumb', '', `left:${44 + i * 278}px;top:332px;width:258px;height:150px;border-width:2px`); canvasEl(w, landscape(258, 150, p, 50 + i), 'display:block'); });
    this.scan = D(pc, 'scan');
    this.brk = [[0, 0, 'top:-26px;left:-26px;border-top-width:8px;border-left-width:8px;border-top-left-radius:22px'], [0, 1, 'top:-26px;right:-26px;border-top-width:8px;border-right-width:8px;border-top-right-radius:22px'],
      [1, 0, 'bottom:-26px;left:-26px;border-bottom-width:8px;border-left-width:8px;border-bottom-left-radius:22px'], [1, 1, 'bottom:-26px;right:-26px;border-bottom-width:8px;border-right-width:8px;border-bottom-right-radius:22px']]
      .map(b => D(pc, 'brk', '', b[2]));
    this.sl = R(r, 905, 'kicker', 'ANALISANDO PERFIL… 0%', 'color:#5CFFB0');
    const tp = this.tp = B(r, 540, 1135, 900, 280, 'card');
    D(tp, 'abs kicker', 'TOM DA AUDIÊNCIA', 'left:44px;top:34px;font-size:22px');
    const eq = D(tp, 'abs eq', '', 'left:44px;top:100px'); this.eq = Array.from({ length: 11 }, () => D(eq, '', '<i></i>').firstChild);
    eq.querySelectorAll('div').forEach(d => { d.style.display = 'flex'; d.style.alignItems = 'flex-end'; d.style.height = '140px'; });
    const chips = [['Tom: direto e leve', '#B48CFF'], ['Público: criadores', '#5B9BFF'], ['Formato: carrossel', '#2BD99F']];
    this.tc = chips.map(([l, c], i) => B(tp, 640, 66 + i * 76, 470, 64, 'chip', `<span style="width:16px;height:16px;border-radius:50%;background:${c};flex:none"></span>${l}`, 'font-size:28px;padding:0 22px'));
    // fase "adapta"
    this.mini = B(r, 540, 360, 560, 84, 'chip', `<span class="avatar" style="width:52px;height:52px;font-size:20px">VC</span>@seu.perfil<span class="chk" style="width:40px;height:40px">${icon('check', 26, '#06281b', 3.4)}</span>`, 'justify-content:center;font-size:32px');
    this.bef = slideWrap(r, 2, 290, 790); this.aft = slideWrap(r, 2, 790, 790);
    reveal(this.bef, 0);
    this.lb1 = B(r, 290, 1078, 300, 50, 'kicker', 'ANTES', 'text-align:center'); this.lb2 = B(r, 790, 1078, 400, 50, 'kicker', 'ADAPTADO', 'text-align:center;color:#5CFFB0');
    this.arr = B(r, 540, 790, 110, 110, '', icon('arrowR', 110, '#fff', 2.6));
    this.tg = B(r, 540, 1210, 760, 120, 'card', '', 'border-radius:999px;display:flex;align-items:center;gap:28px;padding:0 24px 0 44px');
    this.tg.innerHTML = `<span style="font-weight:800;font-size:38px;flex:1">Adaptação automática</span><div class="sw-track"><div class="sw-knob"></div></div>`;
    this.trk = this.tg.querySelector('.sw-track'); this.knob = this.tg.querySelector('.sw-knob');
    this.tScan = W(77);
    sfx(this.tScan, 'scan', .8); sfx(this.tScan + .65, 'scan', .6);
    for (let i = 0; i < 8; i++) sfx(this.tScan + i * .16, 'tick', .3);
    sfx(W(81) - .1, 'ding', .55);
    sfx(W(81) - .15, 'whoosh', .5);
    [W(83), W(86), W(86) + .42].forEach(x => sfx(x, 'pop', .6));
    sfx(W(88) - .15, 'whoosh', .8); sfx(W(90), 'whoosh', .5); sfx(W(91), 'click', 1); sfx(W(91) + .05, 'ding', .6);
  },
  update(t) {
    const out1 = W(88) - .12;
    A(this.pc, t, this.start, { from: .9, dy: 60, ease: E.out, out: out1, oy: -260, os: .6 });
    const sp = P(t, this.tScan, 1.3);
    this.scan.style.top = (Math.abs(Math.sin(sp * Math.PI * 1.5)) * 500).toFixed(1) + 'px';
    this.scan.style.opacity = sp > 0 && sp < 1 ? 1 : 0;
    this.brk.forEach((b, i) => { const k = E.back(P(t, this.tScan - .1, .4)); b.style.opacity = sp < 1 ? k : clamp(1 - P(t, this.tScan + 1.3, .3)); b.style.transform = `scale(${mix(1.4, 1, k)})`; });
    A(this.sl, t, this.tScan, { dy: 20, from: .9, out: out1, oy: -100 });
    const pct = Math.round(100 * E.io(sp));
    this.sl.textContent = pct >= 100 ? 'PERFIL ANALISADO ✓' : `ANALISANDO PERFIL… ${pct}%`;
    A(this.tp, t, W(81) - .1, { dy: 80, from: .9, ease: E.out, out: out1, oy: 300 });
    this.eq.forEach((e, i) => { e.style.height = (24 + 110 * Math.abs(Math.sin(t * (4 + i * .37) + i * 1.3)) * clamp(P(t, W(81), .4))).toFixed(0) + 'px'; });
    [W(83), W(86), W(86) + .42].forEach((x, i) => A(this.tc[i], t, x, { dx: 60, from: .7 }));
    A(this.mini, t, W(88), { dy: -40, from: .8 });
    A(this.bef, t, W(88) + .05, { dx: -160, s: .86, from: .7, ry: 10, ease: E.out });
    A(this.arr, t, W(89), { dx: -40, from: .5, x: Math.sin(t * 6) * 8 });
    A(this.aft, t, W(90) - .05, { dx: 160, s: .86, from: .7, ry: -10, ease: E.out });
    reveal(this.aft, E.io(P(t, W(91), .45)));
    A(this.lb1, t, W(88) + .2, { dy: 20 }); A(this.lb2, t, W(91) + .2, { dy: 20 });
    A(this.tg, t, W(90) + .1, { dy: 60, from: .9 });
    const on = E.back(P(t, W(91), .3));
    this.knob.style.transform = `translateX(${(on * 66).toFixed(1)}px)`;
    this.trk.style.background = on > .5 ? '#2BD99F' : 'rgba(255,255,255,.18)';
  }
});

/* ---------- 9 + 10. EU DIGITEI → 11 SEGUNDOS → RESULTADO (capítulo 3) ---------- */
const PROMPT2 = ['cria', 'um', 'carrossel', 'sobre', 'produtividade', 'pra', 'criadores'];
scene({
  start: W(92) - .1, end: W(109) - .05, cut: true, mood: [1, .9, .2, .3, .3],
  build(r) {
    const ch = this.ch = B(r, 540, 850, 940, 980, 'card chat');
    D(ch, 'chat-h', `${SPARK_GRAD(52, 'sg4')}<span class="nm">Gemini</span><span class="mchip">2.5 Pro</span><span style="flex:1"></span>${icon('dots', 44, '#9AA6D6')}`);
    this.greet = D(ch, 'abs', '<div class="grad" style="font-weight:800;font-size:76px;letter-spacing:-2px">Olá, criador</div><div style="font-size:36px;color:#8E98C2;margin-top:10px;font-weight:600">O que vamos criar hoje?</div>', 'left:60px;top:300px;width:820px');
    this.sug = D(ch, 'abs', [['image', 'Criar imagem', '#7FB0FF'], ['video', 'Gerar vídeo', '#B48CFF'], ['grid', 'Carrossel', '#FF7AC2']]
      .map(([ic, l, c]) => `<div class="chip" style="height:84px;font-size:32px">${icon(ic, 36, c, 2.4)}${l}</div>`).join(''), 'left:60px;top:560px;width:820px;display:flex;flex-wrap:wrap;gap:18px');
    this.ub = D(ch, 'ubub', PROMPT2.join(' '), 'top:160px');
    this.think = D(ch, 'abs', `<span style="display:inline-block;vertical-align:middle;margin-right:16px">${SPARK_GRAD(46, 'sg5')}</span><span class="grad" style="font-weight:700;font-size:36px;vertical-align:middle">Criando seu carrossel…</span>`, 'left:44px;top:380px');
    this.thinkSpk = this.think.querySelector('span');
    // resultado
    this.res = D(ch, 'abs', '', 'left:0;top:0;width:940px;height:980px');
    this.cover = slideWrap(this.res, 0, 300, 600); reveal(this.cover, 1);
    this.strip = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((i, k) => { const w = slideWrap(this.res, i, 600 + (k % 3) * 110, 440 + Math.floor(k / 3) * 138); reveal(w, 1); return w; });
    this.done = D(this.res, 'abs chip', `<span class="chk" style="width:40px;height:40px">${icon('check', 26, '#06281b', 3.4)}</span>10 slides prontos`, 'left:520px;top:840px;height:72px;font-size:30px;padding:0 24px');
    // caixa de digitação
    this.inp = D(ch, 'abs prompt', `<div class="ptxt" style="font-size:36px"><span class="pin" style="display:inline-block"><span class="tx"></span><span class="caret" style="height:42px"></span></span></div><div class="psend" style="width:80px;height:80px">${icon('send', 36, '#fff', 2.4)}</div>`, 'left:30px;top:850px;width:880px;height:106px;border-radius:60px');
    this.tx = this.inp.querySelector('.tx'); this.caret = this.inp.querySelector('.caret'); this.sendB = this.inp.querySelector('.psend');
    this.pin = this.inp.querySelector('.pin'); this.pbox = this.inp.querySelector('.ptxt');
    // cronômetro
    this.wt = B(r, 540, 820, 520, 520, 'watch', `<svg class="abs" style="left:0;top:0" width="520" height="520" viewBox="0 0 520 520"><circle cx="260" cy="260" r="228" fill="none" stroke="rgba(255,255,255,.1)" stroke-width="22"/><circle class="arc" cx="260" cy="260" r="228" fill="none" stroke="url(#wg)" stroke-width="22" stroke-linecap="round" transform="rotate(-90 260 260)" stroke-dasharray="1432.6" stroke-dashoffset="1432.6"/><defs><linearGradient id="wg"><stop offset="0" stop-color="#5B9BFF"/><stop offset="1" stop-color="#FF7AC2"/></linearGradient></defs></svg><div class="wdig">00,0s</div><div class="wlab">GERANDO</div>`);
    this.arc = this.wt.querySelector('.arc'); this.wdig = this.wt.querySelector('.wdig'); this.wlab = this.wt.querySelector('.wlab');
    this.wbadge = B(r, 860, 410, 200, 70, 'chip', `${icon('clock', 34, '#FFC83D', 2.6)}11s`, 'justify-content:center;font-size:34px;font-family:JetBrains Mono');
    // tempos
    // a última palavra ("criadores.") arrasta o ponto final: termina de digitar antes, para enviar antes do cronômetro
    this.te = i => i === 100 ? Math.min(WE(i), W(i) + .45) : WE(i);
    this.tSend = this.te(100) + .09;
    PROMPT2.forEach((w, j) => { const i = 94 + j; for (let c = 0; c < w.length; c += 2) sfx(mix(W(i), this.te(i), c / w.length), 'key', .3); });
    sfx(this.tSend, 'click', .9); sfx(this.tSend + .04, 'whoosh', .5);
    this.tW0 = W(101) - .05; this.tW1 = WE(103) - .05;
    sfx(this.tW0 - .12, 'whoosh', .7);
    for (let x = this.tW0 + .05; x < this.tW1; x += .075) sfx(x, 'tick', .4);
    sfx(this.tW1, 'ding', .85);
    this.tRes = W(107) - .02;
    sfx(this.tRes - .03, 'boom', .9); shake(this.tRes, 14); flash(this.tRes, .35);
    this.strip.forEach((_, k) => sfx(this.tRes + .1 + k * .045, 'pop', .25));
  },
  update(t) {
    A(this.ch, t, this.start, { from: .9, dy: 80, ease: E.out });
    // digitação sincronizada com a fala
    let txt = '';
    PROMPT2.forEach((w, j) => { const i = 94 + j; const k = P(t, W(i), Math.max(.05, this.te(i) - W(i))); const n = Math.round(w.length * k); if (n > 0) txt += (txt ? ' ' : '') + w.slice(0, n); });
    const sent = t >= this.tSend;
    this.tx.innerHTML = sent ? '<span class="ph">Pergunte qualquer coisa</span>' : (txt || '<span class="ph">Pergunte qualquer coisa</span>');
    this.caret.style.opacity = (!sent && Math.floor(t * 3) % 2 === 0) || (txt && !sent) ? 1 : 0;
    this.sendB.style.transform = `scale(${t > this.tSend - .06 && t < this.tSend + .1 ? .84 : 1})`;
    // texto maior que a caixa: rola para mostrar o fim, como num app de verdade
    const over = this.pin.offsetWidth - this.pbox.clientWidth;
    this.pin.style.transform = over > 0 ? `translateX(${-over}px)` : '';
    A(this.greet, t, this.start + .1, { dy: 20, from: .95, out: this.tSend, oy: -60 });
    A(this.sug, t, this.start + .3, { dy: 30, from: .95, out: this.tSend, oy: 60 });
    A(this.ub, t, this.tSend, { dy: 600, from: .7, ease: E.out, d: .45 });
    const thinking = t >= this.tSend + .2 && t < this.tRes;
    A(this.think, t, this.tSend + .25, { dy: 20, from: .9, out: this.tRes - .1, oy: -20 });
    tf(this.thinkSpk, { r: t * 200, s: 1 + .1 * Math.sin(t * 9) });
    // cronômetro
    const wk = P(t, this.tW0, this.tW1 - this.tW0), sec = 11 * E.io(wk);
    A(this.wt, t, this.tW0 - .1, { from: .5, d: .4, out: W(104) + .25, od: .35, os: .3, ox: 320, oy: -410 });
    this.arc.setAttribute('stroke-dashoffset', (1432.6 * (1 - E.io(wk))).toFixed(1));
    this.wdig.textContent = sec.toFixed(1).padStart(4, '0').replace('.', ',') + 's';
    this.wlab.textContent = wk >= 1 ? 'PRONTO' : 'GERANDO';
    if (wk >= 1) this.wt.style.transform += ` scale(${(1 + .12 * Math.exp(-(t - this.tW1) * 9)).toFixed(3)})`;
    A(this.wbadge, t, W(104) + .5, { from: .5 });
    // resultado
    this.res.style.opacity = t >= this.tRes ? 1 : 0;
    this.inp.style.opacity = (1 - P(t, this.tRes - .1, .25)).toFixed(3);
    A(this.cover, t, this.tRes, { from: .3, s: .88, d: .5, r0: -10 });
    this.strip.forEach((w, k) => A(w, t, this.tRes + .1 + k * .045, { from: .2, s: .25, d: .4 }));
    A(this.done, t, this.tRes + .5, { dy: 20, from: .8 });
  }
});

/* ---------- 11. PRONTO PRA POSTAR ---------- */
scene({
  start: W(109) - .05, end: W(115) - .05, mood: [.7, .6, .2, .3, 1],
  build(r) {
    const ph = this.ph = B(r, 540, 870, 532, 1010, 'phone');
    const sc = D(ph, 'screen'); D(ph, 'notch');
    D(sc, 'post-h', `<span class="ring" style="display:inline-block"><span class="avatar" style="width:60px;height:60px;font-size:26px;border:3px solid #000">G</span></span><span style="flex:1">gabriel_km_1</span>${icon('dots', 36, '#fff')}`);
    const md = D(sc, 'media'); this.track = D(md, 'abs', '', 'left:0;top:0;width:4000px;height:620px');
    this.ps = [0, 1, 2, 3, 4].map(i => { const w = slideWrap(this.track, i, 248 + i * 496, 310); reveal(w, 1); w.style.transform = 'scale(1.24)'; w.querySelectorAll('.slide').forEach(s => { s.style.borderRadius = '0'; s.style.boxShadow = 'none'; }); return w; });
    D(sc, 'acts', `${icon('heart', 48, '#fff', 2)}${icon('comment', 48, '#fff', 2)}${icon('send', 46, '#fff', 2)}<span style="flex:1"></span>${icon('bookmark', 46, '#fff', 2)}`);
    this.dots = D(sc, 'pdots', Array(10).fill('<i></i>').join('')).querySelectorAll('i');
    D(sc, 'pcap', '<b>gabriel_km_1</b> 7 hábitos de produtividade pra criadores ✨ Salva esse e manda pro seu amigo criador.');
    this.st = B(r, 540, 700, 780, 180, 'stamp green', 'PRONTO PRA POSTAR', 'font-size:84px');
    this.bd = B(r, 540, 1265, 600, 100, 'pill-big', `<span class="chk">${icon('check', 30, '#06281b', 3.4)}</span><span>SEM EDITAR NADA</span>`, 'background:#121a33');
    this.swipes = [W(109) + .35, W(111) - .05, W(112), W(113) + .1];
    this.swipes.forEach(x => sfx(x, 'swipe', .5));
    sfx(W(111) + .02, 'stamp', 1); shake(W(111) + .05, 14);
    sfx(W(114), 'pop', .8); sfx(W(114) + .02, 'ding', .6);
  },
  update(t) {
    A(this.ph, t, this.start, { from: .8, dy: 260, rx0: 30, ease: E.out, d: .6, ry: Math.sin(t * 1.3) * 5, y: Math.sin(t * 1.8) * 8 });
    let pos = 0; this.swipes.forEach(x => { pos += E.io(P(t, x, .32)); });
    this.track.style.transform = `translateX(${(-pos * 496).toFixed(1)}px)`;
    const cur = Math.round(pos); this.dots.forEach((d, i) => d.style.background = i === cur ? '#4C8DFF' : '#555');
    stampIn(this.st, t, W(111) - .05, { r: -6 });
    A(this.bd, t, W(114) - .05, { from: .5, dy: 30 });
  }
});

/* ---------- 12. 3 PASSOS (capítulo 4) ---------- */
scene({
  start: W(115) - .05, end: W(137) - .05, cut: true, mood: [1, .6, .4, .6, .5],
  build(r) {
    this.ti = R(r, 330, 'title3', '<span class="anton" style="font-size:160px">3 PASSOS</span><span class="serif grad" style="font-size:120px">simples</span>');
    this.simp = this.ti.querySelector('.serif');
    const X = [240, 540, 840], L = ['ENTRAR', 'CONECTAR', 'ESCOLHER'];
    this.ln = [B(r, 390, 575, 190, 8, 'line', '<i></i>').firstChild, B(r, 690, 575, 190, 8, 'line', '<i></i>').firstChild];
    this.nd = X.map((x, i) => B(r, x, 575, 100, 100, 'node', `<span>0${i + 1}</span>`));
    this.nl = X.map((x, i) => B(r, x, 655, 260, 40, 'nlab', L[i]));
    this.pn = [];
    // passo 1: navegador
    const p1 = B(r, 540, 980, 940, 560, 'card'); this.pn.push(p1);
    D(p1, 'win-h', `<span class="d" style="background:#FF5F57"></span><span class="d" style="background:#FEBC2E"></span><span class="d" style="background:#28C840"></span><div class="url">${icon('lock', 28, '#8fe3b0', 2.4)}<span class="u"></span></div>`);
    this.url = p1.querySelector('.u');
    D(p1, 'abs', `<div style="display:flex;align-items:center;gap:22px;justify-content:center">${SPARK_GRAD(84, 'sg6')}<span style="font-weight:800;font-size:72px;letter-spacing:-2px">Google AI Studio</span></div><div style="text-align:center;font-size:34px;color:#9AA6D6;margin-top:16px;font-weight:600">Crie com os modelos Gemini</div>`, 'left:0;top:170px;width:940px');
    this.b1 = D(p1, 'abs btn', 'Começar a criar', 'left:270px;top:400px;width:400px;height:96px;background:linear-gradient(90deg,#4C8DFF,#9B7BFF)');
    this.cur1 = cursor(p1);
    // passo 2: conta
    const p2 = B(r, 540, 980, 940, 560, 'card'); this.pn.push(p2);
    D(p2, 'abs', '<div style="font-weight:800;font-size:56px;letter-spacing:-1px">Conectar conta</div><div style="font-size:30px;color:#9AA6D6;margin-top:8px;font-weight:600">Use a sua conta Google</div>', 'left:56px;top:56px');
    const acc = D(p2, 'abs', '', 'left:56px;top:240px;width:828px;height:150px;border-radius:32px;background:rgba(0,0,0,.3);border:2px solid rgba(255,255,255,.12);display:flex;align-items:center;gap:26px;padding:0 30px');
    acc.innerHTML = `<span class="avatar" style="width:92px;height:92px;font-size:40px">G</span><span style="flex:1"><div style="font-weight:800;font-size:38px">Sua conta</div><div style="font-size:28px;color:#9AA6D6;font-family:JetBrains Mono">voce@gmail.com</div></span><div class="sw-track"><div class="sw-knob"></div></div>`;
    this.trk2 = acc.querySelector('.sw-track'); this.knob2 = acc.querySelector('.sw-knob');
    this.free = D(p2, 'abs', 'GRATUITA', 'left:56px;top:430px;padding:12px 26px;border-radius:14px;background:#18B26B;font:800 30px JetBrains Mono;letter-spacing:3px');
    // passo 3: modelo
    const p3 = B(r, 540, 980, 940, 560, 'card'); this.pn.push(p3);
    D(p3, 'abs kicker', 'MODELO', 'left:56px;top:50px');
    this.sel = D(p3, 'abs sel', `<span class="sv">Gemini 2.5 Flash</span>${icon('chev', 44, '#fff', 2.6)}`, 'left:56px;top:104px;width:828px;height:110px');
    this.sv = this.sel.querySelector('.sv');
    this.dd = D(p3, 'abs', '', 'left:56px;top:236px;width:828px;height:270px;border-radius:26px;background:#0d1124;border:2px solid rgba(255,255,255,.14);padding:18px;box-shadow:0 30px 60px rgba(0,0,0,.5)');
    this.o1 = D(this.dd, 'opt', '<span>Gemini 2.5 Flash</span><span style="font-size:26px;color:#9AA6D6;font-family:JetBrains Mono">rápido</span>', 'height:110px');
    this.o2 = D(this.dd, 'opt', `<span>Gemini 2.5 Pro</span><span class="pk" style="display:flex;align-items:center;gap:10px"><span style="font:800 24px JetBrains Mono;padding:6px 12px;border-radius:10px;background:#2f7bff">PRO</span></span>`, 'height:110px;margin-top:12px');
    this.cur3 = cursor(p3);
    // tempos
    this.s1 = W(119) - .1; this.s2 = W(125) - .1; this.s3 = W(129) - .1; this.s4 = W(136) + .15;
    sfx(this.start + .15, 'whoosh', .6); sfx(W(118), 'pop', .6);
    [this.s1, this.s2, this.s3].forEach(x => sfx(x - .12, 'whoosh', .7));
    for (let i = 0; i < 18; i += 2) sfx(this.s1 + .1 + i * .035, 'key', .3);
    sfx(W(124) + .1, 'click', .9);
    sfx(W(128), 'click', .9); sfx(W(128) + .04, 'ding', .45);
    sfx(W(131), 'click', .7); sfx(W(136) - .05, 'click', .9); sfx(this.s4, 'ding', .8);
  },
  update(t) {
    A(this.ti, t, this.start + .05, { from: .7, dy: 40, ease: E.back });
    A(this.simp, t, W(118) - .05, { from: .4, d: .4 });
    const st = [this.s1, this.s2, this.s3, this.s4];
    this.nd.forEach((n, i) => {
      const active = t >= st[i] && t < st[i + 1], done = t >= st[i + 1];
      A(n, t, this.start + .3 + i * .1, { from: 0, d: .4, s: active ? 1 + .06 * Math.sin(t * 8) : 1 });
      n.style.background = done ? '#2BD99F' : active ? '#2f7bff' : 'rgba(255,255,255,.1)';
      n.style.boxShadow = active ? '0 0 0 10px rgba(47,123,255,.25),0 0 40px rgba(47,123,255,.6)' : 'none';
      n.innerHTML = done ? icon('check', 50, '#06281b', 3.4) : `<span>0${i + 1}</span>`;
      A(this.nl[i], t, this.start + .4 + i * .1, { dy: 20 });
      this.nl[i].style.color = active ? '#fff' : done ? '#2BD99F' : '#9AA6D6';
    });
    this.ln[0].style.width = (100 * E.io(P(t, st[1] - .2, .3))) + '%';
    this.ln[1].style.width = (100 * E.io(P(t, st[2] - .2, .3))) + '%';
    // painéis entram pela direita e saem pela esquerda
    this.pn.forEach((p, i) => {
      const tin = st[i], tout = i < 2 ? st[i + 1] : 1e9;
      const ki = E.out(P(t, tin, .45)), ko = E.in(P(t, tout - .05, .35));
      tf(p, { x: 520 * (1 - ki) - 520 * ko, op: clamp(P(t, tin, .15)) * (1 - ko), ry: -18 * (1 - ki) + 18 * ko, s: mix(.92, 1, ki) });
    });
    // passo 1
    const u = 'aistudio.google.com'; const un = Math.round(u.length * P(t, this.s1 + .1, .65));
    this.url.textContent = u.slice(0, un);
    moveCursor(this.cur1, t, [[this.s1 + .5, 760, 520], [W(124) + .02, 500, 448]], [W(124) + .1], [this.s1 + .4, 1e9]);
    this.b1.style.transform = `scale(${t > W(124) + .02 && t < W(124) + .2 ? .94 : 1})`;
    // passo 2
    const on = E.back(P(t, W(128), .3));
    this.knob2.style.transform = `translateX(${(on * 66).toFixed(1)}px)`; this.trk2.style.background = on > .5 ? '#2BD99F' : 'rgba(255,255,255,.18)';
    A(this.free, t, W(128) + .05, { from: .5, d: .4 });
    // passo 3
    const open = t >= W(131) && t < W(136) + .1;
    tf(this.dd, { op: open ? clamp(P(t, W(131), .15)) : 0, y: open ? -20 * (1 - E.out(P(t, W(131), .25))) : 0 });
    const hov = t >= W(132) - .1;
    this.o2.style.background = hov ? 'rgba(47,123,255,.22)' : 'transparent';
    this.o2.style.boxShadow = hov ? 'inset 0 0 0 2px rgba(91,155,255,.7)' : 'none';
    this.sv.innerHTML = t >= W(136) ? `Gemini 2.5 Pro <span style="color:#2BD99F">✓</span>` : 'Gemini 2.5 Flash';
    this.sel.style.boxShadow = t >= W(136) ? '0 0 0 3px #2BD99F' : 'none';
    moveCursor(this.cur3, t, [[this.s3 + .3, 700, 420], [W(131) - .1, 760, 170], [W(132), 600, 432], [W(136) - .1, 520, 420]], [W(131), W(136) - .05], [this.s3 + .25, 1e9]);
  }
});

/* ---------- 13. COMECE A CRIAR ---------- */
scene({
  start: W(137) - .05, end: W(141) - .05, mood: [.8, 1, .6, .8, .6],
  build(r) {
    this.big = B(r, 540, 820, 700, 700, '', SPARK_GRAD(700, 'sg7'), 'opacity:.25');
    this.a = R(r, 560, 'anton', 'COMECE', 'font-size:290px;color:#fff');
    this.b = R(r, 840, 'serif grad', 'a criar', 'font-size:250px;line-height:1');
    const cols = ['#4285F4', '#EA4335', '#FBBC05', '#34A853', '#B48CFF', '#FF7AC2'];
    const Rn = rng(7);
    this.sp = Array.from({ length: 26 }, (_, i) => {
      const a = (i / 26) * Math.PI * 2 + Rn() * .3, dist = 340 + Rn() * 260, size = 30 + Rn() * 50;
      const e = B(r, 540, 900, size, size, '', icon('spark', size, cols[i % 6]));
      return { e, a, dist, rot: Rn() * 360 };
    });
    sfx(W(138) - .05, 'stamp', .8); shake(W(138), 10);
    sfx(W(140) - .02, 'boom', .9); sfx(W(140), 'shimmer', .9); shake(W(140), 16); flash(W(140), .35);
  },
  update(t) {
    tf(this.big, { r: t * 30, s: .7 + .3 * E.out(P(t, this.start, .6)), op: .28 });
    stampIn(this.a, t, W(138) - .12, { r: 0, from: 1.8, d: .22 });
    A(this.b, t, W(140) - .08, { from: 1.8, d: .3, ease: E.out });
    const k = P(t, W(140), 1.1);
    this.sp.forEach(s => {
      const ke = E.expo(k);
      tf(s.e, { x: Math.cos(s.a) * s.dist * ke, y: Math.sin(s.a) * s.dist * ke, r: s.rot + k * 180, s: mix(.2, 1, ke) * (1 - k * .6), op: k > 0 ? 1 - k * k : 0 });
    });
  }
});

/* ---------- 14. CTA: BIO + SEGUIR + IA DO JEITO CERTO ---------- */
scene({
  start: W(141) - .05, end: DUR + 1, last: true, mood: [1, .9, .3, .4, .4],
  build(r) {
    const gd = this.gd = B(r, 540, 830, 820, 700, 'card');
    D(gd, 'abs', `<div style="display:flex;align-items:center;gap:22px">${icon('doc', 76, '#9fc0ff', 2)}<div><div class="kicker" style="font-size:22px">GUIA GRATUITO</div><div style="font-weight:800;font-size:54px;letter-spacing:-1.5px;line-height:1.05">Passo a passo<br>completo</div></div></div>`, 'left:56px;top:56px');
    const items = ['Criar conta no AI Studio', 'Escolher o Gemini 2.5 Pro', 'Prompt do carrossel', 'Adaptar à sua marca', 'Exportar e postar'];
    this.gl = items.map((x, i) => D(gd, 'abs guide-li', `<span class="gbox"></span>${x}`, `left:56px;top:${280 + i * 78}px`));
    // bio
    const bio = this.bio = B(r, 540, 780, 920, 560, 'card');
    D(bio, 'abs ring', '<span class="avatar" style="width:170px;height:170px;font-size:76px;border:6px solid #12152a">G</span>', 'left:50px;top:50px');
    D(bio, 'abs', '<div style="font-weight:800;font-size:54px;letter-spacing:-1px">@gabriel_km_1</div><div style="font-size:32px;color:#9AA6D6;font-weight:600;margin-top:6px">IA pra criadores de conteúdo</div>', 'left:270px;top:78px');
    this.lk = D(bio, 'abs', `${icon('link', 38, '#9fc0ff', 2.4)}<span>Passo a passo completo</span>`, 'left:50px;top:270px;height:84px;padding:0 30px;border-radius:24px;display:flex;align-items:center;gap:16px;background:rgba(76,141,255,.16);color:#cfe0ff;font-weight:700;font-size:34px');
    this.fb = D(bio, 'abs follow', '<span class="fl">Seguir</span>', 'left:50px;top:392px;width:470px;height:110px;background:#2f7bff');
    D(bio, 'abs follow', 'Mensagem', 'left:544px;top:392px;width:326px;height:110px;background:rgba(255,255,255,.1)');
    this.fl = this.fb.querySelector('.fl');
    this.plus = D(bio, 'abs', '+1', 'left:240px;top:330px;font-family:Anton;font-size:80px;color:#2BD99F');
    this.cur = cursor(bio);
    // frase final
    this.t1 = R(r, 960, 'anton', 'IA DO', 'font-size:190px;color:#fff');
    this.t2 = R(r, 1135, 'anton grad', 'JEITO CERTO', 'font-size:190px');
    this.t3 = R(r, 1335, 'serif', 'na criação de conteúdo', 'font-size:84px;color:#D8DEFA');
    this.sig = R(r, 1490, 'mono', '<span style="color:#7FB0FF;font-weight:800">IA VIRAL</span>  ·  @gabriel_km_1', 'font-size:32px;letter-spacing:3px;color:#9AA6D6');
    // tempos
    sfx(this.start - .1, 'whoosh', .6);
    this.gl.forEach((_, i) => sfx(W(143) + i * .17, 'tick', .55));
    sfx(W(147) - .2, 'whoosh', .8);
    sfx(W(150) + .05, 'click', .8);
    sfx(W(152) + .05, 'click', 1); sfx(W(152) + .08, 'ding', .7);
    sfx(W(155) - .15, 'whoosh', .7);
    sfx(W(157) - .05, 'stamp', .8); shake(W(157), 10);
    sfx(W(158) + .05, 'boom', .6); sfx(W(159), 'shimmer', .6);
  },
  update(t) {
    A(this.gd, t, this.start, { from: .85, dy: 80, ease: E.out, out: W(147) - .25, oy: -200, os: .7 });
    this.gl.forEach((g, i) => {
      const k = t >= W(143) + i * .17; const bx = g.querySelector('.gbox');
      bx.style.background = k ? '#2BD99F' : 'transparent'; bx.style.borderColor = k ? '#2BD99F' : 'rgba(255,255,255,.35)';
      bx.innerHTML = k ? icon('check', 34, '#06281b', 3.6) : '';
    });
    const up = E.io(P(t, W(155) - .1, .5));
    A(this.bio, t, W(147) - .15, { from: .85, dy: 120, ease: E.out, y: -140 * up, s: mix(1, .78, up) });
    const lp = t >= W(150) ? .5 + .5 * Math.sin((t - W(150)) * 10) : 0;
    this.lk.style.boxShadow = t >= W(150) ? `0 0 0 ${4 + lp * 6}px rgba(91,155,255,${.6 - lp * .3}),0 0 40px rgba(91,155,255,.5)` : 'none';
    const fol = t >= W(152) + .05;
    this.fb.style.background = fol ? 'rgba(255,255,255,.14)' : '#2f7bff';
    this.fl.innerHTML = fol ? `<span style="display:flex;align-items:center;gap:12px">Seguindo ${icon('check', 40, '#2BD99F', 3.2)}</span>` : 'Seguir';
    this.fb.style.transform = `scale(${t > W(152) && t < W(152) + .14 ? .95 : 1})`;
    const pk = P(t, W(152) + .05, .8);
    tf(this.plus, { y: -90 * E.out(pk), op: pk > 0 ? 1 - pk : 0, s: mix(.6, 1.1, E.out(pk)) });
    moveCursor(this.cur, t, [[W(147) + .2, 820, 520], [W(150), 400, 316], [W(151) + .1, 300, 448]], [W(150) + .05, W(152) + .05], [W(147) + .15, W(155) - .1]);
    A(this.t1, t, W(155) - .05, { dy: 60, from: .8, ease: E.out });
    stampIn(this.t2, t, W(157) - .1, { r: 0, from: 1.7, d: .22 });
    A(this.t3, t, W(159) - .05, { dy: 30, from: .9, ease: E.out });
    A(this.sig, t, W(160) + .2, { dy: 20, from: .95 });
  }
});

/* ================================================================
   QUADRO
   ================================================================ */
const XIN = .32, XOUT = .3;
scenes.forEach((s, i) => { s.next = scenes[i + 1]; });
// todo corte tem whoosh: se a troca de cena ainda não tem um, entra um automático
scenes.forEach((s, i) => { if (i > 0 && !s.cut && !SFX.some(e => e.type === 'whoosh' && Math.abs(e.t - s.start) < .3)) sfx(s.start - .2, 'whoosh', .6); });
SFX.sort((a, b) => a.t - b.t);

function moodAt(t) {
  const s = scenes.slice().reverse().find(s => t >= s.start) || scenes[0];
  const k = E.io(P(t, s.start, .8));
  const idx = scenes.indexOf(s), pm = idx > 0 ? scenes[idx - 1].mood : s.mood;
  return s.mood.map((v, i) => mix(pm[i], v, k));
}

function renderAt(t) {
  t = Math.max(0, Math.min(t, DUR - 1e-3));
  // fundo
  const md = moodAt(t); // azul, violeta, vermelho, amarelo, verde
  const mw = [md[0], md[1], md[2], md[3], md[4]];
  blobs.forEach((b, i) => {
    tf(b.el, { x: b.x + Math.sin(t * b.sp + i) * b.ax, y: b.y + Math.cos(t * b.sp * 1.3 + i * 2) * b.ay, s: 1 + .08 * Math.sin(t * .5 + i), op: .2 + .55 * mw[i] });
  });
  floor.style.backgroundPosition = `0 ${(t * 60) % 120}px`;
  floor.style.opacity = .22;
  dots.forEach(d => { const y = (d.y - t * d.sp + 1920 * 4) % 1920; tf(d.el, { x: d.x + Math.sin(t + d.ph) * 20, y, s: d.s, op: (.25 + .35 * Math.sin(t * 2 + d.ph)) * .8 }); });
  const fi = Math.floor(t * 30);
  grainEl.style.backgroundImage = GRAINS[fi % 4];
  grainEl.style.backgroundPosition = `${(fi * 73) % 256}px ${(fi * 151) % 256}px`;

  // câmera: tremida + respiro
  let sx = 0, sy = 0, sr = 0;
  for (const s of SHAKES) { if (t >= s.t && t < s.t + s.d) { const k = (t - s.t) / s.d, a = s.a * Math.pow(1 - k, 2); sx += Math.sin(t * 71 + s.t) * a; sy += Math.cos(t * 83 + s.t * 2) * a; sr += Math.sin(t * 57) * a * .03; } }
  tf(cam, { x: sx, y: sy, r: sr, s: 1 + .006 * Math.sin(t * .9) });
  let fl = 0; for (const f of FLASHES) if (t >= f.t && t < f.t + f.d) fl = Math.max(fl, f.a * (1 - (t - f.t) / f.d));
  flashEl.style.opacity = fl.toFixed(3);

  // cenas
  for (const s of scenes) {
    const nextCut = s.next && s.next.cut;
    const vis = t >= s.start - 1e-4 && t < s.end + (nextCut ? 0 : XOUT);
    if (!vis) { if (s.root.style.display !== 'none') s.root.style.display = 'none'; continue; }
    s.root.style.display = 'block';
    const ki = s.cut || s.start === 0 ? 1 : E.out(P(t, s.start, XIN));
    const ko = (s.last || nextCut) ? 0 : E.in(P(t, s.end, XOUT));
    const drift = 1 + .035 * P(t, s.start, Math.max(1, s.end - s.start));
    s.root.style.transform = `scale(${(mix(.9, 1, ki) * mix(1, 1.22, ko) * drift).toFixed(4)})`;
    s.root.style.opacity = (ki * (1 - ko)).toFixed(3);
    const bl = (1 - ki) * 14 + ko * 18;
    s.root.style.filter = bl > .2 ? `blur(${bl.toFixed(1)}px)` : '';
    s.update(t);
  }

  // mosaico nas trocas de capítulo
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

  // topo
  tf(topTitle, { op: 1 });
  CH.forEach(([a, b], i) => { segs[i].style.width = (100 * clamp((t - a) / (b - a))).toFixed(2) + '%'; });
  CH.forEach(([a, b], i) => {
    const on = t >= a && t < b;
    const k = E.back(P(t, a, .4));
    tf(chapEls[i], { op: on ? (a === 0 ? 1 : clamp(P(t, a, .2))) : 0, y: on && a > 0 ? (1 - k) * 24 : 0, rx: on && a > 0 ? (1 - k) * 60 : 0 });
  });

  updateCaps(t);
}
window.renderAt = renderAt;

// pré-visualização no navegador: ?t=12.3 congela; sem parâmetro toca em loop
const qs = new URLSearchParams(location.search);
window.READY = Promise.all([
  document.fonts.load('400 100px Anton'), document.fonts.load('800 60px "Inter Tight"'), document.fonts.load('900 60px "Inter Tight"'),
  document.fonts.load('italic 400 60px "Instrument Serif"'), document.fonts.load('700 30px "JetBrains Mono"'), document.fonts.load('60px Emoji', '🤯✨'),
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
