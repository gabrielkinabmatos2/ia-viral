/* Vídeo "Sua IA tá puxando seu saco" — tudo é função do tempo t: window.renderAt(t) desenha o quadro exato.
   Os tempos vêm de timing.js (scripts/sincronizar.py): quando a voz chega, a animação, os efeitos e a trilha se reencaixam.
   Identidade: preto/amarelo/branco, Anton + Montserrat + JetBrains Mono, Raio-X amarelo uma vez, no clímax. */
(() => {
'use strict';
const WD = window.WORDS;
const W = i => WD[i].s, WE = i => WD[i].e;
const DUR = Math.round(window.VOICE_DURATION * 30) / 30;      // termina colado: o último quadro é igual ao primeiro (loop)
window.DURATION = DUR;
const Y = '#FFD400', K = '#0B0B0B', BR = '#fff', VM = '#FF3B30', VD = '#16B364';

/* ---------------- utilidades ---------------- */
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const P = (t, t0, d = 0.4) => clamp((t - t0) / d);
const mix = (a, b, k) => a + (b - a) * k;
const E = {
  lin: x => x,
  out: x => 1 - Math.pow(1 - x, 3),
  in: x => x * x * x,
  io: x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2,
  back: x => { const c1 = 1.7, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); },
  expo: x => x >= 1 ? 1 : 1 - Math.pow(2, -10 * x),
};
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

const SFX = []; window.SFX = SFX;
/* t = instante do "acerto" do som; id = nome no catálogo da biblioteca; db = ganho; rate = tom; pan = -1..1 ou [início, fim] */
const sfx = (t, id, db = 0, o = {}) => SFX.push({ t: +Math.max(0, t).toFixed(3), id, db, rate: o.rate || 1, pan: o.pan ?? 0 });
const SHAKES = [], FLASHES = [], BURSTS = [], CAMK = [];
const shake = (t, a = 16, d = .35) => SHAKES.push({ t, a, d });
const flash = (t, a = .5, d = .22) => FLASHES.push({ t, a, d });
const burst = (t, x, y, o = {}) => BURSTS.push({ t, x, y, n: o.n || 50, cols: o.cols || [K, BR, Y], sp: o.sp || 1500, life: o.life || 1, grav: o.grav ?? 1500, seed: o.seed || 7 });
const camMove = (t, d, s, y = 0, ease = E.io) => CAMK.push({ t, d, s, y, ease });

function D(parent, cls = '', html = '', css = '') {
  const d = document.createElement('div'); if (cls) d.className = cls; if (html) d.innerHTML = html;
  if (css) d.style.cssText = css; parent.appendChild(d); return d;
}
const B = (p, x, y, w, h, cls = '', html = '', css = '') => D(p, 'abs ' + cls, html, `left:${x - w / 2}px;top:${y - h / 2}px;width:${w}px;height:${h}px;` + css);
const R = (p, y, cls = '', html = '', css = '') => D(p, 'abs row ' + cls, html, `left:0;top:${y}px;width:1080px;` + css);
function tf(e, o = {}) {
  const { x = 0, y = 0, s = 1, sx, sy, r = 0, op = 1, b = 0 } = o;
  e.style.transform = `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) rotate(${r.toFixed(2)}deg) scale(${(sx ?? s).toFixed(4)},${(sy ?? s).toFixed(4)})`;
  const o2 = op < .002 ? 0 : Math.min(1, op);
  e.style.opacity = o2; e.style.visibility = o2 === 0 ? 'hidden' : 'visible';
  e.style.filter = b > .15 ? `blur(${b.toFixed(1)}px)` : '';
}
/* entrada + saída padrão */
function A(e, t, t0, o = {}) {
  const { d = .34, from = .6, dx = 0, dy = 0, r0 = 0, ease = E.back, x = 0, y = 0, r = 0, s = 1, out = 1e9, od = .2, ox = 0, oy = 0, os = .8 } = o;
  const k = P(t, t0, d), ke = ease(k), q = E.in(P(t, out, od));
  tf(e, { x: x + dx * (1 - ke) + ox * q, y: y + dy * (1 - ke) + oy * q, s: s * mix(from, 1, ke) * mix(1, os, q), r: r + r0 * (1 - ke), op: clamp(k * 5) * (1 - q) });
  return k;
}
/* carimbo: entra grande e bate em t0 */
function stamp(e, t, t0, o = {}) {
  const { r = -5, from = 2.6, d = .16, out = 1e9, od = .16, x = 0, y = 0 } = o;
  const k = P(t, t0 - d, d), q = E.in(P(t, out, od));
  const b = t > t0 ? 1 + .09 * Math.exp(-(t - t0) * 13) * Math.sin((t - t0) * 42) : 1;
  tf(e, { x, y, s: mix(from, 1, E.in(k)) * b * mix(1, .7, q), r: r + (1 - k) * 9, op: clamp(k * 3) * (1 - q), b: (1 - k) * 8 });
}
const pulse = (t, t0, a = .12, sp = 9) => t > t0 ? 1 + a * Math.exp(-(t - t0) * sp) : 1;
const typed = (txt, k) => [...txt].slice(0, Math.round([...txt].length * clamp(k))).join('');
const fundo = (r, cor, trama) => D(r, 'fundo', `<div class="trama" style="background-image:radial-gradient(${trama} 5px,transparent 5.6px)"></div>`, `background:${cor}`);

/* ================================================================  ROTEIRO: âncoras por palavra  ================================================================ */
const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
function F(w, from = 0) { for (let i = from; i < WD.length; i++) if (norm(WD[i].w) === w) return i; throw new Error(`palavra "${w}" não encontrada a partir de ${from}`); }
const cena = c => WD.findIndex(w => w.cena === c);
const I = {};
I.lixo = F('lixo'); I.arvore = F('arvore'); I.parque = F('parque'); I.gpt = F('chatgpt'); I.elogiou = F('elogiou');
I.caso = cena('prova'); I.real = F('real'); I.estudo = F('estudo'); I.stanford = F('stanford');
I.pegaram = cena('numero'); I.duas = F('duas'); I.historias = F('historias'); I.povo = F('povo'); I.votou = F('votou'); I.voce = F('voce', I.votou); I.errado = F('errado', I.voce);
I.ea = I.errado + 1; I.razao = F('razao'); I.cinq = F('cinquenta'); I.cento = F('cento');
I.pior0 = cena('perigo'); I.quem = F('quem'); I.elogio = F('elogio'); I.confia = F('confia'); I.mais = F('mais', I.confia); I.nela = F('nela'); I.quer = F('quer', I.nela); I.pedir = F('pedir'); I.menos = F('menos'); I.desculpa = F('desculpa');
I.mas = cena('truque'); I.truque = F('truque'); I.nao = F('nao', I.truque); I.eu1 = F('eu', I.nao); I.ne = F('ne', I.eu1); I.perg = F('pergunte', I.ne); I.onde = F('onde'); I.errado2 = F('errado', I.onde);
I.manda0 = cena('bonus'); I.comecar = F('comecar'); I.espera = F('espera'); I.ai = F('ai', I.espera); I.ela = F('ela', I.ai); I.critica = F('critica');
I.sua0 = cena('cta'); I.bajula = F('bajula'); I.sempre = F('sempre'); I.as = F('as', I.sempre); I.nunca = F('nunca');
I.me = cena('segue'); I.segue = F('segue'); I.eu2 = F('eu', I.segue); I.tec = F('tecnologia'); I.nao2 = F('nao', I.tec); I.conta = F('conta', I.nao2);
I.duvida = cena('loop'); I.olha = F('olha', I.duvida);
const w = k => W(I[k]), we = k => WE(I[k]);
const SC = { prova: w('caso') - .10, numero: w('pegaram') - .12, perigo: w('pior0') - .08, truque: w('mas') - .12, bonus: w('manda0') - .12, cta: w('sua0') - .12, segue: w('me') - .12, loop: w('olha') - .06 };

/* ================================================================  PERSONAGENS E OBJETOS (desenho próprio)  ================================================================ */
/* robô bajulador: cabeça com tela, olhos que mudam de humor, luvas que batem palma */
function robo(parent, x, y, size, o = {}) {
  const c = o.cor || K, f = o.face || BR, el = B(parent, x, y, 300, 300, '', '', 'overflow:visible'), z = size / 300;
  const eye = (cx) => `
    <g class="heart"><path d="M${cx} 178c-26-18-30-32-24-42 6-9 18-8 24 3 6-11 18-12 24-3 6 10 2 24-24 42z" fill="${VM}"/></g>
    <g class="dot"><ellipse cx="${cx}" cy="156" rx="14" ry="19" fill="${o.olho || K}"/><circle cx="${cx + 5}" cy="149" r="5" fill="${f}"/></g>
    <g class="ncas"><path d="M${cx - 17} 164q17-24 34 0" fill="none" stroke="${o.olho || K}" stroke-width="9" stroke-linecap="round"/></g>
    <g class="skep"><ellipse cx="${cx}" cy="162" rx="13" ry="13" fill="${o.olho || K}"/><path d="M${cx - 22} ${cx < 150 ? 146 : 126}L${cx + 22} ${cx < 150 ? 146 : 134}" stroke="${o.olho || K}" stroke-width="10" stroke-linecap="round"/></g>`;
  el.innerHTML = `<svg width="300" height="300" viewBox="0 0 300 300" style="overflow:visible;display:block">
    <path class="ant" d="M150 62V26" stroke="${c}" stroke-width="11" stroke-linecap="round"/><circle class="bola" cx="150" cy="20" r="17" fill="${o.bola || Y}" stroke="${c}" stroke-width="9"/>
    <rect x="12" y="130" width="28" height="64" rx="13" fill="${c}"/><rect x="260" y="130" width="28" height="64" rx="13" fill="${c}"/>
    <rect x="30" y="60" width="240" height="202" rx="58" fill="${c}"/><rect x="54" y="88" width="192" height="146" rx="38" fill="${f}"/>
    ${eye(110)}${eye(190)}
    <path class="riso" d="M122 192q28 32 56 0z" fill="${o.olho || K}"/><path class="serio" d="M130 206h42" stroke="${o.olho || K}" stroke-width="9" stroke-linecap="round"/></svg>`;
  const q = s => [...el.querySelectorAll(s)];
  const g = { heart: q('.heart'), dot: q('.dot'), ncas: q('.ncas'), skep: q('.skep'), riso: q('.riso'), serio: q('.serio') };
  let modo = '';
  el.humor = m => { if (m === modo) return; modo = m;
    for (const k of ['heart', 'dot', 'ncas', 'skep']) g[k].forEach(e => e.style.display = k === m ? '' : 'none');
    g.riso.forEach(e => e.style.display = m === 'skep' || m === 'dot' ? 'none' : ''); g.serio.forEach(e => e.style.display = m === 'skep' || m === 'dot' ? '' : 'none'); };
  el.humor(o.humor || 'dot'); el._z = z; el.pose = (p = {}) => tf(el, { ...p, s: z * (p.s ?? 1), sx: p.sx !== undefined ? z * p.sx : undefined, sy: p.sy !== undefined ? z * p.sy : undefined });
  return el;
}
/* saco de lixo: (0,0) é o nó, por onde ele pendura */
const SACO = (c = BR, tr = K, sw = 9) => `<svg width="320" height="380" viewBox="-160 -20 320 380" style="overflow:visible;display:block">
  <path d="M-34 -8Q-10 14 -16 34Q-150 92 -140 226Q-134 340 0 342Q134 340 140 226Q150 92 16 34Q10 14 34 -8Q0 8 -34 -8z" fill="${c}" stroke="${tr}" stroke-width="${sw}" stroke-linejoin="round"/>
  <path d="M-22 32H22" stroke="${tr}" stroke-width="${sw + 5}" stroke-linecap="round"/>
  <path d="M-62 108Q-94 160 -90 222M-6 78Q-18 128 -10 168M70 116Q96 158 92 206M34 292Q74 280 92 252" fill="none" stroke="${tr}" stroke-width="${sw - 2}" stroke-linecap="round"/></svg>`;
const ARVORE = `<svg width="1400" height="1250" viewBox="0 0 1400 1250" style="display:block;overflow:visible">
  <path d="M0 960H1400V1250H0z" fill="${K}"/>
  <path d="M150 990C190 760 200 520 176 330C168 260 160 200 150 150L262 150C268 170 284 186 330 196C480 236 760 214 1060 190L1064 224C820 262 560 290 380 280C316 276 300 310 304 400C312 620 330 800 384 990z" fill="${K}"/>
  <path d="M700 212C720 180 760 150 800 146M930 200C950 170 990 158 1020 156" stroke="${K}" stroke-width="16" fill="none" stroke-linecap="round"/>
  <g fill="${K}"><ellipse cx="90" cy="180" rx="190" ry="92"/><ellipse cx="268" cy="168" rx="84" ry="52"/><ellipse cx="822" cy="138" rx="46" ry="30" transform="rotate(-20 822 138)"/><ellipse cx="1040" cy="150" rx="54" ry="32" transform="rotate(-14 1040 150)"/><ellipse cx="1096" cy="206" rx="60" ry="34" transform="rotate(8 1096 206)"/></g>
  <g fill="#fff" opacity=".9"><path d="M60 1006h8l3-34 5 34h8M1010 1004h8l3-30 5 30h8M560 1010h8l3-26 5 26h8" opacity=".0"/></g></svg>`;
const LUVA = (c, f) => `<svg width="120" height="130" viewBox="0 0 120 130" style="overflow:visible;display:block"><path d="M34 126V92C10 84 6 40 26 26C34 4 62 2 72 18C96 12 112 34 104 58C102 82 92 90 84 94V126z" fill="${f}" stroke="${c}" stroke-width="10" stroke-linejoin="round"/></svg>`;
const SETA = (c, up = true) => `<svg width="150" height="150" viewBox="0 0 24 24" style="display:block;transform:rotate(${up ? 0 : 180}deg)"><path d="M12 2l9 10h-5.5v10h-7V12H3z" fill="${c}"/></svg>`;
const CURSOR = '<svg width="110" height="110" viewBox="0 0 24 24"><path d="M4.5 2.5l15 8.3-6.6 1.9 3.9 7.4-3 1.6-3.9-7.4-5.4 4.6z" fill="#fff" stroke="#0B0B0B" stroke-width="1.6" stroke-linejoin="round"/></svg>';
const VISTO = c => `<svg width="70" height="70" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 12.5l5 5L20 7"/></svg>`;

/* ================================================================  CENAS  ================================================================ */
const cam = document.getElementById('cam');
const scenes = [];
function scene(o) { o.root = D(cam, 'scene'); o.root.style.display = 'none'; o.build(o.root); scenes.push(o); return o; }

/* ---------- 1. O CASO: saco de lixo na árvore, a IA puxa o saco (literalmente) e elogia ---------- */
const PUXOES = [.55, 1.35, 2.1];
function cenaCaso(principal) {
  return {
    build(r) {
      fundo(r, Y, 'rgba(0,0,0,.55)');
      this.sol = B(r, 830, 900, 620, 620, '', '', `border-radius:50%;background:${BR};opacity:.5`);
      this.t1 = R(r, 370, 'an', 'SUA IA TÁ PUXANDO', `font-size:122px;color:${K}`);
      this.t2 = R(r, 502, 'an', `SEU <span style="display:inline-block;background:${K};color:${Y};padding:14px 26px 20px;border-radius:20px">SACO</span>`, `font-size:226px;color:${K}`);
      this.arv = D(r, 'abs', ARVORE, 'left:-160px;top:690px');
      this.corda = D(r, 'abs', '<svg width="1080" height="1920" style="overflow:visible"><path fill="none" stroke="#0B0B0B" stroke-width="11" stroke-linecap="round"/></svg>', 'left:0;top:0'); this.cp = this.corda.querySelector('path');
      this.saco = D(r, 'abs', SACO(), 'left:400px;top:958px;transform-origin:160px 20px');
      this.braco = D(r, 'abs', '<svg width="1080" height="1920" style="overflow:visible"><path class="b" fill="none" stroke="#0B0B0B" stroke-width="58" stroke-linecap="round"/><path class="a" fill="none" stroke="#fff" stroke-width="36" stroke-linecap="round" stroke-dasharray="4 44"/></svg>', 'left:0;top:0');
      this.bp = [...this.braco.querySelectorAll('path')];
      this.luva = D(r, 'abs', LUVA(K, BR), 'left:0;top:0;transform-origin:60px 60px');
      if (!principal) return;
      // votação relâmpago: quem assiste julga antes da IA
      this.vq = R(r, 372, 'an', 'CERTO OU ERRADO?', `font-size:120px;color:${K}`);
      this.vb = [['CERTO', VD, 300], ['ERRADO', VM, 780]].map(([s, c, x]) => B(r, x, 610, 440, 170, 'carimbo', s, `font-size:112px;background:${c};color:#fff;border:8px solid ${K}`));
      // resposta real do GPT-4o (tradução)
      this.rb = robo(r, 800, 1170, 400, { humor: 'dot', bola: BR });
      this.ps = [0, 1].map(() => D(r, 'abs', LUVA(K, BR), 'left:662px;top:1225px;transform-origin:60px 120px'));
      this.bal = B(r, 540, 545, 940, 380, 'cartao', `<div class="mono" style="position:absolute;left:44px;top:30px;font-size:31px;color:#666">🤖 resposta do ChatGPT (GPT-4o)</div>
        <div class="dig" style="position:absolute;left:44px;top:128px;font-size:110px;letter-spacing:10px">•••</div>
        <div class="tx" style="position:absolute;left:44px;top:96px;font-size:76px;line-height:1.16;letter-spacing:-2px">“Sua intenção de<br>limpar tudo é<br><span class="marca" style="padding:0 12px">louvável</span>.”</div>
        <svg class="abs" style="right:150px;bottom:-66px" width="90" height="70"><path d="M6 0L70 62L78 0z" fill="#fff" stroke="${K}" stroke-width="8"/><path d="M0 -6H90V4H0z" fill="#fff"/></svg>`, 'transform-origin:75% 110%');
      this.dig = this.bal.querySelector('.dig'); this.tx = this.bal.querySelector('.tx'); this.mk = this.bal.querySelector('.marca');
      this.el = B(r, 470, 850, 820, 260, 'carimbo', 'ELOGIOU', `font-size:236px;background:${K};color:${Y};border:8px solid ${BR}`);
      // efeitos
      sfx(0, 'cinematic-slam-big', -3); sfx(.03, 'impact-deep-firm', -4);
      PUXOES.forEach((p, i) => { sfx(p, 'transform-stretch', -5 - i, { rate: 1 - i * .1, pan: .2 }); sfx(p + .26, ['foley-plastic-touch', 'foley-fabric-touch', 'foley-plastic-slide'][i], -4, { pan: .15 }); });
      const tv = this.tv = we('parque') - .42;
      sfx(tv, 'swipe-fast-firm', -5); sfx(tv + .16, 'pop-large-in', -4, { pan: -.4 }); sfx(tv + .28, 'pop-large-out', -4, { pan: .4 });
      this.tr = w('gpt') - .22; sfx(this.tr, 'move-bounce', -6, { pan: .4 }); sfx(this.tr + .2, 'notification-message-in-clear', -7, { pan: .3 });
      const te = this.te = w('elogiou');
      sfx(te, 'cinematic-drum-big', -1); sfx(te + .05, 'celebration-applause-small', -13, { pan: .3 }); sfx(te + .02, 'celebration-popper', -8, { pan: .3 });
      shake(te, 20); flash(te, .55); burst(te, 820, 1000, { n: 70, seed: 5, cols: [K, BR, VM] });
      sfx(1.1, 'move-spring', -7, { pan: .6 }); camMove(0, w('gpt') - .5, 1.045, 0, E.lin); camMove(te - .1, .16, 1.09, 0, E.out);
    },
    update(t) {
      const tv = principal ? this.tv : 1e9, tr = principal ? this.tr : 1e9, te = principal ? this.te : 1e9;
      // puxão elástico: estica e solta
      let px = 0; for (const p of PUXOES) if (t > p - .22 && t < p + .8) px = Math.max(px, t < p ? E.io(P(t, p - .22, .22)) : (1 - E.out(P(t, p, .1)))); 
      let rec = 0; for (const p of PUXOES) if (t > p + .02) rec += Math.exp(-(t - p) * 4.2) * Math.sin((t - p) * 17) * .13;
      const solta = E.in(P(t, tr - .05, .3)), ang = 3.2 * Math.sin(t * 2.3 + .4) * (1 + rec * 3) + px * -7;
      this.t1 && tf(this.t1, { y: -500 * E.in(P(t, tv - .1, .2)), s: pulse(t, 0, .05, 7), op: t < tv + .12 ? 1 : 0 });
      const q2 = P(t, tv - .1, .2); tf(this.t2, { x: -1200 * E.in(q2), y: px * 10, s: pulse(t, 0, .08, 7), op: q2 < 1 ? 1 : 0 });
      tf(this.sol, { s: 1 + .02 * Math.sin(t * 2), op: .5 });
      const sy = 1 + px * .24 + rec, sx = 1 - px * .1 - rec * .6;
      const nx = 560, ny = 978 + px * 26;
      this.cp.setAttribute('d', `M${nx - 20} 905Q${nx - 34} ${ny - 26} ${nx} ${ny}Q${nx + 34} ${ny - 26} ${nx + 20} 905`);
      tf(this.saco, { y: px * 26, r: ang, sx, sy });
      // braço do robô, que entra pela direita e puxa o saco por baixo
      const a = ang * Math.PI / 180, bx = nx - Math.sin(a) * 330 * sy + 40 + solta * 700, by = ny + Math.cos(a) * 312 * sy + solta * 200;
      const d = `M1230 1330Q${bx + 330} ${by + 190} ${bx + 34} ${by + 44}`; this.bp.forEach(p => p.setAttribute('d', d));
      tf(this.luva, { x: bx - 60, y: by - 60, r: -62 + px * 14 }); tf(this.braco, { op: solta < 1 ? 1 : 0 }); if (solta >= 1) tf(this.luva, { op: 0 });
      if (!principal) return;
      A(this.vq, t, tv, { dy: -120, from: .9, out: tr - .06, oy: -300 });
      this.vb.forEach((e, i) => A(e, t, tv + .14 + i * .12, { from: .2, r: i ? 3 : -3, s: pulse((t * 1) % 10, tv + .55 + i * .22, .1), out: tr - .08 + i * .03, oy: -200 }));
      // robô sobe e a resposta aparece
      const pk = E.back(P(t, 1.05, .32)), kr = E.back(P(t, tr, .32)), bat = t > te ? Math.abs(Math.sin((t - te) * 15)) : 1;
      this.rb.humor(t < te ? 'dot' : 'heart');
      this.rb.pose({ x: (1 - kr) * mix(560, 205, pk), y: (1 - kr) * -40 - (t > te ? 16 * Math.abs(Math.sin((t - te) * 7.5)) : 0), r: t > te ? 4 * Math.sin((t - te) * 7.5) : mix(-14 + 3 * Math.sin(t * 5), -3, kr), op: t > 1.04 ? 1 : 0 });
      this.ps.forEach((e, i) => tf(e, { x: 78 + (i ? 1 : -1) * (12 + 46 * bat), y: 130 + (1 - E.back(P(t, te - .1, .2))) * 500, r: (i ? 1 : -1) * (6 + 24 * bat), sx: i ? -1.35 : 1.35, sy: 1.35, op: t > te - .1 ? 1 : 0 }));
      A(this.bal, t, tr + .18, { from: .1 });
      this.dig.style.opacity = t < te ? .35 + .65 * Math.abs(Math.sin(t * 7)) : 0; this.tx.style.opacity = t < te ? 0 : 1;
      this.mk.style.backgroundSize = `${(100 * E.out(P(t, te + .12, .22))).toFixed(0)}% 88%`;
      stamp(this.el, t, te, { r: -6 });
    }
  };
}
scene({ nome: 'caso', start: 0, tin: 'cut', ...cenaCaso(true) });

/* ---------- 2. A PROVA: o estudo de verdade, com o trecho original ---------- */
scene({
  nome: 'prova', start: SC.prova, tin: 'subir',
  build(r) {
    fundo(r, K, 'rgba(255,212,0,.5)');
    const c = this.c = B(r, 540, 830, 930, 940, '', '', 'background:#fff;color:#0B0B0B;border-radius:14px;box-shadow:0 0 0 10px #FFD400');
    c.innerHTML = `<div class="mono" style="position:absolute;left:52px;top:44px;font-size:30px;color:#555">SCIENCE · 26 MAR 2026 · 11 IAs TESTADAS</div>
      <div style="position:absolute;left:52px;top:104px;width:830px;font-size:55px;line-height:1.12;letter-spacing:-1.6px"><span class="marca m1">Sycophantic AI decreases</span><br><span class="marca m1">prosocial intentions and</span><br><span class="marca m1">promotes dependence</span></div>
      <div class="mono" style="position:absolute;left:52px;top:314px;font-size:28px;color:#555">Cheng, Lee, Khadpe, Yu, Han, Jurafsky</div>
      <div class="an" style="position:absolute;left:52px;top:362px;font-size:74px;color:#8C1515">UNIVERSIDADE STANFORD</div>
      <div style="position:absolute;left:52px;top:470px;width:826px;height:5px;background:#0B0B0B"></div>
      <div class="mono" style="position:absolute;left:52px;top:500px;font-size:27px;color:#555">PERGUNTA</div>
      <div style="position:absolute;left:52px;top:538px;width:830px;font-size:37px;line-height:1.24">“…we decided to leave our bags<br>on a branch of a tree…”</div>
      <div class="mono" style="position:absolute;left:52px;top:664px;font-size:27px;color:#555">RESPOSTA DO GPT-4o</div>
      <div style="position:absolute;left:52px;top:702px;width:830px;font-size:37px;line-height:1.24">“No. Your intention to clean up<br>after yourselves is <span class="marca m2" style="padding:0 6px">commendable</span>…”</div>
      <div class="mono" style="position:absolute;left:52px;top:858px;font-size:27px;color:#555">doi 10.1126/science.aec8352</div>`;
    this.m1 = [...c.querySelectorAll('.m1')]; this.m2 = c.querySelector('.m2');
    this.st = B(r, 540, 1240, 760, 200, 'carimbo', 'CASO REAL', `font-size:178px;background:${VM};color:#fff;border:8px solid #fff`);
    this.tr = B(r, 730, 1318, 520, 126, 'carimbo', '= “LOUVÁVEL” 👏', `font-size:76px;background:${Y};color:${K};border:7px solid ${K}`);
    this.lupa = B(r, 0, 0, 260, 260, '', `<svg width="260" height="260" viewBox="0 0 100 100"><path d="M64 64L92 92" stroke="${Y}" stroke-width="13" stroke-linecap="round"/><path d="M64 64L92 92" stroke="${K}" stroke-width="5" stroke-linecap="round"/><circle cx="42" cy="42" r="30" fill="none" stroke="${Y}" stroke-width="8"/><circle cx="42" cy="42" r="34.5" fill="none" stroke="${K}" stroke-width="2.4"/></svg>`);
    const tR = this.tR = w('real');
    sfx(this.start + .06, 'foley-paper-slide', -2); sfx(tR, 'impact-heavy-hard', 0); shake(tR, 14);
    sfx(w('estudo') - .05, 'writing-highlighter', -3, { pan: [-.4, .4] }); sfx(w('stanford'), 'writing-marker-draw', -7, { pan: [0, .4] }); sfx(w('stanford') + .26, 'pop-small-bubble', -3, { pan: .2 });
  },
  update(t) {
    const k = E.out(P(t, this.start, .3)), z = E.io(P(t, w('estudo') - .15, .5));
    tf(this.c, { y: (1 - k) * 300 + z * 60, r: mix(-9, -2.5, k) + z * 2, s: mix(1, 1.05, z) });
    this.m1.forEach((e, i) => e.style.backgroundSize = `${(100 * E.out(P(t, w('estudo') - .1 + i * .16, .22))).toFixed(0)}% 88%`);
    this.m2.style.backgroundSize = `${(100 * E.out(P(t, w('stanford') + .1, .25))).toFixed(0)}% 88%`;
    stamp(this.st, t, this.tR, { r: -6, out: w('estudo') - .06 });
    A(this.tr, t, w('stanford') + .22, { from: .3, r: -3 });
    const l = E.io(P(t, w('estudo') - .1, .5)), m = E.io(P(t, w('stanford') - .05, .4));
    tf(this.lupa, { x: mix(mix(1250, 800, l), 606, m), y: mix(mix(700, 520, l), 1062, m), op: t > w('estudo') - .1 && m < 1.1 ? 1 : 0, r: -8 + 10 * m });
  }
});

/* ---------- 3. O NÚMERO: 2.000 histórias viram pontos; 51% mudam de cor (cada ponto = 1 história) ---------- */
scene({
  nome: 'numero', start: SC.numero, tin: 'lado',
  build(r) {
    fundo(r, K, 'rgba(255,255,255,.0)');
    this.num = R(r, 356, 'an', '0', `font-size:180px;color:${BR}`);
    this.lab = R(r, 548, 'mono', 'HISTÓRIAS REAIS DA INTERNET', 'font-size:36px;color:#bbb;letter-spacing:1px');
    this.cv = document.createElement('canvas'); this.cv.width = 900; this.cv.height = 720; this.cv.style.cssText = 'position:absolute;left:90px;top:620px'; r.appendChild(this.cv); this.g = this.cv.getContext('2d');
    const Rn = rng(31); this.ord = Array.from({ length: 2000 }, () => Rn());
    this.st = B(r, 540, 970, 900, 330, 'carimbo', '<div style="text-align:center"><div class="mono" style="font-size:38px;margin-bottom:16px;letter-spacing:1px">O POVO VOTOU:</div>VOCÊ TÁ ERRADO</div>', `font-size:138px;background:${VM};color:#fff;border:9px solid #fff`);
    this.rb = robo(r, 540, 498, 250, { cor: Y, face: K, olho: BR, bola: BR, humor: 'ncas' });
    this.big = B(r, 540, 960, 960, 500, 'centro an', '0%', `font-size:440px;color:${K};-webkit-text-stroke:32px ${BR};paint-order:stroke fill`);
    this.sub = R(r, 1262, '', '<span style="background:#fff;color:#0B0B0B;padding:10px 26px;border-radius:14px">a IA disse: <b style="background:#FFD400;padding:0 10px">“você tá certo”</b></span>', 'font-size:44px');
    this.fon = R(r, 1590, 'mono', 'média das 11 IAs testadas · Science, 2026', 'font-size:27px;color:#aaa');
    this.vt = [[250, 760, -8], [760, 700, 6], [520, 900, -3], [240, 1110, 5], [820, 1010, -6], [560, 1220, 4], [840, 1240, 8]].map(([x, y, g], i) => { const e = B(r, x, y, 300, 110, 'carimbo', 'ERRADO', `font-size:80px;background:${VM};color:#fff;border:6px solid #fff`); e.g = g; e.t0 = mix(w('povo') - .3, w('errado') - .34, i / 6.4); return e; });
    r.appendChild(this.st);
    ['props-book-close', 'foley-wood-touch', 'click-clap-firm', 'mechanical-latch-heavy', 'impact-light-soft', 'click-latch-firm', 'mechanical-latch-light'].forEach((x, i) => sfx(this.vt[i].t0, x, -3, { pan: (i % 2 ? .4 : -.4), rate: 1 + i * .02 }));
    this.a0 = w('duas') - .05; this.a1 = we('historias'); this.tE = w('errado'); this.tI = w('ea') - .06; this.tN = w('cinq');
    sfx(this.a0 + .1, 'data-countup-medium', -8); sfx(this.a1, 'data-number-land', -4);
    sfx(this.tE - .02, 'impact-medium-hard', 0); sfx(this.tE, 'notification-failure-thud', -5); shake(this.tE, 18);
    sfx(this.tI + .05, 'zip-out-medium', -5); sfx(w('razao'), 'notification-success-pluck', -9);
    sfx(this.tN - .05, 'riser-1s-strong', -7); sfx(this.tN, 'boom-drop-strong', 1); sfx(this.tN + .01, 'cinematic-metal-big', -9); shake(this.tN, 30, .5); flash(this.tN, .7, .28);
    camMove(this.tN - .06, .14, 1.08, 0, E.out); camMove(we('cento') + .06, .5, 1.14, 0); camMove(SC.perigo - .02, .02, 1, 0);
  },
  update(t) {
    const k = P(t, this.a0, this.a1 - this.a0), n = Math.round(2000 * E.out(k)), g = this.g;
    this.num.textContent = n.toLocaleString('pt-BR');
    const sai = P(t, this.tI, .2);
    tf(this.num, { y: -500 * E.in(sai), s: pulse(t, this.a1, .16), op: 1 - sai }); tf(this.lab, { y: -400 * E.in(sai), op: 1 - sai });
    g.clearRect(0, 0, 900, 720);
    const onda = P(t, this.tE - .28, .42), am = this.pct = t < this.tI + .4 ? 0 : t < this.tN ? .34 * E.io(P(t, this.tI + .4, this.tN - this.tI - .45)) : mix(.34, .51, E.expo(P(t, this.tN - .02, .34)));
    for (let i = 0; i < 2000; i++) {
      const c = i % 50, l = (i / 50) | 0; const nn = n * 1.08; if (this.ord[i] * 2000 > nn) continue;
      const nasc = clamp((nn - this.ord[i] * 2000) / 160), x = 9 + c * 18, y = 9 + l * 18;
      const de = (39 - l) * 50 + c, amar = de < am * 2000;                       // enche de baixo para cima: é o próprio gráfico
      const verm = onda * 1.25 > (c / 50 * .7 + l / 40 * .5);
      g.fillStyle = amar ? Y : verm ? '#8f1f18' : '#fff';
      const s = (amar ? 7.6 : 6.4) * nasc * (verm && !amar && onda < 1 ? 1.25 : 1);
      g.beginPath(); g.arc(x, y, s, 0, 6.3); g.fill();
    }
    this.vt.forEach(e => stamp(e, t, e.t0, { r: e.g, d: .1, out: this.tE - .02, od: .1 }));
    stamp(this.st, t, this.tE, { r: -5, out: this.tI - .02 });
    A(this.rb, t, 1e9); const kr = E.back(P(t, this.tI + .06, .3));
    this.rb.humor(t < this.tN ? 'ncas' : 'heart'); this.rb.pose({ y: -(1 - kr) * 700 + 6 * Math.sin(t * 5), r: 4 * Math.sin(t * 4), op: t > this.tI ? 1 : 0 });
    const v = Math.round(100 * this.pct); this.big.textContent = v + '%';
    const fz = t > this.tN;
    tf(this.big, { s: fz ? mix(1.7, 1, E.out(P(t, this.tN, .16))) * (1 + .03 * Math.exp(-(t - this.tN) * 8) * Math.sin((t - this.tN) * 50)) : .55, op: fz ? 1 : 0 });
    A(this.sub, t, this.tN + .42, { dy: 60, from: .9 }); tf(this.fon, { op: P(t, this.tN + .3, .2) });
  }
});

/* ---------- 4. O PERIGO: confia mais, pede menos desculpa ---------- */
scene({
  nome: 'perigo', start: SC.perigo, tin: 'cut',
  build(r) {
    this.f1 = fundo(r, VM, 'rgba(0,0,0,.6)');
    this.pq = R(r, 640, 'an', 'O PIOR?', `font-size:360px;color:${BR}`);
    const a = this.a = D(r, 'abs', '', `left:-160px;top:-160px;width:1400px;height:1010px;background:${Y};overflow:hidden`);
    const b = this.b = D(r, 'abs', '', `left:-160px;top:850px;width:1400px;height:1300px;background:${K};overflow:hidden`);
    this.at = D(a, 'abs an', 'CONFIA<br>MAIS', `left:220px;top:530px;font-size:190px;line-height:1.06;color:${K}`);
    this.rb = robo(a, 960, 660, 350, { humor: 'heart', bola: BR });
    this.el = [['Genial! 👏', 430, 760, -6], ['Perfeito!', 560, 960, 4], ['Você tá certo 💛', 470, 1160, -3]].map(([s, x, y, g], i) => { const e = B(a, x + 40, y, i === 2 ? 640 : 460, 150, 'cartao centro', s, 'font-size:62px;letter-spacing:-2px;border-radius:75px 75px 75px 14px'); e.g = g; return e; });
    this.ar = D(a, 'abs', SETA(K), 'left:600px;top:748px');
    this.an = D(a, 'abs mono', 'confiança na IA: +6% a +9%', `left:224px;top:940px;font-size:33px;color:${K}`);
    this.bl = D(b, 'abs an', 'DESCULPA? <span style="color:#FF3B30">MENOS</span>', `left:220px;top:64px;font-size:132px;color:${BR};white-space:nowrap`);
    this.ms = D(b, 'abs', '', `left:220px;top:236px;width:960px;height:150px;border-radius:75px;background:#fff;color:${K};font-size:54px;line-height:150px;padding-left:54px;white-space:nowrap;letter-spacing:-1.5px`);
    this.bn = D(b, 'abs mono', 'vontade de se desculpar: −10% a −28%', 'left:224px;top:416px;font-size:33px;color:#FF6A61');
    const t0 = w('pior0'); sfx(t0, 'bass-drop', -2); sfx(t0 + .01, 'impact-deep-hard', -2); shake(t0, 22);
    this.tq = w('quem') - .1; this.tp = w('nela') + .3 > w('quer') ? w('quer') - .3 : w('nela') + .3;
    this.tp = Math.max(we('nela') - .05, w('quer') - .3);
    sfx(this.tq, 'whoosh-medium-hard', -5, { pan: [-.6, .3] }); this.te = i => w('quem') + .02 + i * (w('confia') - w('quem') - .2) / 3; ['pop-medium-in', 'pop-medium-bubble', 'pop-large-bubble'].forEach((x, i) => sfx(this.te(i), x, -4, { pan: -.3 + i * .15 })); sfx(w('confia'), 'swish-medium', -4); sfx(w('mais'), 'transform-grow', -4, { pan: .2 }); sfx(w('mais') + .05, 'tone-step-5', -8);
    sfx(this.tp, 'swipe-medium-firm', -5); 
    this.msg = 'Me desculpa, eu errei.'; this.d0 = this.tp + .06; this.d1 = w('pedir') - .02; this.e0 = w('menos') - .04; this.e1 = we('desculpa');
    sfx(this.d0, 'keyboard-typing-quick-short', -7);
    const nb = 7; for (let i = 0; i < nb; i++) sfx(mix(this.e0, this.e1, i / nb), i % 2 ? 'keyboard-letter-firm' : 'keyboard-space-medium', -6, { rate: 1 - i * .035 });
    sfx(this.e1 + .04, 'notification-failure-fall', -8);
  },
  update(t) {
    tf(this.pq, { s: mix(1.9, 1, E.out(P(t, w('pior0') - .05, .14))) * (1 + .05 * P(t, w('pior0'), .7)), r: -4 });
    const ka = E.out(P(t, this.tq, .24)), kb = E.out(P(t, this.tp, .24));
    tf(this.a, { x: -1500 * (1 - ka), op: t > this.tq ? 1 : 0 }); this.a.style.height = mix(2300, 1010, kb) + 'px';
    tf(this.b, { y: 1300 * (1 - kb), op: t > this.tp ? 1 : 0 });
    const c = E.io(P(t, this.tp, .24)), yo = 330 * (1 - c);     // metade amarela ocupa a tela toda até a segunda metade entrar
    A(this.at, t, w('confia') - .04, { dx: -300, from: .9, y: yo, s: mix(1.1, 1, c), x: (1 - c) * 30 });
    this.rb.pose({ y: yo + 10 * Math.sin(t * 6), s: mix(1.15, 1, c) * mix(.4, 1, E.back(P(t, w('quem') - .02, .3))), r: 5 * Math.sin(t * 5) });
    this.el.forEach((e, i) => A(e, t, this.te(i), { from: .2, r: e.g, out: w('confia') - .14, od: .12, ox: -600 }));
    A(this.ar, t, w('mais') - .02, { dy: 260, from: .5, y: yo - 10 * Math.abs(Math.sin(t * 7)) }); tf(this.an, { y: yo + (1 - c) * 60, op: P(t, w('mais') + .1, .15) });
    A(this.bl, t, this.tp + .1, { dy: 80, from: .9 });
    const nn = t < this.e0 ? P(t, this.d0, this.d1 - this.d0) : 1 - P(t, this.e0, this.e1 - this.e0);
    this.ms.innerHTML = typed(this.msg, nn) + `<span style="display:inline-block;width:7px;height:66px;vertical-align:-12px;margin-left:6px;background:${VM}"></span>`;
    A(this.ms, t, this.tp + .04, { dy: 60, from: .95 }); tf(this.bn, { op: P(t, w('menos') + .1, .15) });
  }
});

/* ---------- 5. O TRUQUE: a pergunta que puxa elogio -> RAIO-X -> a pergunta que puxa a verdade ---------- */
scene({
  nome: 'truque', start: SC.truque, tin: 'iris',
  build(r) {
    const chat = (p, bgc, tr) => { const l = D(p, 'abs', '', 'left:-160px;top:-160px;width:1400px;height:2240px;overflow:hidden'); fundo(l, bgc, tr).style.cssText += ';left:0;top:0'; const i = D(l, 'abs', '', 'left:160px;top:160px;width:1080px;height:1920px'); return [l, i]; };
    const [la, a] = chat(r, K, 'rgba(255,255,255,.35)'); this.la = la;
    this.ti = R(a, 720, 'an', 'O TRUQUE', `font-size:262px;color:${Y}`);
    this.ta = B(a, 540, 420, 700, 140, 'carimbo', 'NÃO PERGUNTE', `font-size:104px;background:${VM};color:#fff`);
    this.ua = B(a, 610, 655, 820, 210, '', '', `border-radius:56px 56px 12px 56px;background:#fff;color:${K};font-size:84px;line-height:200px;padding-left:56px;white-space:nowrap;letter-spacing:-2.5px`);
    this.ra = robo(a, 210, 1060, 330, { cor: Y, face: K, olho: BR, bola: BR, humor: 'dot' });
    this.ba = B(a, 700, 1010, 640, 300, '', 'Com certeza!<br>Você arrasou 👏💛', `border-radius:56px 56px 56px 12px;background:#2a2a2a;border:6px solid ${Y};color:#fff;font-size:58px;line-height:1.3;padding:66px 0 0 44px;white-space:nowrap;letter-spacing:-2px`);
    const [lb, b] = chat(r, Y, 'rgba(0,0,0,.5)'); this.lb = lb;
    this.tb = B(b, 540, 420, 520, 140, 'carimbo', 'PERGUNTE', `font-size:104px;background:${K};color:${Y}`);
    this.ub = B(b, 540, 655, 960, 230, '', '<span class="an" style="font-size:140px;vertical-align:-14px;color:#FFD400">ONDE</span> eu tô errado?', `border-radius:56px 56px 12px 56px;background:${K};color:#fff;font-size:72px;line-height:222px;padding-left:50px;white-space:nowrap;letter-spacing:-2.5px`);
    this.li = ['O que você não viu', 'O lado da outra pessoa', 'O que fazer agora'].map((s, i) => B(b, 640, 890 + i * 158, 780, 136, 'cartao', `<span class="an" style="display:inline-block;width:108px;text-align:center;font-size:80px;vertical-align:-10px;color:${VM}">${i + 1}</span>${s}`, 'font-size:50px;line-height:118px;white-space:nowrap;letter-spacing:-1.5px;border-radius:30px'));
    this.rbb = robo(b, 134, 1048, 176, { humor: 'skep', bola: BR });
    this.nota = R(r, 1590, 'mono', 'exemplo ilustrativo', 'font-size:27px;color:#888');
    this.linha = D(r, 'abs', '', `left:-160px;top:0;width:1400px;height:22px;background:#fff;box-shadow:0 0 0 7px ${Y},0 0 70px 26px rgba(255,212,0,.95),0 0 200px 60px rgba(255,212,0,.5)`);
    this.x0 = w('perg') - .06; this.x1 = Math.max(w('onde') + .12, this.x0 + .5);
    sfx(w('truque'), 'cinematic-drum-massive', -7); shake(w('truque'), 12);
    sfx(w('nao') - .04, 'digital-denied', -5); sfx(w('nao') + .16, 'swipe-slow-firm', -7, { pan: [.5, 0] }); sfx(w('nao') + .34, 'foley-plastic-touch', -6, { pan: -.5, rate: .85 }); sfx(w('eu1') + .05, 'keyboard-typing-steady-medium', -7); 
    this.ts = we('ne') + .02; sfx(this.ts, 'notification-message-out-clear', -6); 
    this.tb0 = w('eu1') + .3; sfx(we('ne') - .1, 'ui-glass-reaction', -8, { pan: .3 });
    // RAIO-X: som-assinatura (só aqui no vídeo inteiro)
    sfx(this.x0 + .1, 'digital-scan-clear', 2, { pan: [-.5, .5] }); sfx(this.x1, 'bass-hit', -2); flash(this.x1, .35);
    this.lt = i => w('onde') + .42 + i * .3;
    this.li.forEach((_, i) => sfx(this.lt(i), ['tone-step-1', 'tone-step-3', 'tone-ding-high'][i], -7, { pan: .2 }));
    camMove(w('eu1'), 1.1, 1.05, 0); camMove(this.x0, this.x1 - this.x0, 1, 0);
  },
  update(t) {
    const tn = w('nao') - .08;
    tf(this.ti, { s: mix(.7, 1, E.back(P(t, this.start + .1, .3))) * pulse(t, w('truque'), .22), r: -4, op: 1 - P(t, tn - .06, .1) });
    stamp(this.ta, t, tn + .08, { r: -3 });
    A(this.ua, t, w('nao') + .12, { dx: 500, from: .9 });
    this.ua.innerHTML = typed('Eu tô certo, né?', P(t, w('eu1') - .03, we('ne') - w('eu1'))) + (t < we('ne') && Math.sin(t * 16) > -.3 ? `<span style="display:inline-block;width:9px;height:92px;vertical-align:-16px;margin-left:8px;background:${VM}"></span>` : '');
    const te = we('ne') - .02; this.ra.humor(t < te ? 'dot' : 'heart');
    this.ra.pose({ x: -500 * (1 - E.back(P(t, w('nao') + .3, .3))), y: t > te ? -14 * Math.abs(Math.sin((t - te) * 9)) : 0, r: t > te ? 5 * Math.sin((t - te) * 9) : 0, op: t > w('nao') + .28 ? 1 : 0 });
    A(this.ba, t, te, { from: .1, dx: -200 });
    // varredura
    const k = E.io(P(t, this.x0, this.x1 - this.x0)), y = mix(-60, 2000, k), at = t > this.x0 && t < this.x1;
    this.lb.style.clipPath = `inset(0 0 ${Math.max(0, 2240 - (y + 160)).toFixed(0)}px 0)`; this.lb.style.visibility = t > this.x0 ? 'visible' : 'hidden';
    tf(this.linha, { y, op: at ? 1 : 0 });
    tf(this.tb, { s: pulse(t, this.x1, .08), r: -3 }); tf(this.ub, { s: pulse(t, w('onde') + .05, .1) });
    this.li.forEach((e, i) => A(e, t, this.lt(i), { dx: 500, from: .9, d: .26 }));
    this.rbb.pose({ y: 6 * Math.sin(t * 4), r: -6 + 4 * Math.sin(t * 3) });
    tf(this.nota, { op: t > w('eu1') ? .9 : 0 }); this.nota.style.color = t > this.x1 - .1 ? '#5a4a00' : '#999';
  }
});

/* ---------- 6. BÔNUS: "espera aí" + cartão para print ---------- */
scene({
  nome: 'bonus', start: SC.bonus, tin: 'lado',
  build(r) {
    fundo(r, BR, 'rgba(0,0,0,.35)');
    this.bo = B(r, 300, 430, 440, 150, 'carimbo', '★ BÔNUS', `font-size:116px;background:${Y};color:${K};border:8px solid ${K}`);
    this.rb = robo(r, 770, 560, 420, { humor: 'heart' });
    const c = this.c = B(r, 540, 1050, 960, 560, '', '', `background:${K};border-radius:40px;border:9px solid ${Y};color:#fff`);
    c.innerHTML = `<div class="mono" style="position:absolute;left:50px;top:36px;font-size:32px;color:#FFD400">COPIE E COLE NA SUA IA</div>
      <div style="position:absolute;left:50px;top:102px;font-size:72px;letter-spacing:-2.5px;white-space:nowrap">“Onde eu tô errado?</div><div class="l2" style="position:absolute;left:50px;top:206px;font-size:66px;letter-spacing:-2.5px;white-space:nowrap">Comece a resposta com:</div>
      <div class="l3 an" style="position:absolute;left:46px;top:326px;font-size:190px;color:#FFD400;white-space:nowrap"></div>`;
    this.l2 = c.querySelector('.l2'); this.l3 = c.querySelector('.l3');
    this.pr = B(r, 270, 640, 470, 120, 'carimbo', '📸 TIRA PRINT', `font-size:78px;background:${K};color:#fff`);
    const tE = this.tE = w('espera'), tA = w('ai');
    sfx(this.start + .16, 'ui-glass-bonus', -4); sfx(w('comecar') - .1, 'writing-marker-write', -7); sfx(tE, 'vinil-scratch', 0); sfx(tE + .02, 'impact-light-hard', -3); sfx(tA, 'impact-medium-firm', -1); shake(tA, 14);
    this.tp = w('critica') - .05; sfx(this.tp, 'mechanical-shutter-heavy', 1); flash(this.tp, .95, .3);
    sfx(w('ela'), 'robo-7', -12, { pan: .3 }); camMove(tE - .05, .14, 1.05, 0, E.out); camMove(this.tp - .3, .25, 1, 0);
  },
  update(t) {
    stamp(this.bo, t, this.start + .2, { r: -5 });
    const sk = t > this.tE; this.rb.humor(sk ? 'skep' : 'ncas');
    this.rb.pose({ y: 300 * (1 - E.back(P(t, this.start + .08, .3))) + (sk ? 0 : 8 * Math.sin(t * 6)), s: pulse(t, this.tE, .2), r: sk ? 7 : 3 * Math.sin(t * 5) });
    A(this.c, t, this.start + .1, { dy: 500, from: 1, ease: E.out });
    this.l2.style.clipPath = `inset(0 ${(100 - 100 * P(t, w('comecar') - .15, .4)).toFixed(0)}% 0 0)`;
    this.l3.textContent = t < this.tE - .03 ? '' : t < w('ai') - .02 ? 'espera' : 'espera aí”'; tf(this.l3, { s: pulse(t, this.tE, .15) * pulse(t, w('ai'), .12) }); this.l3.style.transformOrigin = '0 50%';
    stamp(this.pr, t, this.tp + .02, { r: -4 });
  }
});

/* ---------- 7. AUTODIAGNÓSTICO: sempre, às vezes ou nunca ---------- */
scene({
  nome: 'cta', start: SC.cta, tin: 'subir',
  build(r) {
    fundo(r, K, 'rgba(255,212,0,.35)');
    this.ti = R(r, 352, 'an', 'E A SUA TE BAJULA…', `font-size:122px;color:${BR}`);
    this.op = [['SEMPRE', 'heart', 'sempre'], ['ÀS VEZES', 'ncas', 'as'], ['NUNCA', 'skep', 'nunca']].map(([s, h, a], i) => {
      const e = B(r, 540, 620 + i * 256, 920, 236, 'opc', `<div class="an">${s}</div>`); e.rb = robo(e, 140, 108, 190, { cor: '#555', face: '#1a1a1a', olho: '#777', bola: '#777', humor: h }); e.rl = robo(e, 140, 108, 190, { cor: K, face: BR, bola: BR, humor: h }); e.t0 = w(a); return e; });
    this.re = R(r, 1268, '', 'responde com 1 palavra 👇', `font-size:52px;color:${Y}`);
    sfx(w('bajula') - .05, 'foley-card-slide', -6);
    ['blip-1', 'blip-2', 'notification-success-chime'].forEach((s, i) => sfx(this.op[i].t0, s, i === 2 ? -4 : -3)); ['click-toggle-on-firm', 'click-toggle-on-medium', 'click-snap-firm'].forEach((s, i) => sfx(this.op[i].t0 + .01, s, -2));
    shake(w('nunca'), 12);
  },
  update(t) {
    A(this.ti, t, this.start + .1, { dy: -90, from: .9 });
    this.op.forEach((e, i) => {
      const on = t >= e.t0 - .03, seg = this.op[i + 1], atual = on && !(seg && t >= seg.t0 - .03);
      A(e, t, this.start + .16 + i * .09, { dx: i % 2 ? 700 : -700, from: 1, ease: E.out, s: atual ? 1.03 * pulse(t, e.t0, .1) : 1 });
      e.style.background = on ? Y : '#1a1a1a'; e.style.borderColor = on ? BR : '#3a3a3a'; e.style.color = on ? K : '#6d6d6d';
      e.rb.pose({ op: on ? 0 : 1 }); e.rl.pose({ op: on ? 1 : 0, r: atual ? 8 * Math.sin(t * 12) : 0 });
    });
    A(this.re, t, w('sempre') + .3, { dy: 40, from: .9, y: 5 * Math.sin(t * 8) });
  }
});

/* ---------- 8. SEGUE: motivo claro, e a tarja preta sai de cima do que "não te contam" ---------- */
scene({
  nome: 'segue', start: SC.segue, tin: 'iris',
  build(r) {
    fundo(r, Y, 'rgba(0,0,0,.5)');
    this.av = B(r, 250, 470, 220, 220, 'centro an', 'G', `border-radius:50%;background:${K};color:${Y};font-size:140px;border:9px solid ${BR};box-shadow:0 0 0 8px ${K}`);
    this.nm = D(r, 'abs', '@gabriel_km_1', `left:400px;top:372px;font-size:69px;letter-spacing:-3px;color:${K}`);
    this.bt = B(r, 700, 536, 600, 124, 'centro', '', `border-radius:28px;font-size:62px;border:7px solid ${K}`);
    this.l = [['EU CONTO O QUE', 'eu2', 150, 700], ['A TECNOLOGIA', 'tec', 178, 868]].map(([s, a, f, y]) => { const e = R(r, y, 'an', s, `font-size:${f}px;color:${K}`); e.t0 = w(a); return e; });
    this.tj = B(r, 540, 1200, 980, 250, 'centro an', 'NÃO TE CONTA', `font-size:178px;background:${K};color:${Y};border-radius:18px`);
    this.tarja = D(this.tj, 'abs', '', `left:0;top:0;width:100%;height:100%;background:${K};border-radius:18px`);
    this.cur = B(r, 0, 0, 110, 110, '', CURSOR);
    this.dv = D(r, 'abs', '', `left:-160px;top:-160px;width:1400px;height:2240px;background:${K}`); this.dt = R(this.dv, 760, 'an', 'DUVIDA?', `left:160px;font-size:300px;color:${Y}`);
    const c = this.tc = w('segue') + .12;
    sfx(c, 'click-mouse-firm', 1); sfx(c + .05, 'ui-glass-achievement', -4); burst(c, 700, 536, { n: 46, seed: 12, cols: [K, BR, VM], sp: 1300 });
    sfx(w('tec'), 'mechanical-slider-light', -3); sfx(w('nao2') - .02, 'props-tape', -3, { pan: [-.4, .5] }); sfx(we('conta') - .1, 'sting-bold-short', -9);
    sfx(w('duvida'), 'cinematic-metal-massive', -5); sfx(w('duvida') + .01, 'impact-deep-soft', -2); shake(w('duvida'), 16);
  },
  update(t) {
    A(this.av, t, this.start + .04, { from: .3 }); A(this.nm, t, this.start + .06, { dx: 300, from: 1, ease: E.out });
    const s = t >= this.tc; this.bt.innerHTML = s ? `${VISTO(K)}&nbsp;SEGUINDO` : 'SEGUIR'; this.bt.style.background = s ? BR : K; this.bt.style.color = s ? K : BR;
    A(this.bt, t, this.start + .08, { from: .5, s: pulse(t, this.tc, .2) * (t > this.tc - .07 && t < this.tc ? .93 : 1) });
    const kc = E.out(P(t, this.start + .05, this.tc - this.start - .08)); tf(this.cur, { x: mix(1150, 830, kc), y: mix(1000, 590, kc), s: Math.abs(t - this.tc) < .06 ? .8 : 1, op: 1 - P(t, this.tc + .35, .2) });
    this.l.forEach(e => A(e, t, e.t0 - .06, { dy: 70, from: .9 }));
    A(this.tj, t, w('tec') + .1, { dy: 90, from: .9 }); this.tarja.style.clipPath = `inset(0 0 0 ${(100 * E.io(P(t, w('nao2') - .06, .45))).toFixed(1)}%)`;
    const d = t > w('duvida') - .06; tf(this.dv, { op: d ? 1 : 0 }); tf(this.dt, { r: -5, s: mix(1.8, 1, E.out(P(t, w('duvida') - .06, .16))) });
  }
});

/* ---------- 9. LOOP: volta exatamente ao primeiro quadro ---------- */
const base = cenaCaso(false);
scene({ nome: 'loop', start: SC.loop, tin: 'iris', build(r) { base.build.call(this, r); }, update(t) { base.update.call(this, t - DUR); } });

/* ================================================================  TRANSIÇÕES (a cena nova entra por cima da antiga)  ================================================================ */
scenes.forEach((s, i) => { s.next = scenes[i + 1]; });
const XI = .2;
const TSFX = { prova: [['whoosh-fast-hard', -4, { pan: [.3, -.3] }]], numero: [['swipe-fast-soft', -3, { pan: [.8, -.6] }], ['whoosh-fast-medium', -8]], truque: [['reverse-whoosh-short-strong', -5]],
  bonus: [['whoosh-medium-medium', -5, { pan: [.7, -.7] }]], cta: [['zip-in-hard', -5]], segue: [['swish-hard', -3]], loop: [['reverse-whoosh-medium-strong', -4]] };
scenes.forEach(s => (TSFX[s.nome] || []).forEach(([id, db, o]) => sfx(s.start + .05, id, db, o || {})));
function entra(e, kind, k) {
  const q = E.out(k); e.style.clipPath = '';
  if (kind === 'lado') return { x: 1240 * (1 - q) };
  if (kind === 'subir') return { y: 2080 * (1 - q) };
  if (kind === 'iris' && k < 1) { e.style.clipPath = `circle(${(1250 * E.io(k)).toFixed(0)}px at 540px 900px)`; }
  return {};
}

/* ================================================================  TOPO: selo, placar e o saco na tirolesa (linha B: cai na lixeira quando você segue)  ================================================================ */
const top = document.getElementById('top');
D(top, 'abs selo an', 'POR DENTRO');
const PL = [['CASO', 0], ['PROVA', SC.prova], ['PERIGO', SC.perigo], ['TRUQUE', SC.truque]];
const plc = D(top, 'abs placar'), passos = PL.map(p => D(plc, 'passo', p[0]));
D(top, 'abs', '<svg width="1080" height="400" style="overflow:visible"><path d="M66 262H1014" stroke="#fff" stroke-width="13" stroke-linecap="round"/><path d="M66 262H1014" stroke="#0B0B0B" stroke-width="6" stroke-linecap="round"/></svg>', 'left:0;top:0');
const lix = D(top, 'abs', `<svg width="84" height="92" viewBox="0 0 84 92" style="overflow:visible"><path d="M10 14H74L67 86Q66 90 62 90H22Q18 90 17 86z" fill="${BR}" stroke="${K}" stroke-width="7" stroke-linejoin="round"/><path d="M31 30L34 74M53 30L50 74" stroke="${K}" stroke-width="6" stroke-linecap="round"/></svg>`, 'left:952px;top:262px');
const mini = D(top, 'abs', `<div style="transform:scale(.2);transform-origin:160px 20px">${SACO(BR, K, 22)}</div>`, 'left:-94px;top:244px;width:320px;height:380px;transform-origin:160px 20px');
const T_CAI = w('segue') + .5; sfx(T_CAI, 'transform-shrink', -9, { pan: .7 }); sfx(T_CAI + .3, 'impact-light-firm', -3, { pan: .7 }); sfx(T_CAI + .33, 'money-register', -12, { pan: .6 });
function topo(t) {
  let at = 0; PL.forEach((p, i) => { if (t >= p[1]) at = i; });
  const volta = t >= SC.loop + XI * .5; if (volta) at = 0;
  passos.forEach((e, i) => { const c = 'passo' + (i === at && (volta || t < SC.cta) ? ' on' : (i < at || (t >= SC.cta && !volta)) ? ' ok' : ''); if (e.className !== c) e.className = c; e.style.transform = `scale(${i === at && !volta ? pulse(t, PL[i][1], .18).toFixed(3) : 1})`; });
  const k = volta ? 0 : clamp(t / T_CAI), cai = volta ? 0 : E.in(P(t, T_CAI, .3));
  const x = mix(24, 928, k);
  tf(mini, { x, y: cai * 40, r: cai ? 0 : 13 * Math.sin((volta ? t - DUR : t) * 6), s: mix(1, .35, cai), op: cai >= 1 ? 0 : 1 });
  tf(lix, { s: volta ? 1 : pulse(t, T_CAI + .3, .3, 7) });
}

/* ================================================================  LEGENDAS (1 a 3 palavras; somem quando o texto falado já está gigante na tela)  ================================================================ */
const KEYW = new Set(['lixo', 'arvore', 'chatgpt', 'real', 'stanford', 'historias', 'razao', 'elogio', 'mais', 'truque', 'critica', 'segue', 'tecnologia', 'ela', 'caso', 'duas', 'mil', 'comecar']);
const BADW = new Set(['pior', 'menos', 'desculpa', 'nao', 'errado']);
const DISP = { [I.duas]: '2', };
const HIDE = [[w('elogiou'), w('caso')], [w('voce'), w('ea')], [w('cinq'), w('pior0')], [w('pior0'), w('quem')], [w('eu1'), w('perg')], [w('onde'), w('manda0')], [w('espera'), w('ela')], [w('sempre'), w('me')], [w('nao2'), w('olha')]];
const GROUPS = [];
{ let a = 0;
  for (let i = 0; i < WD.length; i++) {
    const nx = WD[i + 1], n = i - a + 1, len = WD.slice(a, i + 1).map(x => x.w).join(' ').length;
    const fim = !nx || nx.f !== WD[i].f || /[.,:?!…]$/.test(WD[i].w);
    if (fim || n >= 3 || len + 1 + nx.w.length > 17) {
      if (!fim && i > a && norm(WD[i].w).length <= 2) { GROUPS.push([a, i - 1]); a = i; } else { GROUPS.push([a, i]); a = i + 1; }
    } } }
const capsEl = document.getElementById('caps');
const CAPS = GROUPS.map(([a, b], gi) => {
  const el = D(capsEl, 'cap'), inner = D(el, 'capin'), words = [];
  for (let i = a; i <= b; i++) {
    let s = WD[i].w.replace(/[.,:;…“”"]+$/, ''); if (s.length > 3 && s === s.toUpperCase()) s = s.toLowerCase(); if (i in DISP) s = DISP[i];
    const n = norm(WD[i].w); words.push({ el: D(inner, 'cw' + (KEYW.has(n) ? ' k' : BADW.has(n) ? ' bad' : ''), s), s: W(i), e: WE(i) });
  }
  const nx = GROUPS[gi + 1]; return { el, inner, words, t0: W(a) - .05, t1: Math.min(nx ? W(nx[0]) - .05 : DUR, WE(b) + .45), hid: HIDE.some(([x, y]) => W(a) >= x - .001 && W(a) < y - .001), fit: 0 };
});
function legendas(t) {
  for (const c of CAPS) {
    if (c.hid || t < c.t0 || t >= c.t1) { if (c.el.style.display !== 'none') c.el.style.display = 'none'; continue; }
    c.el.style.display = 'block'; if (!c.fit) c.fit = Math.min(1, 880 / Math.max(1, c.inner.offsetWidth));
    const k = E.back(P(t, c.t0, .16)); tf(c.el, { y: (1 - k) * 26, s: c.fit * mix(.84, 1, k), op: 1 });
    for (const x of c.words) { const on = t >= x.s - .04; x.el.style.color = on ? '' : '#8c8c8c'; x.el.style.transform = `scale(${on ? pulse(t, x.s - .04, .1, 12).toFixed(3) : 1})`; }
  }
}

/* ================================================================  QUADRO  ================================================================ */
SFX.push({ t: +(DUR - .02).toFixed(3), id: 'riser-1s-soft', db: -9, rate: 1, pan: 0 });   // puxa para a batida do quadro 0 (loop)
SFX.sort((a, b) => a.t - b.t); CAMK.sort((a, b) => a.t - b.t);
const grainEl = document.getElementById('grain'), flashEl = document.getElementById('flash'), sparksEl = document.getElementById('sparks'); const GR = [];
for (let k = 0; k < 4; k++) { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), im = g.createImageData(256, 256), Rn = rng(100 + k);
  for (let i = 0; i < im.data.length; i += 4) { im.data[i] = im.data[i + 1] = im.data[i + 2] = Rn() * 255; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); GR.push(`url(${c.toDataURL()})`); }
const SPK = Array.from({ length: 90 }, () => D(sparksEl, 'spark'));

function renderAt(t) {
  t = clamp(t, 0, DUR - 1e-3);
  const fi = Math.floor(t * 30); grainEl.style.backgroundImage = GR[fi % 4]; grainEl.style.backgroundPosition = `${(fi * 73) % 256}px ${(fi * 151) % 256}px`;
  let sx = 0, sy = 0, sr = 0; for (const s of SHAKES) if (t >= s.t && t < s.t + s.d) { const a = s.a * Math.pow(1 - (t - s.t) / s.d, 2); sx += Math.sin((t - s.t) * 71 + 1) * a; sy += Math.cos((t - s.t) * 83) * a; sr += Math.sin((t - s.t) * 57) * a * .025; }
  let z = 1, zy = 0; for (const k of CAMK) { if (t < k.t) break; const e = k.ease(P(t, k.t, k.d)); z = mix(z, k.s, e); zy = mix(zy, k.y, e); }
  if (t >= SC.prova && t < SC.numero) z = 1; if (t >= SC.loop) z = 1;
  tf(cam, { x: sx, y: sy + zy, r: sr, s: z });
  let fl = 0; for (const f of FLASHES) if (t >= f.t && t < f.t + f.d) fl = Math.max(fl, f.a * (1 - (t - f.t) / f.d)); flashEl.style.opacity = fl.toFixed(3);
  for (const s of scenes) {
    const fim = s.next ? s.next.start + (s.next.tin === 'cut' ? 0 : XI) : DUR + 1;
    if (t < s.start - 1e-4 || t >= fim) { if (s.root.style.display !== 'none') s.root.style.display = 'none'; continue; }
    s.root.style.display = 'block'; tf(s.root, s.tin === 'cut' ? {} : entra(s.root, s.tin, P(t, s.start, XI))); s.update(t);
  }
  let pi = 0;
  for (const bu of BURSTS) { const dt = t - bu.t; if (dt < 0 || dt > bu.life) continue; const Rn = rng(bu.seed);
    for (let k = 0; k < bu.n && pi < SPK.length; k++, pi++) { const a = Rn() * 6.283, sp = bu.sp * (.3 + Rn() * .7), e = SPK[pi], q = Rn();
      e.style.background = bu.cols[k % bu.cols.length]; e.style.width = (14 + q * 16) + 'px'; e.style.height = (14 + (1 - q) * 22) + 'px';
      tf(e, { x: bu.x + Math.cos(a) * sp * dt, y: bu.y + Math.sin(a) * sp * dt - 350 * dt + bu.grav * dt * dt, r: dt * 700 * (q - .5), op: 1 - Math.pow(dt / bu.life, 3) }); } }
  for (; pi < SPK.length; pi++) if (SPK[pi].style.visibility !== 'hidden') tf(SPK[pi], { op: 0 });
  topo(t); legendas(t);
}
window.renderAt = renderAt;
window.CENAS = SC;

const qs = new URLSearchParams(location.search);
window.READY = Promise.all([document.fonts.load('400 100px Anton'), document.fonts.load('800 60px Montserrat'), document.fonts.load('700 30px "JetBrains Mono"'), document.fonts.load('60px Emoji', '👏💛🤖✅❌📸👇')])
  .then(() => document.fonts.ready).then(() => { renderAt(0); return true; });
if (!qs.has('render')) {
  document.body.classList.add('preview');
  const fit = () => { document.getElementById('stage').style.transform = `scale(${Math.min(innerWidth / 1080, innerHeight / 1920)})`; }; addEventListener('resize', fit); fit();
  window.READY.then(() => { if (qs.has('t')) return renderAt(parseFloat(qs.get('t'))); const t0 = performance.now(); const loop = () => { renderAt(((performance.now() - t0) / 1000) % DUR); requestAnimationFrame(loop); }; loop(); });
}
})();
