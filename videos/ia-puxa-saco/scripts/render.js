// Renderiza o vídeo quadro a quadro com o Chromium do Playwright.
//   node scripts/render.js                 -> saida/video_sem_audio.mp4 + audio/sfx.json
//   node scripts/render.js --sfx           -> só audio/sfx.json (para ajustar a mixagem sem renderizar)
//   node scripts/render.js --stills 0,5.2  -> PNGs desses instantes em saida/stills/
//   node scripts/render.js --sheet 2       -> folha de contato (1 quadro a cada 2 s)
//   node scripts/render.js --capa 4.9      -> capa sem legenda (1080x1920 e 1080x1350)
const { chromium } = require('playwright');
const { spawn, execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'saida');
const FPS = 30;
const WORKERS = Math.max(1, Math.min(4, require('os').cpus().length));
const args = process.argv.slice(2);
const arg = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };

async function openPage(browser) {
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  page.on('pageerror', e => console.error('ERRO NA PÁGINA:', e.message));
  await page.goto('file://' + path.join(ROOT, 'index.html') + '?render=1');
  await page.evaluate(() => window.READY);
  return page;
}

async function stills(times, dir) {
  fs.mkdirSync(dir, { recursive: true });
  const browser = await chromium.launch();
  const page = await openPage(browser);
  const files = [];
  for (const t of times) {
    await page.evaluate(t => window.renderAt(t), t);
    const f = path.join(dir, `t${t.toFixed(2).padStart(6, '0')}.png`);
    await page.screenshot({ path: f });
    files.push(f);
  }
  await browser.close();
  return files;
}

async function soSfx() {
  const browser = await chromium.launch();
  const page = await openPage(browser);
  const dur = await page.evaluate(() => window.DURATION);
  const sfx = await page.evaluate(() => window.SFX);
  fs.writeFileSync(path.join(ROOT, 'audio', 'sfx.json'), JSON.stringify({ duration: dur, events: sfx }, null, 1));
  await browser.close();
  console.log(`audio/sfx.json: ${sfx.length} efeitos, ${dur}s`);
}

async function full() {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const probe = await openPage(browser);
  const dur = await probe.evaluate(() => window.DURATION);
  const sfx = await probe.evaluate(() => window.SFX);
  fs.writeFileSync(path.join(ROOT, 'audio', 'sfx.json'), JSON.stringify({ duration: dur, events: sfx }, null, 1));
  await probe.close();
  const total = Math.round(dur * FPS);
  console.log(`duração ${dur}s = ${total} quadros, ${WORKERS} processos`);
  const per = Math.ceil(total / WORKERS);
  const t0 = Date.now();
  let done = 0;
  const parts = [];
  await Promise.all(Array.from({ length: WORKERS }, async (_, w) => {
    const a = w * per, b = Math.min(total, a + per);
    if (a >= b) return;
    const file = path.join(OUT, `parte${w}.mp4`);
    parts[w] = file;
    const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '12', '-pix_fmt', 'yuv420p', '-r', String(FPS), file], { stdio: ['pipe', 'inherit', 'inherit'] });
    const page = await openPage(browser);
    for (let f = a; f < b; f++) {
      await page.evaluate(t => window.renderAt(t), f / FPS);
      const buf = await page.screenshot({ type: 'jpeg', quality: 96 });
      if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
      done++;
      if (done % 60 === 0) {
        const el = (Date.now() - t0) / 1000;
        console.log(`${done}/${total} quadros  (${(done / el).toFixed(1)} q/s, faltam ~${Math.round((total - done) / (done / el))}s)`);
      }
    }
    ff.stdin.end();
    await new Promise(r => ff.on('close', r));
    await page.close();
  }));
  await browser.close();
  const list = path.join(OUT, 'partes.txt');
  fs.writeFileSync(list, parts.filter(Boolean).map(p => `file '${p}'`).join('\n'));
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', path.join(OUT, 'video_sem_audio.mp4')]);
  parts.filter(Boolean).forEach(p => fs.unlinkSync(p)); fs.unlinkSync(list);
  console.log(`pronto em ${Math.round((Date.now() - t0) / 1000)}s -> saida/video_sem_audio.mp4`);
}

(async () => {
  if (arg('--capa')) {
    // capa sem legenda: 1080x1920 (Reels/TikTok/Shorts) + recorte 1080x1350 (grade do perfil / feed)
    fs.mkdirSync(OUT, { recursive: true });
    const t = parseFloat(arg('--capa'));
    const browser = await chromium.launch(); const page = await openPage(browser);
    await page.evaluate(t => { window.renderAt(t); document.getElementById('caps').style.display = 'none'; }, t);
    const full = path.join(OUT, 'capa_1080x1920.png');
    await page.screenshot({ path: full });
    await page.screenshot({ path: path.join(OUT, 'capa_feed_1080x1350.png'), clip: { x: 0, y: 160, width: 1080, height: 1350 } });
    await browser.close();
    console.log('saida/capa_1080x1920.png\nsaida/capa_feed_1080x1350.png');
  } else if (arg('--stills')) {
    const files = await stills(arg('--stills').split(',').map(Number), path.join(OUT, 'stills'));
    console.log(files.join('\n'));
  } else if (arg('--sheet')) {
    const step = parseFloat(arg('--sheet'));
    const browser = await chromium.launch(); const p = await openPage(browser);
    const dur = await p.evaluate(() => window.DURATION); await browser.close();
    const times = []; for (let t = 0.5; t < dur; t += step) times.push(+t.toFixed(2));
    const dir = path.join(OUT, 'sheet'); fs.rmSync(dir, { recursive: true, force: true });
    await stills(times, dir);
    const cols = 6;
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-pattern_type', 'glob', '-i', path.join(dir, '*.png'),
      '-vf', `scale=270:-1,tile=${cols}x${Math.ceil(times.length / cols)}:padding=6:color=0x222222`, '-frames:v', '1', path.join(OUT, 'folha.png')]);
    console.log('saida/folha.png');
  } else if (args.includes('--sfx')) {
    await soSfx();
  } else {
    await full();
  }
})().catch(e => { console.error(e); process.exit(1); });
