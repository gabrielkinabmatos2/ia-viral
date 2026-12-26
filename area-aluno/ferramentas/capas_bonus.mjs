// Capas das 6 aulas do bônus (9:16): o personagem no visual de cada vídeo.
import { createRequire } from 'node:module'; import fs from 'node:fs'; const { chromium } = createRequire('/usr/lib/node_modules/')('playwright');
const R = '/home/user/ia-viral/curso-editor/', b64 = (f, t) => `data:${t};base64,` + fs.readFileSync(f).toString('base64');
const fonte = b64('public/fontes/archivo.woff2', 'font/woff2');
const bi = (clipe, q, css) => `<img src="${b64(`${R}midia/c3_${clipe}/${String(q).padStart(4, '0')}.webp`, 'image/webp')}" style="position:absolute;left:50%;transform:translateX(-50%);width:860px;${css}">`;
const T = (t, css) => `<div style="position:absolute;left:0;right:0;text-align:center;font:850 170px/.9 A;font-stretch:80%;letter-spacing:-.03em;${css}">${t}</div>`;
const pixel = [...Array(26)].map((_, i) => `<i style="position:absolute;left:${(i * 173) % 700}px;top:${(i * 311) % 900}px;width:14px;height:14px;background:${i % 4 ? '#cfc4ff' : '#59F3A6'}"></i>`).join('');
const raios = c => `<div style="position:absolute;inset:-400px;background:repeating-conic-gradient(from 6deg at 50% 52%,${c} 0 12deg,transparent 12deg 24deg)"></div>`;
const C = {
  aula6: ['linear-gradient(#19b3ae,#06525c)', bi('oculos', 60, 'top:250px') + T('CLAUDE', 'top:1010px;color:#FFD60A')],
  aula7: ['#EDE7FF', ['#FFE27A|-7deg|40px|110px', '#FFB3CB|5deg|390px|90px', '#A9E8E0|-4deg|215px|180px'].map((s, i) => { const [c, r, x, y] = s.split('|'); return `<div style="position:absolute;left:${x};top:${y};width:290px;height:290px;background:${c};transform:rotate(${r});box-shadow:0 14px 26px #22005522;font:850 170px/290px A;text-align:center;color:#221B4B">${[1, 2, 3][i]}</div>`; }).join('') + bi('celular', 30, 'top:310px') + T('COMECE', 'top:1080px;color:#221B4B;font-size:150px')],
  aula8: ['repeating-linear-gradient(90deg,#5ebe8e55 0 90px,transparent 90px 180px),repeating-linear-gradient(#5ebe8e55 0 90px,transparent 90px 180px),#f5fbf4', bi('chef', 30, 'top:200px;width:940px') + T('PEDIR', 'top:975px;color:#0E3B2C') + T('BEM', 'top:1120px;color:#E4482E')],
  aula9: ['#1B1464', raios('#ffffff14') + T('8', 'top:60px;font-size:760px;color:#FFD60A;font-stretch:100%') + bi('festa', 20, 'top:560px;width:760px')],
  aula10: ['linear-gradient(#160f3d,#4d3399)', pixel + bi('equipado', 20, 'top:210px;width:900px') + T('SKILLS', 'top:1040px;color:#59F3A6;font-size:190px')],
  aula11: ['linear-gradient(#0E5A3C,#042a1b)', T('R$ 0', 'top:130px;color:#7CFFB2;font-size:290px') + bi('moeda', 24, 'top:320px;width:900px') + T('OU PAGO?', 'top:1120px;color:#fff;font-size:130px')],
};
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 720, height: 1280 } });
for (const [n, [bg, h]] of Object.entries(C)) { await p.setContent(`<style>@font-face{font-family:A;src:url(${fonte});font-weight:100 900;font-stretch:62% 125%}body{margin:0;background:${bg};overflow:hidden;position:relative;height:1280px}</style>${h}`); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(150); await p.screenshot({ path: `public/capas/${n}.jpg`, type: 'jpeg', quality: 84 }); }
await b.close();
