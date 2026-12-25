// Gera os ícones do aplicativo: um clipe com a agulha da linha do tempo.
import { createRequire } from 'node:module'; const { chromium } = createRequire('/usr/lib/node_modules/')('playwright');
import fs from 'node:fs'; fs.mkdirSync('public/icones', { recursive: true });
const b = await chromium.launch(), p = await b.newPage();
for (const s of [180, 192, 512]) { await p.setViewportSize({ width: s, height: s }); await p.setContent(`<body style="margin:0"><svg viewBox="0 0 100 100" width="${s}" height="${s}" style="display:block"><path fill="#FFD60A" d="M0 0h100v100H0z"/><rect x="19" y="34" width="28" height="40" rx="5"/><rect x="53" y="34" width="28" height="40" rx="5"/><path d="M28 46v16l13-8z" fill="#FFD60A"/><path d="M48 22h4v60h-4z" fill="#e3131b"/><path d="M42 20h16l-8 10z" fill="#e3131b"/></svg>`); await p.screenshot({ path: `public/icones/icone-${s}.png` }); }
await b.close();
