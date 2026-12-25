// Senhas, sessões e assinaturas. Só usa a criptografia que já vem no Cloudflare Workers.
const te = new TextEncoder();
export const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
export const aleatorio = (n = 32) => hex(crypto.getRandomValues(new Uint8Array(n)));

/** Compara dois textos sem revelar, pelo tempo, onde eles diferem. */
export function iguais(a, b) {
  const x = te.encode(String(a)), y = te.encode(String(b));
  let d = x.length ^ y.length;
  for (let i = 0; i < x.length; i++) d |= x[i] ^ (y[i % (y.length || 1)] ?? 0);
  return d === 0;
}
export async function sha256(t) { return hex(await crypto.subtle.digest('SHA-256', te.encode(t))); }
export async function hmac(alg, chave, texto) {
  const k = await crypto.subtle.importKey('raw', te.encode(chave), { name: 'HMAC', hash: alg }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', k, te.encode(texto)));
}
// 20 mil voltas cabe no tempo de processador do plano gratuito; o SEGREDO (fora do banco) reforça.
export async function hashSenha(senha, sal, segredo = '') {
  const base = segredo ? await hmac('SHA-256', segredo, senha) : senha;
  const k = await crypto.subtle.importKey('raw', te.encode(base), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: te.encode(sal), iterations: 20000 }, k, 256));
}
/** Senha automática: o que vem antes do @, mais 123. */
export const senhaPadrao = email => email.split('@')[0] + '123';
export const limpaEmail = e => String(e || '').trim().toLowerCase();
export const emailValido = e => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) && e.length < 200;
export function cookie(req, nome) {
  const m = (req.headers.get('Cookie') || '').match(new RegExp('(?:^|;\\s*)' + nome + '=([^;]+)'));
  return m ? m[1] : null;
}
