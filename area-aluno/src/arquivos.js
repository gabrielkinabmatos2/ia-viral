import { PASTA } from '../conteudo/pasta.js';
// Vídeos e materiais ficam cortados em pedaços de 4 MB (limite do Cloudflare é 25 MB por arquivo).
// Aqui eles são servidos como um arquivo só, com "Range", que o iPhone exige para tocar e pular.
export async function servir(req, env, nome, tipo, baixar) {
  const origem = new URL(req.url).origin;
  const im = await env.ASSETS.fetch(new Request(`${origem}/privado/${PASTA}/${nome}/info.json`));
  if (!im.ok) return new Response('Arquivo não encontrado', { status: 404 });
  const { tamanho, pedaco } = await im.json();
  let ini = 0, fim = tamanho - 1, parcial = false;
  const r = (req.headers.get('Range') || '').match(/^bytes=(\d*)-(\d*)$/);
  if (r && (r[1] || r[2])) {
    if (r[1]) { ini = +r[1]; if (r[2]) fim = Math.min(+r[2], fim); } else ini = Math.max(0, tamanho - +r[2]);
    if (ini >= tamanho || ini > fim) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${tamanho}` } });
    parcial = true;
  }
  const h = new Headers({ 'Content-Type': tipo, 'Accept-Ranges': 'bytes', 'Content-Length': String(fim - ini + 1), 'Cache-Control': 'private, max-age=3600', 'X-Content-Type-Options': 'nosniff' });
  if (parcial) h.set('Content-Range', `bytes ${ini}-${fim}/${tamanho}`);
  if (baixar) h.set('Content-Disposition', `attachment; filename="${baixar}"`);
  const status = parcial ? 206 : 200;
  if (req.method === 'HEAD') return new Response(null, { status, headers: h });
  const { readable, writable } = new FixedLengthStream(fim - ini + 1);
  (async () => {
    for (let i = Math.floor(ini / pedaco); i <= Math.floor(fim / pedaco); i++) {
      const p = await env.ASSETS.fetch(new Request(`${origem}/privado/${PASTA}/${nome}/${String(i).padStart(3, '0')}.bin`));
      if (!p.ok) throw Error('pedaço ' + i);
      const a = Math.max(0, ini - i * pedaco), b = Math.min(pedaco, fim - i * pedaco + 1), inteiro = a === 0 && b >= Math.min(pedaco, tamanho - i * pedaco);
      if (inteiro) await p.body.pipeTo(writable, { preventClose: true });
      else { const w = writable.getWriter(); await w.write(new Uint8Array(await p.arrayBuffer()).subarray(a, b)); w.releaseLock(); }
    }
    await writable.close();
  })().catch(e => writable.abort(e).catch(() => {}));
  return new Response(readable, { status, headers: h });
}
