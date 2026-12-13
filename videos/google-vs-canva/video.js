/* Vídeo "Google x Canva x ChatGPT" (roteiro v2: Pomelli) — motor de animação quadro a quadro.
   Tudo é função do tempo t (segundos): window.renderAt(t) desenha o quadro exato.
   Os tempos vêm de timing.js (palavra por palavra da narração). */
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
   ROTEIRO v2 (Pomelli) — conferência dos índices das palavras
   Se o roteiro mudar, o vídeo para aqui com uma mensagem clara em vez de animar fora de hora.
   ================================================================ */
const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
const CHECK = { 1: 'google', 6: 'guerra', 9: 'canva', 12: 'chatgpt', 14: 'criacao', 17: 'o', 18: 'nome', 20: 'pomelli', 23: 'google', 24: 'labs',
  25: 'e', 27: 'graca', 29: 'ja', 32: 'brasil', 33: 'voce', 34: 'cola', 36: 'link', 39: 'site', 41: 'ela', 42: 'le', 44: 'sua', 45: 'marca', 46: 'tom', 48: 'voz',
  49: 'cores', 51: 'fontes', 52: 'mas', 53: 'o', 55: 'insano', 56: 'e', 58: 'seguinte', 59: 'ela', 60: 'cria', 61: 'campanhas', 62: 'inteiras', 64: 'a', 65: 'cara',
  66: 'da', 68: 'marca', 69: 'voce', 71: 'revisa', 73: 'posta', 74: 'e', 75: 'agora', 77: 'faz', 78: 'video', 79: 'tambem', 80: 'voce', 81: 'manda', 83: 'fotos',
  86: 'devolve', 88: 'video', 89: 'vertical', 91: 'musica', 92: 'pra', 94: 'entra', 96: 'pomelli', 97: 'faz', 98: 'login', 102: 'conta', 103: 'google',
  104: 'e', 105: 'cola', 108: 'link', 109: 'so', 111: 'detalhe', 113: 'enquanto', 115: 'so', 117: 'ingles', 118: 'quer', 120: 'passo', 124: 'ta', 127: 'bio',
  128: 'me', 129: 'segue', 132: 'ia', 134: 'jeito', 135: 'certo' };
for (const [i, w] of Object.entries(CHECK)) if (!WD[i] || norm(WD[i].w) !== w) throw new Error(`roteiro mudou: palavra ${i} é "${WD[i] && WD[i].w}", esperado "${w}" — ajuste os índices em video.js`);

/* ================================================================
   TOPO FIXO + CAPÍTULOS
   ================================================================ */
const top = document.getElementById('top');
const CH = [[0, W(52) - .05, 'A NOVIDADE'], [W(52) - .05, W(74) - .08, 'O MAIS INSANO'], [W(74) - .08, W(92) - .05, 'AGORA EM VÍDEO'], [W(92) - .05, DUR, 'COMO USAR']];
const topTitle = R(top, 138, 'toptitle', 'Google <span style="opacity:.55">vs</span> Canva <span style="opacity:.55">vs</span> ChatGPT 🤯');
const prog = D(top, 'prog'); const segs = CH.map(() => D(prog, 'seg', '<i></i>').firstChild);
const chapEls = CH.map((c, i) => R(top, 238, 'chap', `<b>0${i + 1}/04</b>${c[2]}`));
const MOSAIC_T = [CH[1][0], CH[2][0], CH[3][0]];
MOSAIC_T.forEach(tc => { sfx(tc - .22, 'whoosh', 1); sfx(tc - .02, 'glitch', .7); });

/* ================================================================
   LEGENDAS (1–3 palavras, palavra-chave em serif itálica)
   Os grupos saem sozinhos da narração: quebra na pontuação, em pausas e a cada ~16 letras.
   ================================================================ */
const DISP = {};
const KEYW = new Set(['google', 'guerra', 'canva', 'chatgpt', 'conteudo', 'pomelli', 'labs', 'graca', 'brasil', 'link', 'site', 'marca', 'tom', 'voz', 'cores',
  'fontes', 'insano', 'campanhas', 'inteiras', 'cara', 'revisa', 'posta', 'video', 'fotos', 'vertical', 'musica', 'login', 'conta', 'detalhe', 'ingles',
  'completo', 'bio', 'segue', 'ia', 'certo']);
const KEY = new Set(WD.filter(w => KEYW.has(norm(w.w))).map(w => w.i));
const GROUPS = [];
{
  let a = 0;
  for (let i = 0; i < WD.length; i++) {
    const n = i - a + 1, chars = WD.slice(a, i + 1).map(w => w.w).join(' ').length, nx = WD[i + 1];
    const end = /[.,:;?!]$/.test(WD[i].w) || !nx;
    const gap = nx && nx.s - WD[i].e > .3;
    const tooLong = nx && (n >= 3 || chars + 1 + nx.w.length > 16);
    if (end || gap) { GROUPS.push([a, i]); a = i + 1; }
    else if (tooLong) {
      // não termina a legenda numa palavrinha solta ("o", "de", "a"): ela vai para o grupo seguinte
      if (i > a && norm(WD[i].w).length <= 2) { GROUPS.push([a, i - 1]); a = i; }
      else { GROUPS.push([a, i]); a = i + 1; }
    }
  }
}
const HIDE_CAPS = [[W(52) - .05, W(59) - .02], [W(74) - .08, W(80) - .06], [W(132) - .05, 1e9]];
const capsEl = document.getElementById('caps');
const CAPS = GROUPS.map(([a, b], gi) => {
  const el = D(capsEl, 'cap'); const inner = D(el, 'capin');
  const words = [];
  for (let i = a; i <= b; i++) {
    let txt = (i in DISP) ? DISP[i] : WD[i].w;
    if (txt === '') continue;
    txt = txt.replace(/[.,!?:;…]+$/, '').replace(/\.\.\.$/, '');
    if (txt.length > 3 && txt === txt.toUpperCase() && /[A-ZÀ-Ý]/.test(txt)) txt = txt.toLowerCase();   // ênfase da voz, não da legenda
    if (/\?$/.test(WD[i].w)) txt += '?';
    const s = D(inner, 'cw' + (KEY.has(i) ? ' k' : ''), txt);
    words.push({ el: s, s: W(i), e: WE(i) });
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
const BRAND = ['#FF5A36', '#FFC93C', '#17153B', '#F6F1E7'];   // a "marca" de exemplo: a mesma paleta dos slides
const PCOLS = ['#FFD25A', '#FFBE4D', '#FF9F4A', '#FF7F57', '#FF6470', '#F2589E', '#C86BF0'];
const pomelliWord = (size, cls = 'pl') => 'Pomelli'.split('').map((c, i) => `<span class="${cls}" style="color:${PCOLS[i]}">${c}</span>`).join('');
const PIN = '<svg width="150" height="190" viewBox="0 0 24 30" style="display:block"><path d="M12 29.2s9.2-9.8 9.2-17.4a9.2 9.2 0 0 0-18.4 0c0 7.6 9.2 17.4 9.2 17.4z" fill="#FFD43B" stroke="#0B3D20" stroke-width="1.1"/><circle cx="12" cy="11.8" r="4.2" fill="#1E4DB7"/></svg>';
const glitchWord = (txt, cls = 'grad-r') => `<span class="glitch"><span class="gl" style="color:#00E5FF;mix-blend-mode:screen">${txt}</span><span class="gl" style="color:#FF2E8A;mix-blend-mode:screen">${txt}</span><span class="${cls}" style="position:relative">${txt}</span></span>`;

/* ---------- 1. A GUERRA ---------- */
scene({
  start: 0, end: W(17), mood: [1, .7, .9, .3, .1],
  build(r) {
    this.rays = B(r, 540, 930, 1500, 1500, 'rays');
    this.h1 = R(r, 336, 'hl-small', 'O Google entrou na');
    const gl = R(r, 414, 'anton', glitchWord('GUERRA'), 'font-size:300px;');
    this.h2 = gl; this.glC = gl.querySelectorAll('.gl')[0]; this.glM = gl.querySelectorAll('.gl')[1];
    this.cT = B(r, 200, 960, 230, 230, 'tile tile-c', '<div class="cword">Canva</div>');
    this.oT = B(r, 880, 960, 230, 230, 'tile tile-o', `<div style="margin-bottom:12px">${icon('spark', 46, '#fff')}</div><div class="oword">ChatGPT</div>`);
    this.gT = B(r, 540, 930, 320, 320, 'tile tile-g', `<div class="gword">${GWORD}</div><div class="tile-sub">GOOGLE LABS</div>`);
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
    const g = Math.max(.45 * Math.exp(-t * 7), t > W(6) - .05 ? Math.exp(-(t - W(6) + .05) * 6) : 0);
    const j = Math.sin(t * 91) * 10 * g;
    this.glC.style.transform = `translate(${(-14 * g + j).toFixed(1)}px,${(3 * g).toFixed(1)}px)`; this.glC.style.opacity = g > .02 ? .9 : 0;
    this.glM.style.transform = `translate(${(14 * g - j).toFixed(1)}px,${(-3 * g).toFixed(1)}px)`; this.glM.style.opacity = g > .02 ? .9 : 0;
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

/* ---------- 2. O NOME É POMELLI · GOOGLE LABS ---------- */
scene({
  start: W(17), end: W(25), mood: [.4, .9, .6, 1, .5],
  build(r) {
    this.lab = R(r, 400, 'kicker', '<span class="live"></span>O NOME DELA');
    this.orb = B(r, 540, 700, 780, 780, '', '', 'border-radius:50%;background:radial-gradient(circle,rgba(255,200,80,.42) 0%,rgba(255,110,90,.18) 42%,rgba(255,110,90,0) 68%)');
    this.ring = B(r, 540, 700, 620, 620, '', '', 'border-radius:50%;border:3px dashed rgba(255,210,120,.35)');
    this.nm = R(r, 575, 'pname', pomelliWord());
    this.letters = [...this.nm.querySelectorAll('.pl')];
    this.chip = B(r, 540, 945, 520, 112, 'pill-big', `${icon('flask', 46, '#FFD25A', 2.4)}<span>${GWORD}</span><span>Labs</span>`);
    this.sub = R(r, 1040, 'serif', 'o laboratório de IA do Google', 'font-size:70px;color:#D8DEFA');
    sfx(W(19) - .1, 'riser', .35);
    sfx(W(20) - .03, 'boom', 1); sfx(W(20) + .05, 'shimmer', .6); shake(W(20), 16); flash(W(20), .35);
    sfx(W(23) - .2, 'whoosh', .7); sfx(W(23) - .02, 'pop', .8);
  },
  update(t) {
    A(this.lab, t, this.start, { dy: 20, from: .9 });
    const ko = E.out(P(t, W(20) - .1, .6));
    tf(this.orb, { s: mix(.5, 1, ko) + .03 * Math.sin(t * 3), op: ko });
    tf(this.ring, { s: mix(.6, 1, ko), r: t * 20, op: ko * .9 });
    // antes do nome: letras embaralhadas "decodificando"; no "Pomelli" elas travam no lugar
    // cada posição embaralha com letras de largura parecida com a verdadeira (o "l" e o "i" são estreitos)
    const fr = Math.floor(t * 30), WIDE = 'PRBKD', MID = 'oaeucsxz', THIN = 'iljtf';
    this.letters.forEach((l, i) => {
      const t0 = W(20) - .1 + i * .035;
      const set = i === 0 ? WIDE : i >= 4 ? THIN : MID;
      if (t < t0) { l.textContent = set[(fr * 7 + i * 11) % set.length]; tf(l, { op: .22 * clamp(P(t, this.start + .1 + i * .04, .2)), b: 3 }); }
      else { l.textContent = 'Pomelli'[i]; A(l, t, t0, { from: 1.6, dy: -40, d: .3, ease: E.out, blur: 12 }); }
    });
    const punch = t > W(20) ? 1 + .1 * Math.exp(-(t - W(20)) * 8) : 1;
    tf(this.nm, { s: punch * (1 + .03 * P(t, W(20), 2)) });
    A(this.chip, t, W(23) - .08, { dy: 40, from: .6 });
    A(this.sub, t, W(24) + .02, { dy: 30, from: .9, ease: E.out });
  }
});

/* ---------- 3. R$ 0 — DE GRAÇA ---------- */
scene({
  start: W(25), end: W(29) - .05, mood: [.2, .3, .1, .4, 1],
  build(r) {
    this.lab = R(r, 470, 'kicker', 'QUANTO CUSTA PRA USAR?');
    this.pr = R(r, 560, 'price', '<span class="cur">R$</span><span class="num grad-g">0</span><span class="cents">,00</span>');
    this.num = this.pr.querySelector('.num'); this.cents = this.pr.querySelector('.cents');
    this.st = B(r, 540, 1210, 600, 170, 'stamp green', 'GRÁTIS');
    for (let x = W(25) + .02; x < W(27) - .03; x += .052) sfx(x, 'tick', .55);
    sfx(W(27) - .02, 'boom', 1); shake(W(27), 20); flash(W(27), .4);
    sfx(W(27) + .2, 'stamp', .9); shake(W(27) + .22, 10);
  },
  update(t) {
    A(this.lab, t, this.start, { dy: 20, from: .9 });
    const k = P(t, W(25), W(27) - W(25)), fr = Math.floor(t * 30);
    this.num.textContent = k >= 1 ? '0' : String((fr * 7 + 3) % 10);
    this.cents.textContent = k >= 1 ? ',00' : ',' + String((fr * 3 + 1) % 10) + String((fr * 9 + 5) % 10);
    this.num.style.filter = k >= 1 ? '' : 'blur(3px)';
    const punch = t > W(27) ? 1 + .18 * Math.exp(-(t - W(27)) * 10) : 1;
    tf(this.pr, { s: mix(.8, 1, E.out(P(t, this.start, .3))) * punch, op: clamp(P(t, this.start, .12)) });
    stampIn(this.st, t, W(27) + .2, { r: -7 });
  }
});

/* ---------- 4. JÁ FUNCIONA NO BRASIL ---------- */
scene({
  start: W(29) - .05, end: W(33), mood: [.5, .2, .1, 1, 1],
  build(r) {
    const lat = [-150, -75, 0, 75, 150].map(y => { const rx = Math.sqrt(220 * 220 - y * y); return `<ellipse cx="230" cy="${230 + y}" rx="${rx.toFixed(1)}" ry="${(rx * .2).toFixed(1)}"/>`; }).join('');
    const mer = Array.from({ length: 6 }, () => '<ellipse class="mer" cx="230" cy="230" rx="220" ry="220"/>').join('');
    this.gw = B(r, 540, 740, 460, 460, '', `<div style="filter:drop-shadow(0 0 60px rgba(43,217,159,.45))"><svg width="460" height="460" viewBox="0 0 460 460" style="display:block"><defs><radialGradient id="ggl" cx=".36" cy=".3" r=".85"><stop offset="0" stop-color="#3BE0A6"/><stop offset=".55" stop-color="#119062"/><stop offset="1" stop-color="#05301F"/></radialGradient></defs><circle cx="230" cy="230" r="220" fill="url(#ggl)"/><g fill="none" stroke="rgba(255,255,255,.3)" stroke-width="3">${lat}${mer}</g><circle cx="230" cy="230" r="220" fill="none" stroke="rgba(255,255,255,.5)" stroke-width="4"/></svg></div>`);
    this.mers = [...this.gw.querySelectorAll('.mer')];
    this.shadow = B(r, 610, 838, 96, 28, '', '', 'border-radius:50%;background:rgba(0,0,0,.5)');
    this.pin = B(r, 610, 745, 150, 190, '', PIN);
    this.st = B(r, 540, 1185, 840, 170, 'stamp br', 'FUNCIONA NO BRASIL', 'font-size:80px');
    this.tPin = W(32) - .27;
    sfx(this.tPin - .05, 'whoosh', .5);
    sfx(W(32) - .02, 'boom', .9); shake(W(32), 14); flash(W(32), .25);
    sfx(W(32) + .2, 'stamp', .9); shake(W(32) + .22, 8);
  },
  update(t) {
    A(this.gw, t, this.start, { from: .6, dy: 80, ease: E.out, d: .5 });
    this.mers.forEach((m, k) => m.setAttribute('rx', (220 * Math.abs(Math.cos(t * .9 + k * Math.PI / 6))).toFixed(1)));
    const k = P(t, this.tPin, .25), ke = E.in(k), tl = t - this.tPin - .25;
    const bounce = tl > 0 ? Math.abs(Math.sin(tl * 13)) * 46 * Math.exp(-tl * 6) : 0;
    tf(this.pin, { y: mix(-720, 0, ke) - bounce, op: clamp(k * 4) });
    tf(this.shadow, { s: mix(.3, 1, ke) * (1 - bounce / 120), op: ke * .8 });
    stampIn(this.st, t, W(32) + .2, { r: -5 });
  }
});

/* ---------- 5. COLA O LINK → LÊ A MARCA → DNA (tom, cores, fontes) ---------- */
const URL1 = 'seusite.com.br';
scene({
  start: W(33), end: W(52) - .05, mood: [.9, .7, .3, .6, .4],
  build(r) {
    const bw = this.bw = B(r, 540, 548, 940, 430, 'card', '', 'overflow:hidden');
    D(bw, 'win-h', `<span class="d" style="background:#FF5F57"></span><span class="d" style="background:#FEBC2E"></span><span class="d" style="background:#28C840"></span><div class="url">${icon('link', 28, '#9fc0ff', 2.4)}<span class="u"></span></div>`);
    this.url = bw.querySelector('.u'); this.urlBox = bw.querySelector('.url');
    const site = this.site = D(bw, 'site');
    D(site, 'abs', `<span style="width:38px;height:38px;border-radius:50%;background:${BRAND[0]};display:inline-block"></span><b>seusite</b>`, 'left:36px;top:22px;display:flex;align-items:center;gap:14px;font-size:30px;color:#17153B');
    D(site, 'abs', 'Início&nbsp;&nbsp;&nbsp;Sobre&nbsp;&nbsp;&nbsp;Contato', 'right:40px;top:30px;font-size:22px;font-weight:700;color:#5a5870');
    D(site, 'abs', `<div style="font-family:Anton;font-size:74px;line-height:.95;color:#17153B">IDEIAS QUE<br><span style="color:${BRAND[0]}">VIRAM POSTS</span></div><div style="font-size:24px;color:#5a5870;margin-top:14px;font-weight:600">Conteúdo com a sua cara, toda semana.</div><div style="margin-top:18px;display:inline-block;padding:12px 28px;border-radius:999px;background:${BRAND[0]};color:#fff;font-weight:800;font-size:24px">Saiba mais</div>`, 'left:36px;top:84px;width:520px');
    const ph = D(site, 'abs', '', 'right:36px;top:84px;width:300px;height:220px;border-radius:24px;overflow:hidden;border:6px solid #FFC93C');
    canvasEl(ph, landscape(300, 220, PAL.gold, 61), 'display:block');
    this.scan = D(site, 'scan', '', 'left:0;right:0');
    this.sb = B(site, 470, 167, 560, 76, 'chip', '', 'background:rgba(10,12,28,.88);justify-content:center;font:700 26px JetBrains Mono;letter-spacing:2px;color:#5CFFB0');
    this.blank = D(bw, 'abs', `<div style="display:flex;align-items:center;gap:16px;font:600 30px JetBrains Mono;color:#59618a">${icon('paste', 40, '#59618a', 2)}cole o link do seu site</div>`, 'left:0;right:0;top:96px;bottom:0;display:flex;align-items:center;justify-content:center;background:#0f1326');
    this.menu = B(bw, 360, 160, 230, 76, 'chip', `${icon('paste', 32, '#fff', 2.2)}Colar`, 'background:#2f7bff;font-size:32px;justify-content:center;box-shadow:0 20px 40px rgba(0,0,0,.5)');
    this.cur = cursor(bw);
    // painel DNA
    const dn = this.dn = B(r, 540, 1068, 940, 520, 'card');
    D(dn, 'abs kicker', `<span style="display:inline-block;vertical-align:-6px;margin-right:12px">${SPARK_GRAD(32, 'sgD')}</span>DNA DA SUA MARCA`, 'left:44px;top:34px;font-size:24px;color:#cfd6f5');
    this.r1 = D(dn, 'dna-row', '<div class="dna-lab">TOM DE VOZ</div>', 'top:92px');
    this.tones = ['Direto', 'Leve', 'Confiante'].map(x => D(this.r1, 'chip', x, 'height:68px;font-size:30px;padding:0 24px'));
    this.r2 = D(dn, 'dna-row', '<div class="dna-lab">CORES</div>', 'top:226px');
    this.sws = BRAND.map(c => D(this.r2, 'swatch', `<span>${c}</span>`, `background:${c}`));
    this.r3 = D(dn, 'dna-row', '<div class="dna-lab">FONTES</div>', 'top:376px');
    this.fonts = [["'Anton'", 'normal'], ["'Instrument Serif'", 'italic'], ["'Inter Tight'", 'normal']].map(([f, st]) => D(this.r3, 'fontbox', 'Aa', `font-family:${f};font-style:${st};font-weight:800`));
    // tempos
    this.tClick = W(34); this.tPaste = W(36) - .02; this.tScan = W(41) - .05; this.tScanEnd = W(45) + .15;
    sfx(this.tClick, 'click', .8); sfx(this.tClick + .06, 'pop', .4);
    sfx(this.tPaste, 'click', .9); sfx(this.tPaste + .03, 'pop', .7);
    sfx(this.tScan, 'scan', .8); sfx(this.tScan + .6, 'scan', .5);
    for (let x = this.tScan + .1; x < this.tScanEnd - .05; x += .15) sfx(x, 'tick', .28);
    sfx(this.tScanEnd, 'ding', .55);
    sfx(W(44) - .25, 'whoosh', .7);
    [W(46), W(46) + .14, W(48)].forEach(x => sfx(x, 'pop', .6));
    this.sws.forEach((_, i) => sfx(W(49) + i * .07, 'pop', .5));
    this.fonts.forEach((_, i) => sfx(W(51) + i * .08, 'click', .7));
    sfx(W(51) + .4, 'ding', .5);
  },
  update(t) {
    A(this.bw, t, this.start, { from: .9, dy: -60, ease: E.out });
    const pasted = t >= this.tPaste;
    this.url.textContent = pasted ? URL1 : '';
    const gl = pasted ? Math.exp(-(t - this.tPaste) * 4) : 0;
    this.urlBox.style.boxShadow = gl > .02 ? `0 0 0 ${(3 + gl * 5).toFixed(1)}px rgba(91,155,255,${(.4 + gl * .5).toFixed(2)})` : (t >= this.tClick ? '0 0 0 3px rgba(91,155,255,.45)' : 'none');
    this.blank.style.opacity = (1 - P(t, this.tPaste + .08, .25)).toFixed(3);
    const mOn = t >= this.tClick + .05 && t < this.tPaste + .1;
    tf(this.menu, { s: mOn ? mix(.6, 1, E.back(P(t, this.tClick + .05, .2))) : 1, op: mOn ? 1 : 0 });
    moveCursor(this.cur, t, [[this.start + .1, 760, 300], [this.tClick - .02, 440, 52], [this.tPaste - .15, 380, 165]], [this.tClick, this.tPaste], [this.start + .05, this.tPaste + .5]);
    // leitura do site
    const sp = P(t, this.tScan, this.tScanEnd - this.tScan);
    this.scan.style.top = (Math.abs(Math.sin(sp * Math.PI * 1.5)) * 320).toFixed(1) + 'px';
    this.scan.style.opacity = sp > 0 && sp < 1 ? 1 : 0;
    A(this.sb, t, this.tScan, { from: .8, dy: 20, out: this.tScanEnd + .5, oy: -20 });
    const pct = Math.round(100 * E.io(sp));
    this.sb.textContent = pct >= 100 ? 'MARCA LIDA ✓' : `LENDO A SUA MARCA… ${pct}%`;
    // DNA
    A(this.dn, t, W(44) - .1, { dy: 120, from: .92, ease: E.out });
    A(this.r1, t, W(46) - .08, { dx: -40, from: 1, ease: E.out });
    [W(46), W(46) + .14, W(48)].forEach((x, i) => A(this.tones[i], t, x, { from: .5, d: .35 }));
    A(this.r2, t, W(49) - .08, { dx: -40, from: 1, ease: E.out });
    this.sws.forEach((e, i) => A(e, t, W(49) + i * .07, { from: 0, d: .35, r0: -30 }));
    A(this.r3, t, W(51) - .08, { dx: -40, from: 1, ease: E.out });
    this.fonts.forEach((e, i) => A(e, t, W(51) + i * .08, { from: .3, d: .35 }));
  }
});

/* ---------- 6. O MAIS INSANO (capítulo 2) ---------- */
scene({
  start: W(52) - .05, end: W(59) - .02, cut: true, mood: [.3, .6, 1, .7, .1],
  build(r) {
    this.a = R(r, 520, 'hl-small', 'O mais', 'font-size:130px;letter-spacing:-2px;text-transform:none');
    const gl = R(r, 668, 'anton', glitchWord('INSANO'), 'font-size:310px;');
    this.b = gl; this.glC = gl.querySelectorAll('.gl')[0]; this.glM = gl.querySelectorAll('.gl')[1];
    this.c = R(r, 1000, 'serif', 'é o seguinte', 'font-size:120px;color:#fff');
    this.ar = B(r, 540, 1245, 120, 120, '', icon('chev', 120, '#FFC83D', 2.6));
    sfx(this.start + .02, 'riser', .8);
    sfx(W(55) - .02, 'boom', .9); sfx(W(55), 'glitch', .8); shake(W(55), 18); flash(W(55), .3);
    sfx(W(56), 'whoosh', .5);
  },
  update(t) {
    A(this.a, t, W(53) - .05, { dy: 50, from: .8, ease: E.out });
    stampIn(this.b, t, W(55) - .08, { r: 0, from: 1.9, d: .2 });
    const g = t > W(55) - .1 ? Math.exp(-(t - W(55) + .1) * 5) + .15 * (Math.sin(t * 37) > .92 ? 1 : 0) : 0;
    const j = Math.sin(t * 97) * 12 * g;
    this.glC.style.transform = `translate(${(-16 * g + j).toFixed(1)}px,0)`; this.glC.style.opacity = g > .02 ? .9 : 0;
    this.glM.style.transform = `translate(${(16 * g - j).toFixed(1)}px,0)`; this.glM.style.opacity = g > .02 ? .9 : 0;
    A(this.c, t, W(56), { dy: 40, from: .85, ease: E.out });
    A(this.ar, t, W(58), { dy: -30, from: .5, y: Math.abs(Math.sin((t - W(58)) * 7)) * 22 });
  }
});

/* ---------- 7. CRIA CAMPANHAS INTEIRAS COM A CARA DA SUA MARCA ---------- */
scene({
  start: W(59) - .02, end: W(69) - .05, mood: [1, .8, .3, .5, .2],
  build(r) {
    this.kick = R(r, 350, 'kicker', 'SUA CAMPANHA');
    this.fanBox = D(r, 'abs', '', 'left:0;top:0;width:1080px;height:1920px;perspective:1600px');
    this.sl = SLIDES.map((_, i) => slideWrap(this.fanBox, i, 540, 800));
    this.badge = B(r, 540, 1110, 620, 96, 'badge', '01/10');
    this.dna = B(r, 540, 1250, 700, 100, 'chip', `${SPARK_GRAD(40, 'sgC')}<span>DNA da marca aplicado</span><span style="display:flex;gap:6px">${BRAND.map(c => `<i style="width:26px;height:26px;border-radius:50%;background:${c};border:2px solid rgba(255,255,255,.5);display:block"></i>`).join('')}</span>`, 'justify-content:center');
    this.tSpawn = W(60) - .1;
    for (let i = 0; i < 10; i++) sfx(this.tSpawn + i * .06, 'pop', .3 + i * .02);
    sfx(W(62) - .02, 'boom', .8); shake(W(62), 10);
    sfx(W(64) - .15, 'whoosh', .6); sfx(W(65), 'shimmer', .7);
    sfx(W(67) - .05, 'click', .8); sfx(W(68) + .05, 'ding', .5);
  },
  update(t) {
    A(this.kick, t, this.start, { dy: 20, from: .9 });
    const toFlow = E.io(P(t, W(64) - .1, .5));
    const c = 1.3 + Math.max(0, t - W(65)) * .7;
    this.sl.forEach((w, i) => {
      const t0 = this.tSpawn + i * .06, k = E.back(P(t, t0, .45)), kk = P(t, t0, .1);
      const a = (i - 4.5) * 8.5, fx = (i - 4.5) * 64, fy = Math.pow(Math.abs(i - 4.5), 2) * 5.5;
      const o = i - c, ao = Math.abs(o);
      const cx = Math.sign(o) * (ao < 1 ? ao * 230 : 230 + (ao - 1) * 120), cz = -Math.min(ao, 4) * 150, cry = clamp(-o * 40, -58, 58);
      const x = mix(fx, cx, toFlow), y = mix(fy, -40, toFlow), rot = mix(a, 0, toFlow);
      const sc = mix(.62, mix(.84, .7, clamp(ao / 3)), toFlow);
      const fade = toFlow > 0 ? mix(1, clamp(1.3 - (ao - 2.2) * .7), toFlow) : 1;
      w.style.zIndex = String(toFlow > .5 ? 100 - Math.round(ao * 10) : i);
      tf(w, { x: x * k, y: mix(-300, y, k), z: cz * toFlow, r: rot * k, ry: cry * toFlow, s: sc * mix(.3, 1, k), op: kk * fade });
      reveal(w, E.io(P(t, W(65) + i * .05, .4)));
    });
    A(this.badge, t, this.tSpawn, { from: .5, dy: 20, out: W(64) - .1, oy: 40, os: .8 });
    const cnt = Math.min(10, Math.max(1, Math.floor((t - this.tSpawn) / .06) + 1));
    this.badge.textContent = t >= W(62) ? 'CAMPANHA INTEIRA' : (String(cnt).padStart(2, '0') + '/10');
    if (t >= W(62)) { const pk = 1 + .25 * Math.exp(-(t - W(62)) * 9); this.badge.style.transform += ` scale(${pk.toFixed(3)})`; }
    A(this.dna, t, W(66) - .05, { from: .6, dy: 30 });
  }
});

/* ---------- 8. VOCÊ SÓ REVISA E POSTA ---------- */
scene({
  start: W(69) - .05, end: W(74) - .08, mood: [.7, .6, .2, .3, 1],
  build(r) {
    const ph = this.ph = B(r, 540, 850, 532, 1010, 'phone');
    const sc = D(ph, 'screen'); D(ph, 'notch');
    D(sc, 'post-h', `<span class="ring" style="display:inline-block"><span class="avatar" style="width:60px;height:60px;font-size:26px;border:3px solid #000">G</span></span><span style="flex:1">gabriel_km_1</span>${icon('dots', 36, '#fff')}`);
    const md = D(sc, 'media'); this.track = D(md, 'abs', '', 'left:0;top:0;width:4000px;height:620px');
    this.ps = [0, 1, 2, 3].map(i => { const w = slideWrap(this.track, i, 248 + i * 496, 310); reveal(w, 1); w.style.transform = 'scale(1.24)'; w.querySelectorAll('.slide').forEach(s => { s.style.borderRadius = '0'; s.style.boxShadow = 'none'; }); return w; });
    D(sc, 'acts', `${icon('heart', 48, '#fff', 2)}${icon('comment', 48, '#fff', 2)}${icon('send', 46, '#fff', 2)}<span style="flex:1"></span>${icon('bookmark', 46, '#fff', 2)}`);
    this.dots = D(sc, 'pdots', Array(10).fill('<i></i>').join('')).querySelectorAll('i');
    D(sc, 'pcap', '<b>gabriel_km_1</b> 7 hábitos de produtividade pra criadores ✨ Salva esse e manda pro seu amigo criador.');
    this.rv = B(r, 540, 1262, 470, 96, 'pill-big', `${icon('pen', 38, '#FFC93C', 2.4)}<span>SÓ REVISAR</span>`, 'background:#121a33');
    this.st = B(r, 540, 760, 800, 180, 'stamp green', 'REVISA E POSTA', 'font-size:90px');
    this.swipes = [W(69) + .2, W(71) + .15];
    this.swipes.forEach(x => sfx(x, 'swipe', .5));
    sfx(W(71) - .05, 'pop', .7);
    sfx(W(73) - .03, 'stamp', 1); shake(W(73), 14); sfx(W(73) + .25, 'ding', .55);
  },
  update(t) {
    A(this.ph, t, this.start, { from: .8, dy: 260, rx0: 30, ease: E.out, d: .55, ry: Math.sin(t * 1.3) * 5, y: Math.sin(t * 1.8) * 8 });
    let pos = 0; this.swipes.forEach(x => { pos += E.io(P(t, x, .3)); });
    this.track.style.transform = `translateX(${(-pos * 496).toFixed(1)}px)`;
    const cur = Math.round(pos); this.dots.forEach((d, i) => d.style.background = i === cur ? '#4C8DFF' : '#555');
    A(this.rv, t, W(71) - .08, { from: .5, dy: 30 });
    stampIn(this.st, t, W(73) - .1, { r: -6 });
  }
});

/* ---------- 9. E AGORA ELA FAZ VÍDEO TAMBÉM (capítulo 3) ---------- */
scene({
  start: W(74) - .08, end: W(80) - .06, cut: true, mood: [.4, .9, 1, .5, .2],
  build(r) {
    this.a = R(r, 450, 'hl-small', 'E agora ela', 'font-size:110px;letter-spacing:-2px;text-transform:none');
    this.pb = B(r, 540, 735, 250, 250, '', `<div style="width:250px;height:250px;border-radius:50%;background:linear-gradient(135deg,#FF5A36,#FF2E8A);display:flex;align-items:center;justify-content:center;box-shadow:0 30px 80px rgba(255,60,90,.5)"><div style="margin-left:18px">${icon('play', 120, '#fff', 2)}</div></div>`);
    const gl = R(r, 900, 'anton', glitchWord('FAZ VÍDEO', 'grad-r'), 'font-size:230px;');
    this.b = gl; this.glC = gl.querySelectorAll('.gl')[0]; this.glM = gl.querySelectorAll('.gl')[1];
    this.c = R(r, 1140, 'serif grad', 'também', 'font-size:140px;line-height:1.1');
    sfx(this.start + .02, 'riser', .6);
    sfx(W(77) - .08, 'pop', .9);
    sfx(W(78) - .02, 'boom', .95); sfx(W(78), 'glitch', .7); shake(W(78), 16); flash(W(78), .3);
    sfx(W(79), 'whoosh', .5);
  },
  update(t) {
    A(this.a, t, W(75) - .08, { dy: 50, from: .8, ease: E.out });
    A(this.pb, t, W(77) - .12, { from: 0, d: .4, r0: -90, r: 0, s: 1 + .04 * Math.sin(t * 8) });
    stampIn(this.b, t, W(78) - .08, { r: 0, from: 1.9, d: .2 });
    const g = t > W(78) - .1 ? Math.exp(-(t - W(78) + .1) * 5) : 0;
    const j = Math.sin(t * 97) * 12 * g;
    this.glC.style.transform = `translate(${(-16 * g + j).toFixed(1)}px,0)`; this.glC.style.opacity = g > .02 ? .9 : 0;
    this.glM.style.transform = `translate(${(16 * g - j).toFixed(1)}px,0)`; this.glM.style.opacity = g > .02 ? .9 : 0;
    A(this.c, t, W(79) - .05, { dy: 40, from: .85, ease: E.out });
  }
});

/* ---------- 10. MANDA FOTOS → DEVOLVE VÍDEO VERTICAL COM MÚSICA ---------- */
scene({
  start: W(80) - .06, end: W(92) - .05, mood: [.6, .9, .5, .8, .3],
  build(r) {
    this.lab = R(r, 350, 'kicker', 'FOTOS  →  VÍDEO');
    const pals = [PAL.gold, PAL.teal, PAL.sunset];
    this.photos = pals.map((p, i) => {
      const w = B(r, 230 + i * 310, 720, 270, 340, 'thumb', '', 'border-radius:28px');
      canvasEl(w, landscape(270, 340, p, 70 + i), 'display:block');
      D(w, 'abs', `FOTO ${i + 1}`, 'left:16px;top:14px;font:800 20px JetBrains Mono;letter-spacing:2px;color:#fff;background:rgba(0,0,0,.5);padding:6px 12px;border-radius:10px');
      return w;
    });
    const pn = this.pn = B(r, 540, 860, 470, 900, 'phone');
    const sc = D(pn, 'screen');
    this.fr = pals.map((p, i) => canvasEl(sc, landscape(434, 864, p, 80 + i), 'position:absolute;left:0;top:0;width:434px;height:864px'));
    D(pn, 'notch');
    const bars = D(sc, 'abs', '', 'left:22px;right:22px;top:76px;height:8px;display:flex;gap:8px;z-index:3');
    this.bars = [0, 1, 2].map(() => D(bars, '', '<i style="display:block;height:8px;width:0;background:#fff;border-radius:4px"></i>', 'flex:1;height:8px;border-radius:4px;background:rgba(255,255,255,.35);overflow:hidden').firstChild);
    this.ov = D(sc, 'abs', `<div class="vo1" style="display:inline-block;background:${BRAND[0]};color:#fff;font-family:Anton;font-size:66px;padding:6px 18px;line-height:1">SUA MARCA</div><br><div class="vo2" style="display:inline-block;background:${BRAND[1]};color:${BRAND[2]};font-family:Anton;font-size:66px;padding:6px 18px;line-height:1;margin-top:10px">EM VÍDEO</div>`, 'left:28px;top:520px;z-index:3');
    this.vo = [this.ov.querySelector('.vo1'), this.ov.querySelector('.vo2')];
    const eq = D(sc, 'abs', '', 'left:28px;right:28px;bottom:44px;height:80px;display:flex;align-items:flex-end;gap:9px;z-index:3');
    this.eq = Array.from({ length: 14 }, () => D(eq, '', '', 'flex:1;border-radius:6px;background:rgba(255,255,255,.9);height:10px'));
    this.vb = B(r, 905, 520, 230, 96, 'chip', `${icon('chev', 34, '#fff', 3)}9:16`, 'justify-content:center;font:800 40px JetBrains Mono;background:#2f7bff;box-shadow:0 20px 40px rgba(47,123,255,.45)');
    this.mu = B(r, 175, 1150, 290, 96, 'chip', `${icon('note', 40, '#FFC93C', 2.4)}MÚSICA`, 'justify-content:center;font-size:34px');
    const ncol = ['#FFC93C', '#FF7AC2', '#7FB0FF'];
    this.notes = Array.from({ length: 7 }, (_, i) => ({ e: B(r, i % 2 ? 830 : 250, 1100, 64, 64, '', icon('note', 64, ncol[i % 3], 2.4)), d: i * .12, x: (i % 2 ? 1 : -1) * (20 + i * 14) }));
    // tempos
    this.tP = [W(81) - .08, W(81) + .12, W(83) - .02];
    this.tP.forEach(x => sfx(x, 'pop', .6));
    this.tFly = W(86) - .12;
    sfx(this.tFly - .05, 'whoosh', .8);
    sfx(W(88) - .02, 'boom', .8); shake(W(88), 10); flash(W(88), .2);
    sfx(W(89) - .02, 'stamp', .7);
    sfx(W(91) - .03, 'shimmer', .8); sfx(W(91) + .02, 'ding', .5);
  },
  update(t) {
    A(this.lab, t, this.start, { dy: 20, from: .9 });
    const fly = E.io(P(t, this.tFly, .45));
    this.photos.forEach((p, i) => {
      const k = A(p, t, this.tP[i], { from: .4, dy: 120, r0: (i - 1) * 20, r: (i - 1) * 7, d: .4 });
      if (fly > 0) tf(p, { x: (540 - (230 + i * 310)) * fly, y: 140 * fly, r: (i - 1) * 7 * (1 - fly), s: mix(1, .35, fly), op: 1 - fly });
    });
    A(this.pn, t, this.tFly + .1, { from: .55, dy: 160, ease: E.out, d: .5, ry: Math.sin(t * 1.3) * 4 });
    // o vídeo "toca": troca de foto a cada ~0,75 s com zoom lento
    const pt = Math.max(0, t - this.tFly - .3), seg = .75, idx = Math.min(2, Math.floor(pt / seg));
    this.fr.forEach((c, i) => {
      const loc = pt - i * seg;
      const op = i < idx ? 1 : i === idx ? (i === 0 ? 1 : clamp(loc / .15)) : 0;
      tf(c, { s: 1.05 + .12 * clamp(loc / 1.5), x: (i % 2 ? -1 : 1) * 14 * clamp(loc / 1.5), op });
      c.style.zIndex = String(i);
    });
    this.bars.forEach((b, i) => { b.style.width = (100 * clamp((pt - i * seg) / seg)).toFixed(1) + '%'; });
    this.vo.forEach((v, i) => A(v, t, this.tFly + .45 + i * .12, { dx: -80, from: 1, d: .35, ease: E.out }));
    const mk = P(t, W(91) - .1, .3);
    this.eq.forEach((e, i) => { e.style.height = (10 + 62 * mk * Math.abs(Math.sin(t * (5 + i * .43) + i * 1.7))).toFixed(0) + 'px'; });
    A(this.vb, t, W(89) - .08, { from: .3, d: .35, r0: -20 });
    A(this.mu, t, W(91) - .1, { from: .4, dx: -40 });
    this.notes.forEach(n => {
      const k = P(t, W(91) - .05 + n.d, 1.1);
      tf(n.e, { x: n.x * k + Math.sin((t + n.d) * 6) * 14, y: -330 * E.out(k), s: mix(.4, 1, E.out(k)), r: Math.sin(t * 5 + n.d) * 15, op: k > 0 ? 1 - k * k : 0 });
    });
  }
});

/* ---------- 11. 3 PASSOS: ENTRAR · LOGIN · COLAR O LINK (capítulo 4) ---------- */
scene({
  start: W(92) - .05, end: W(109) - .05, cut: true, mood: [1, .6, .4, .6, .5],
  build(r) {
    this.ti = R(r, 330, 'title3', '<span class="anton" style="font-size:160px">3 PASSOS</span><span class="serif grad" style="font-size:120px">simples</span>');
    this.simp = this.ti.querySelector('.serif');
    const X = [240, 540, 840], L = ['ENTRAR', 'LOGIN', 'COLAR LINK'];
    this.ln = [B(r, 390, 575, 190, 8, 'line', '<i></i>').firstChild, B(r, 690, 575, 190, 8, 'line', '<i></i>').firstChild];
    this.nd = X.map((x, i) => B(r, x, 575, 100, 100, 'node', `<span>0${i + 1}</span>`));
    this.nl = X.map((x, i) => B(r, x, 655, 280, 40, 'nlab', L[i]));
    this.pn = [];
    // passo 1: abrir o Pomelli
    const p1 = B(r, 540, 980, 940, 560, 'card'); this.pn.push(p1);
    D(p1, 'win-h', `<span class="d" style="background:#FF5F57"></span><span class="d" style="background:#FEBC2E"></span><span class="d" style="background:#28C840"></span><div class="url">${icon('lock', 28, '#8fe3b0', 2.4)}<span class="u"></span></div>`);
    this.url = p1.querySelector('.u');
    D(p1, 'abs', `<div class="pname" style="font-size:150px;letter-spacing:-5px">${pomelliWord()}</div><div style="text-align:center;font-size:34px;color:#9AA6D6;margin-top:10px;font-weight:700;display:flex;justify-content:center;gap:12px;align-items:center">${icon('flask', 34, '#FFD25A', 2.4)}Google Labs</div>`, 'left:0;top:140px;width:940px');
    this.b1 = D(p1, 'abs btn', 'Começar', 'left:320px;top:420px;width:300px;height:92px;background:linear-gradient(90deg,#FF9F4A,#F2589E);color:#fff');
    this.cur1 = cursor(p1);
    // passo 2: login com a conta Google
    const p2 = B(r, 540, 980, 940, 560, 'card'); this.pn.push(p2);
    D(p2, 'abs', '<div style="font-weight:800;font-size:56px;letter-spacing:-1px">Fazer login</div><div style="font-size:30px;color:#9AA6D6;margin-top:8px;font-weight:600">Use a sua conta Google</div>', 'left:56px;top:56px');
    const acc = D(p2, 'abs', '', 'left:56px;top:240px;width:828px;height:150px;border-radius:32px;background:rgba(0,0,0,.3);border:2px solid rgba(255,255,255,.12);display:flex;align-items:center;gap:26px;padding:0 30px');
    acc.innerHTML = `<span class="avatar" style="width:92px;height:92px;font-size:40px">G</span><span style="flex:1"><div style="font-weight:800;font-size:38px">Sua conta</div><div style="font-size:28px;color:#9AA6D6;font-family:JetBrains Mono">voce@gmail.com</div></span><div class="sw-track"><div class="sw-knob"></div></div>`;
    this.trk2 = acc.querySelector('.sw-track'); this.knob2 = acc.querySelector('.sw-knob');
    this.free = D(p2, 'abs', 'GRÁTIS', 'left:56px;top:430px;padding:12px 26px;border-radius:14px;background:#18B26B;font:800 30px JetBrains Mono;letter-spacing:3px');
    // passo 3: colar o link do site
    const p3 = B(r, 540, 980, 940, 560, 'card'); this.pn.push(p3);
    D(p3, 'abs kicker', 'LINK DO SEU SITE', 'left:56px;top:56px');
    this.inp = D(p3, 'abs prompt', `${icon('link', 40, '#9fc0ff', 2.4)}<div class="ptxt" style="font-size:40px"><span class="tx"></span></div>`, 'left:56px;top:120px;width:828px;height:120px');
    this.tx3 = this.inp.querySelector('.tx');
    this.b3 = D(p3, 'abs btn', `${SPARK_GRAD(40, 'sg9')}<span style="margin-left:14px">Criar DNA da marca</span>`, 'left:56px;top:300px;width:828px;height:110px;background:linear-gradient(90deg,#4C8DFF,#9B7BFF);color:#fff');
    this.cur3 = cursor(p3);
    // tempos
    this.s1 = W(94) - .12; this.s2 = W(97) - .1; this.s3 = W(104) - .05; this.s4 = WE(108) + .12;
    this.c1 = WE(96) - .12; this.tPaste = W(105) + .08; this.tGo = W(108) - .02;
    sfx(this.start + .15, 'whoosh', .6);
    [this.s1, this.s2, this.s3].forEach(x => sfx(x - .12, 'whoosh', .7));
    for (let i = 0; i < 7; i++) sfx(this.s1 + .1 + i * .05, 'key', .3);
    sfx(this.c1, 'click', .9);
    sfx(W(103), 'click', .9); sfx(W(103) + .04, 'ding', .45);
    sfx(this.tPaste, 'click', .8); sfx(this.tPaste + .03, 'pop', .6);
    sfx(this.tGo, 'click', 1); sfx(this.s4, 'ding', .8);
  },
  update(t) {
    A(this.ti, t, this.start + .05, { from: .7, dy: 40, ease: E.back });
    A(this.simp, t, this.start + .35, { from: .4, d: .4 });
    const st = [this.s1, this.s2, this.s3, this.s4];
    this.nd.forEach((n, i) => {
      const active = t >= st[i] && t < st[i + 1], done = t >= st[i + 1];
      A(n, t, this.start + .2 + i * .08, { from: 0, d: .4, s: active ? 1 + .06 * Math.sin(t * 8) : 1 });
      n.style.background = done ? '#2BD99F' : active ? '#2f7bff' : 'rgba(255,255,255,.1)';
      n.style.boxShadow = active ? '0 0 0 10px rgba(47,123,255,.25),0 0 40px rgba(47,123,255,.6)' : 'none';
      n.innerHTML = done ? icon('check', 50, '#06281b', 3.4) : `<span>0${i + 1}</span>`;
      A(this.nl[i], t, this.start + .3 + i * .08, { dy: 20 });
      this.nl[i].style.color = active ? '#fff' : done ? '#2BD99F' : '#9AA6D6';
    });
    this.ln[0].style.width = (100 * E.io(P(t, st[1] - .2, .3))) + '%';
    this.ln[1].style.width = (100 * E.io(P(t, st[2] - .2, .3))) + '%';
    this.pn.forEach((p, i) => {
      const tin = i === 0 ? Math.min(st[0], this.start + .25) : st[i], tout = i < 2 ? st[i + 1] : 1e9;
      const ki = E.out(P(t, tin, .4)), ko = E.in(P(t, tout - .05, .3));
      tf(p, { x: 520 * (1 - ki) - 520 * ko, op: clamp(P(t, tin, .15)) * (1 - ko), ry: -18 * (1 - ki) + 18 * ko, s: mix(.92, 1, ki) });
    });
    // passo 1
    const u = 'pomelli'; this.url.textContent = u.slice(0, Math.round(u.length * P(t, this.s1 + .1, .35)));
    moveCursor(this.cur1, t, [[this.s1 + .2, 760, 520], [this.c1 - .05, 480, 466]], [this.c1], [this.s1 + .15, 1e9]);
    this.b1.style.transform = `scale(${t > this.c1 - .04 && t < this.c1 + .14 ? .93 : 1})`;
    // passo 2
    const on = E.back(P(t, W(103), .3));
    this.knob2.style.transform = `translateX(${(on * 66).toFixed(1)}px)`; this.trk2.style.background = on > .5 ? '#2BD99F' : 'rgba(255,255,255,.18)';
    A(this.free, t, W(103) + .05, { from: .5, d: .4 });
    // passo 3
    const pasted = t >= this.tPaste;
    this.tx3.innerHTML = pasted ? URL1 : '<span class="ph">https://</span>';
    const gl = pasted ? Math.exp(-(t - this.tPaste) * 4) : 0;
    this.inp.style.boxShadow = gl > .02 ? `0 0 0 ${(3 + gl * 6).toFixed(1)}px rgba(91,155,255,${(.4 + gl * .5).toFixed(2)})` : 'none';
    moveCursor(this.cur3, t, [[this.s3 + .15, 760, 420], [this.tPaste - .05, 520, 180], [this.tGo - .05, 600, 356]], [this.tPaste, this.tGo], [this.s3 + .1, 1e9]);
    this.b3.style.transform = `scale(${t > this.tGo - .04 && t < this.tGo + .14 ? .95 : 1})`;
    this.b3.style.boxShadow = t >= this.tGo ? '0 0 0 4px #2BD99F,0 0 50px rgba(43,217,159,.45)' : 'none';
  }
});

/* ---------- 12. SÓ UM DETALHE: POR ENQUANTO, SÓ EM INGLÊS ---------- */
scene({
  start: W(109) - .05, end: W(118) - .38, mood: [.4, .4, .7, 1, .2],
  build(r) {
    this.ic = B(r, 540, 420, 150, 150, '', `<div style="width:150px;height:150px;border-radius:40px;background:#FF9F1C;display:flex;align-items:center;justify-content:center;box-shadow:0 20px 60px rgba(255,159,28,.45)">${icon('alert', 92, '#1d1200', 2.6)}</div>`);
    this.lab = R(r, 530, 'hl-small', 'Só um detalhe', 'font-size:100px;text-transform:none;letter-spacing:-2px');
    const cd = this.cd = B(r, 540, 870, 900, 400, 'card');
    D(cd, 'abs kicker', 'IDIOMA', 'left:44px;top:36px');
    this.en = D(cd, 'lang', `<span class="lc" style="background:#2f7bff">EN</span><span style="flex:1">English</span><span class="chk" style="width:60px;height:60px">${icon('check', 38, '#06281b', 3.4)}</span>`, 'top:100px;background:rgba(43,217,159,.12);box-shadow:inset 0 0 0 3px rgba(43,217,159,.6)');
    this.pt = D(cd, 'lang', `<span class="lc" style="background:rgba(255,255,255,.12)">PT</span><span style="flex:1">Português</span><span style="font:700 26px JetBrains Mono;color:#9AA6D6;display:flex;align-items:center;gap:10px;letter-spacing:2px">${icon('lock', 30, '#9AA6D6', 2.4)}AINDA NÃO</span>`, 'top:240px;background:rgba(255,255,255,.04);color:#8E98C2');
    this.st = B(r, 540, 1200, 720, 160, 'stamp amber', 'SÓ EM INGLÊS', 'font-size:92px');
    sfx(this.start + .05, 'thud', .6); sfx(W(111) - .15, 'whoosh', .6);
    sfx(W(113) - .05, 'click', .7); sfx(W(115) - .05, 'glitch', .4);
    sfx(W(117) - .03, 'stamp', 1); shake(W(117), 14);
  },
  update(t) {
    A(this.ic, t, this.start, { from: .3, d: .4, r0: -25 });
    tf(this.ic.firstChild, { r: Math.sin(t * 9) * 4 * Math.exp(-Math.max(0, t - this.start) * 2) });
    A(this.lab, t, this.start + .08, { dy: 40, from: .85, ease: E.out });
    A(this.cd, t, W(111) - .1, { dy: 120, from: .92, ease: E.out });
    A(this.en, t, W(113) - .05, { dx: -60, from: .95, ease: E.out });
    A(this.pt, t, W(115) - .05, { dx: -60, from: .95, ease: E.out });
    stampIn(this.st, t, W(117) - .1, { r: -5 });
  }
});

/* ---------- 13. CTA: PASSO A PASSO NA BIO + SEGUIR + IA DO JEITO CERTO ---------- */
scene({
  start: W(118) - .38, end: DUR + 1, last: true, mood: [1, .9, .3, .4, .4],
  build(r) {
    const gd = this.gd = B(r, 540, 830, 820, 700, 'card');
    D(gd, 'abs', `<div style="display:flex;align-items:center;gap:22px">${icon('doc', 76, '#9fc0ff', 2)}<div><div class="kicker" style="font-size:22px">GUIA GRATUITO</div><div style="font-weight:800;font-size:54px;letter-spacing:-1.5px;line-height:1.05">Passo a passo<br>completo</div></div></div>`, 'left:56px;top:56px');
    const items = ['Entrar no Pomelli', 'Criar o DNA da marca', 'Gerar a campanha', 'Vídeo com as suas fotos', 'Revisar e postar'];
    this.gl = items.map((x, i) => D(gd, 'abs guide-li', `<span class="gbox"></span>${x}`, `left:56px;top:${280 + i * 78}px`));
    const bio = this.bio = B(r, 540, 780, 920, 560, 'card');
    D(bio, 'abs ring', '<span class="avatar" style="width:170px;height:170px;font-size:76px;border:6px solid #12152a">G</span>', 'left:50px;top:50px');
    D(bio, 'abs', '<div style="font-weight:800;font-size:54px;letter-spacing:-1px">@gabriel_km_1</div><div style="font-size:32px;color:#9AA6D6;font-weight:600;margin-top:6px">IA pra criadores de conteúdo</div>', 'left:270px;top:78px');
    this.lk = D(bio, 'abs', `${icon('link', 38, '#9fc0ff', 2.4)}<span>Passo a passo completo</span>`, 'left:50px;top:270px;height:84px;padding:0 30px;border-radius:24px;display:flex;align-items:center;gap:16px;background:rgba(76,141,255,.16);color:#cfe0ff;font-weight:700;font-size:34px');
    this.fb = D(bio, 'abs follow', '<span class="fl">Seguir</span>', 'left:50px;top:392px;width:470px;height:110px;background:#2f7bff');
    D(bio, 'abs follow', 'Mensagem', 'left:544px;top:392px;width:326px;height:110px;background:rgba(255,255,255,.1)');
    this.fl = this.fb.querySelector('.fl');
    this.plus = D(bio, 'abs', '+1', 'left:240px;top:330px;font-family:Anton;font-size:80px;color:#2BD99F');
    this.cur = cursor(bio);
    this.t1 = R(r, 960, 'anton', 'IA DO', 'font-size:190px;color:#fff');
    this.t2 = R(r, 1135, 'anton grad', 'JEITO CERTO', 'font-size:190px');
    this.sig = R(r, 1345, 'mono', '<span style="color:#7FB0FF;font-weight:800">IA VIRAL</span>  ·  @gabriel_km_1', 'font-size:32px;letter-spacing:3px;color:#9AA6D6');
    sfx(this.start - .25, 'whoosh', 1); sfx(this.start - .02, 'boom', .55); flash(this.start, .25);
    this.gl.forEach((_, i) => sfx(W(120) + i * .15, 'tick', .55));
    sfx(W(124) - .2, 'whoosh', .8);
    sfx(W(127) + .05, 'click', .8);
    sfx(W(129) + .05, 'click', 1); sfx(W(129) + .08, 'ding', .7);
    sfx(W(132) - .15, 'whoosh', .7);
    sfx(W(134) - .05, 'stamp', .8); shake(W(134), 10);
    sfx(W(135) + .1, 'boom', .6); sfx(WE(135) - .1, 'shimmer', .6);
  },
  update(t) {
    A(this.gd, t, this.start, { from: .85, dy: 80, ease: E.out, out: W(124) - .25, oy: -200, os: .7 });
    this.gl.forEach((g, i) => {
      const k = t >= W(120) + i * .15; const bx = g.querySelector('.gbox');
      bx.style.background = k ? '#2BD99F' : 'transparent'; bx.style.borderColor = k ? '#2BD99F' : 'rgba(255,255,255,.35)';
      bx.innerHTML = k ? icon('check', 34, '#06281b', 3.6) : '';
    });
    const up = E.io(P(t, W(132) - .1, .5));
    A(this.bio, t, W(124) - .15, { from: .85, dy: 120, ease: E.out, y: -140 * up, s: mix(1, .78, up) });
    const lp = t >= W(127) ? .5 + .5 * Math.sin((t - W(127)) * 10) : 0;
    this.lk.style.boxShadow = t >= W(127) ? `0 0 0 ${4 + lp * 6}px rgba(91,155,255,${.6 - lp * .3}),0 0 40px rgba(91,155,255,.5)` : 'none';
    const fol = t >= W(129) + .05;
    this.fb.style.background = fol ? 'rgba(255,255,255,.14)' : '#2f7bff';
    this.fl.innerHTML = fol ? `<span style="display:flex;align-items:center;gap:12px">Seguindo ${icon('check', 40, '#2BD99F', 3.2)}</span>` : 'Seguir';
    this.fb.style.transform = `scale(${t > W(129) && t < W(129) + .14 ? .95 : 1})`;
    const pk = P(t, W(129) + .05, .8);
    tf(this.plus, { y: -90 * E.out(pk), op: pk > 0 ? 1 - pk : 0, s: mix(.6, 1.1, E.out(pk)) });
    moveCursor(this.cur, t, [[W(124) + .2, 820, 520], [W(127), 400, 316], [W(128) + .05, 300, 448]], [W(127) + .05, W(129) + .05], [W(124) + .15, W(132) - .1]);
    A(this.t1, t, W(132) - .05, { dy: 60, from: .8, ease: E.out });
    stampIn(this.t2, t, W(134) - .1, { r: 0, from: 1.7, d: .22 });
    A(this.sig, t, WE(135) - .1, { dy: 20, from: .95 });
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
