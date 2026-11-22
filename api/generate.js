/**
 * IA VIRAL · rota de IA (Vercel Function)
 *
 *   GET  /api/generate                    -> {"ok": true|false, "model": "..."}  (saúde)
 *   POST /api/generate {"prompt": "..."}  -> streaming NDJSON, uma linha por evento:
 *        {"d":"trecho de texto"} ... {"s":"end_turn"}   ou   {"e":"codigo_do_erro"}
 *
 * A chave fica SOMENTE na variável de ambiente ANTHROPIC_API_KEY
 * (Vercel > Project > Settings > Environment Variables). Ela nunca vai para o navegador.
 *
 * Ajustes opcionais (variáveis de ambiente):
 *   ANTHROPIC_MODEL   modelo usado (padrão: claude-haiku-5-5; ex.: claude-sonnet-5-5)
 *   MAX_TOKENS        tamanho máximo da resposta (padrão: 1800)
 *   RATE_PER_MIN      gerações por minuto por visitante (padrão: 6)
 *   RATE_PER_DAY      gerações por dia por visitante (padrão: 80)
 *   GLOBAL_PER_DAY    teto diário por instância do servidor (padrão: 2000)
 *   ALLOWED_ORIGINS   sites autorizados, separados por vírgula
 */
'use strict';

const num = (v, def, min, max) => {
  const n = parseInt(v, 10);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : def;
};

const API_URL = (process.env.ANTHROPIC_BASE_URL || 'https://api.anthropic.com').replace(/\/+$/, '') + '/v1/messages';
const MODEL = (process.env.ANTHROPIC_MODEL || 'claude-haiku-5-5').trim();
const MAX_TOKENS = num(process.env.MAX_TOKENS, 1800, 256, 8000);
const MAX_PROMPT_CHARS = num(process.env.MAX_PROMPT_CHARS, 12000, 500, 100000);
const PER_MIN = num(process.env.RATE_PER_MIN, 6, 1, 600);
const PER_DAY = num(process.env.RATE_PER_DAY, 80, 1, 100000);
const GLOBAL_PER_DAY = num(process.env.GLOBAL_PER_DAY, 2000, 1, 1000000);
const ORIGINS = (process.env.ALLOWED_ORIGINS || 'https://gabrielkinabmatos2.github.io')
  .split(',').map(s => s.trim().replace(/\/+$/, '')).filter(Boolean);

const SYSTEM = [
  'Você é o motor de IA do site IA VIRAL, criado por Gabriel KM para criadores de conteúdo.',
  'Você ajuda a criar prompts, roteiros, ideias de vídeos, legendas, ganchos e personagens com IA.',
  'Responda sempre em português do Brasil, de forma direta, prática e pronta para usar, seguindo exatamente o formato pedido.',
  'Se o pedido não tiver relação com criação de conteúdo, marketing ou IA criativa, diga em uma frase que o site é focado nisso.'
].join(' ');

/* ---------- limite de uso (por instância; o teto real de gasto fica no Console da Anthropic) ---------- */
const buckets = new Map();
let globalDay = '', globalCount = 0;
const today = () => new Date().toISOString().slice(0, 10);

function rateLimited(ip) {
  const now = Date.now(), day = today();
  if (globalDay !== day) { globalDay = day; globalCount = 0; }
  if (globalCount >= GLOBAL_PER_DAY) return true;
  let b = buckets.get(ip);
  if (!b || b.day !== day) { b = { day, n: 0, recent: [] }; buckets.set(ip, b); }
  b.recent = b.recent.filter(t => now - t < 60000);
  if (b.recent.length >= PER_MIN || b.n >= PER_DAY) return true;
  b.recent.push(now); b.n++; globalCount++;
  if (buckets.size > 10000) {
    for (const [k, v] of buckets) if (v.day !== day || !v.recent.length) buckets.delete(k);
  }
  return false;
}

function clientIp(req) {
  const h = req.headers || {};
  const ip = h['x-real-ip'] || String(h['x-forwarded-for'] || '').split(',')[0] || (req.socket && req.socket.remoteAddress) || 'desconhecido';
  return String(ip).trim();
}

/* ---------- utilitários HTTP ---------- */
function cors(req, res) {
  const origin = String(req.headers.origin || '').replace(/\/+$/, '');
  const ok = !!origin && ORIGINS.includes(origin);
  if (ok) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.setHeader('Access-Control-Max-Age', '86400');
  }
  return ok;
}

function json(res, status, obj) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(obj));
}

async function readBody(req) {
  let b;
  try { b = req.body; } catch (e) { return null; }
  if (b && typeof b === 'object' && !Buffer.isBuffer(b)) return b;
  if (Buffer.isBuffer(b)) b = b.toString('utf8');
  if (typeof b === 'string') { try { return JSON.parse(b); } catch (e) { return null; } }
  const chunks = []; let size = 0;
  for await (const c of req) { size += c.length; if (size > 300000) return null; chunks.push(c); }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); } catch (e) { return null; }
}

function mapUpstream(status, type, msg) {
  if (status === 429 || type === 'rate_limit_error') return 'rate_limited';
  if (status === 529 || type === 'overloaded_error') return 'overloaded';
  if (/credit balance|billing/i.test(msg)) return 'unavailable';
  if (status === 401 || status === 403 || status === 404 || type === 'authentication_error' || type === 'permission_error' || type === 'not_found_error') return 'unavailable';
  if (/prompt is too long|too many tokens/i.test(msg)) return 'prompt_too_large';
  return 'upstream_error';
}

/* ---------- rota ---------- */
module.exports = async function handler(req, res) {
  const allowed = cors(req, res);
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method === 'OPTIONS') { res.statusCode = allowed ? 204 : 403; return res.end(); }
  if (req.method === 'GET') return json(res, 200, { ok: !!process.env.ANTHROPIC_API_KEY, model: MODEL });
  if (req.method !== 'POST') return json(res, 405, { error: 'method_not_allowed' });
  if (!allowed) return json(res, 403, { error: 'origin_not_allowed' });

  const KEY = process.env.ANTHROPIC_API_KEY;
  if (!KEY) return json(res, 503, { error: 'unavailable' });

  if (rateLimited(clientIp(req))) { res.setHeader('Retry-After', '60'); return json(res, 429, { error: 'rate_limited' }); }

  const body = await readBody(req).catch(() => null);
  const prompt = body && typeof body.prompt === 'string' ? body.prompt.trim() : '';
  if (!prompt) return json(res, 400, { error: 'empty_prompt' });
  if (prompt.length > MAX_PROMPT_CHARS) return json(res, 413, { error: 'prompt_too_large' });

  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 55000);
  res.on('close', () => { if (!res.writableEnded) ctl.abort(); });

  let up;
  try {
    up = await fetch(API_URL, {
      method: 'POST',
      headers: { 'x-api-key': KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: MAX_TOKENS,
        system: SYSTEM,
        stream: true,
        messages: [{ role: 'user', content: prompt }]
      }),
      signal: ctl.signal
    });
  } catch (e) {
    clearTimeout(timer);
    console.error('[ia] falha de rede com a Anthropic:', e && e.name);
    return json(res, 502, { error: 'network' });
  }

  if (!up.ok) {
    clearTimeout(timer);
    let info = {};
    try { info = await up.json(); } catch (e) { /* corpo vazio */ }
    const type = info && info.error && info.error.type;
    const msg = String((info && info.error && info.error.message) || '');
    console.error('[ia] anthropic respondeu', up.status, type || '', msg.slice(0, 200));
    return json(res, up.status === 429 ? 429 : 502, { error: mapUpstream(up.status, type, msg) });
  }

  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
  const send = o => { try { res.write(JSON.stringify(o) + '\n'); } catch (e) { /* cliente saiu */ } };

  const reader = up.body.getReader();
  const dec = new TextDecoder();
  let buf = '', stop = null, failed = false;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true }).replace(/\r/g, '');
      let i;
      while ((i = buf.indexOf('\n\n')) >= 0) {
        const block = buf.slice(0, i);
        buf = buf.slice(i + 2);
        for (const line of block.split('\n')) {
          if (!line.startsWith('data:')) continue;
          let ev;
          try { ev = JSON.parse(line.slice(5).trim()); } catch (e) { continue; }
          if (ev.type === 'content_block_delta' && ev.delta && ev.delta.type === 'text_delta') {
            send({ d: ev.delta.text });
          } else if (ev.type === 'message_delta' && ev.delta && ev.delta.stop_reason) {
            stop = ev.delta.stop_reason;
          } else if (ev.type === 'error') {
            failed = true;
            const t = ev.error && ev.error.type;
            console.error('[ia] erro no streaming:', t);
            send({ e: t === 'overloaded_error' ? 'overloaded' : 'stream_error' });
          }
        }
      }
    }
  } catch (e) {
    if (!ctl.signal.aborted) { failed = true; send({ e: 'stream_error' }); }
  } finally {
    clearTimeout(timer);
  }
  if (!failed) send({ s: stop || 'end_turn' });
  res.end();
};
