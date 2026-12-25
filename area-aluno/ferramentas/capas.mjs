// Capas das 6 aulas (9:16), feitas com o recorte do Gabriel.
import { createRequire } from 'node:module'; import fs from 'node:fs'; const { chromium } = createRequire('/usr/lib/node_modules/')('playwright');
const R = '/home/user/ia-viral/curso-editor/', g = n => 'data:image/webp;base64,' + fs.readFileSync(`${R}midia/recorte/${n}.webp`).toString('base64');
const fonte = 'data:font/woff2;base64,' + fs.readFileSync('public/fontes/archivo.woff2').toString('base64');
const T = (t, css) => `<div style="position:absolute;left:0;right:0;text-align:center;font:850 170px/0.9 A;font-stretch:80%;letter-spacing:-.03em;${css}">${t}</div>`;
const bu = (n, css) => `<img src="data:image/webp;base64,${fs.readFileSync(`${R}midia/bustorec/${n}.webp`).toString('base64')}" style="position:absolute;left:50%;transform:translateX(-50%);height:860px;bottom:0;${css}">`;
const eu = (n, css) => `<img src="${g(n)}" style="position:absolute;left:50%;transform:translateX(-50%);height:1050px;bottom:150px;${css}">`;
const ondas = Array.from({ length: 13 }, (_, i) => { const h = 160 + 820 * Math.abs(Math.sin(i * 1.7 + .6)) * (1 - Math.abs(i - 6) / 9); return `<rect x="${40 + i * 50}" y="${640 - h / 2}" width="30" height="${h}" rx="15" fill="${i === 6 ? '#e3131b' : '#FFD60A'}"/>`; }).join('');
const C = {
  aula0: ['#1F56FF', '<div style="position:absolute;left:170px;top:150px;width:380px;height:790px;border-radius:64px;background:#0b1b4d;border:14px solid #fff;box-shadow:0 40px 80px #0006"></div><svg viewBox="0 0 100 100" style="position:absolute;left:225px;top:330px;width:270px"><path d="M50 16v50M27 45l23 23 23-23M20 86h60" fill="none" stroke="#FFD60A" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/></svg>' + T('COMECE', 'top:985px;color:#fff;font-size:128px') + T('AQUI', 'top:1095px;color:#FFD60A;font-size:150px')],
  aula1: ['#e3131b', bu('0050', 'bottom:400px;height:760px') + '<div style="position:absolute;inset:880px 0 0;background:#000"></div>' + T('ELA', 'top:905px;color:#fff;font-size:120px') + T('LÊ', 'top:1015px;color:#FFD60A;font-size:200px')],
  aula2: ['#FFD60A', eu('0030', 'height:1480px;bottom:-60px;clip-path:inset(0 0 50% 0);margin-left:-55px') + eu('0030', 'height:1480px;bottom:-60px;clip-path:inset(50% 0 0 0);margin-left:55px') + '<div style="position:absolute;left:-40px;right:-40px;top:592px;height:16px;background:#e3131b"></div>'],
  aula3: ['#5b4a00', T('3D', 'top:190px;font-size:500px;font-stretch:100%;color:#FFD60A;text-shadow:0 26px 40px #0008') + bu('0030', '')],
  aula4: ['#000', `<svg viewBox="0 0 720 1280" style="position:absolute;inset:0">${ondas}</svg>`],
  aula5: ['#fff', ['-26deg|-190px|#FFD60A', '-2deg|0px|#e3131b', '22deg|190px|#000'].map((s, i) => { const [r, x, c] = s.split('|'); return `<div style="position:absolute;left:190px;top:${i === 1 ? 300 : 360}px;width:340px;height:600px;border-radius:44px;background:${c};transform:translateX(${x}) rotate(${r});box-shadow:0 20px 50px #0005"></div>`; }).join('') + '<svg viewBox="0 0 100 100" style="position:absolute;left:230px;top:460px;width:260px"><path d="M50 84V20M22 48l28-28 28 28" fill="none" stroke="#fff" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/></svg>'],
};
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 720, height: 1280 } });
for (const [n, [bg, h]] of Object.entries(C)) { await p.setContent(`<style>@font-face{font-family:A;src:url(${fonte});font-weight:100 900;font-stretch:62% 125%}body{margin:0;background:${bg};overflow:hidden;position:relative;height:1280px}</style>${h}`); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(150); await p.screenshot({ path: `public/capas/${n}.jpg`, type: 'jpeg', quality: 84 }); }
await b.close();
