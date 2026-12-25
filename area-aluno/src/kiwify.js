// Aviso (webhook) da Kiwify: compra aprovada libera, reembolso e chargeback tiram só o que aquele pedido liberou.
import { hmac, iguais, limpaEmail, emailValido } from './seguranca.js';
import { agora, garantirAluno } from './banco.js';

const APROVA = ['order_approved', 'compra_aprovada', 'paid', 'approved'];
const TIRA = ['order_refunded', 'compra_reembolsada', 'chargeback', 'refunded', 'chargedback'];

export async function assinaturaValida(cru, dados, assinatura, token) {
  if (!assinatura || !token) return false;
  // a conta normal é sobre o corpo cru; as outras cobrem o caso de o texto chegar reformatado
  const textos = [cru, JSON.stringify(dados), dados.order ? JSON.stringify(dados.order) : null].filter(Boolean);
  for (const t of textos) if (iguais(await hmac('SHA-1', token, t), assinatura.toLowerCase())) return true;
  return false;
}
/** Descobre o curso pelo nome do produto. O e-book e outros produtos da conta não liberam nada. */
export function cursosPeloNome(nome) {
  const n = String(nome || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), c = [];
  if (/\bclones?\b/.test(n)) c.push('clone');
  if (/\b(editor|edicao)\b/.test(n)) c.push('editor');
  return c;
}
export function ler(dados) {
  const o = dados.order || dados, p = o.Product || o.product || {}, cl = o.Customer || o.customer || {};
  const evento = String(o.webhook_event_type || dados.webhook_event_type || dados.event || '').toLowerCase();
  const estado = String(o.order_status || o.status || '').toLowerCase();
  const chave = evento || estado;
  return {
    tipo: chave, acao: TIRA.includes(evento) || TIRA.includes(estado) ? 'tirar' : APROVA.includes(evento) || (!evento && APROVA.includes(estado)) ? 'liberar' : 'nada',
    pedido: String(o.order_id || o.id || ''), email: limpaEmail(cl.email), nome: cl.full_name || cl.name || cl.first_name || null,
    produto: String(p.product_id || p.id || ''), nomeProduto: String(p.product_name || p.name || ''),
  };
}
export async function aplicar(DB, a) {
  if (a.acao === 'nada') return 'sem ação para este tipo de aviso';
  if (!a.pedido) return 'erro: aviso sem número do pedido';
  if (a.acao === 'tirar') {
    // grava mesmo sem o pedido existir: se a aprovação chegar atrasada, ela não libera de novo
    await DB.prepare(`INSERT INTO pedidos VALUES (?,?,'','kiwify',?,0,?) ON CONFLICT(id) DO UPDATE SET ativo=0, atualizado=excluded.atualizado`)
      .bind(a.pedido, a.email, a.nomeProduto, agora()).run();
    return 'acesso retirado';
  }
  if (!emailValido(a.email)) return 'erro: aviso sem e-mail do comprador';
  const m = a.produto ? await DB.prepare('SELECT cursos FROM produtos WHERE id=?').bind(a.produto).first() : null;
  const cursos = m ? m.cursos.split(',').filter(Boolean) : cursosPeloNome(a.nomeProduto);
  if (!cursos.length) return m ? 'produto que não é curso' : 'produto não reconhecido';
  const ja = await DB.prepare('SELECT ativo, cursos FROM pedidos WHERE id=?').bind(a.pedido).first();
  if (ja && !ja.ativo) return 'pedido já reembolsado, não liberou';
  await garantirAluno(DB, a.email, a.nome);
  await DB.prepare(`INSERT INTO pedidos VALUES (?,?,?,'kiwify',?,1,?) ON CONFLICT(id) DO UPDATE SET cursos=excluded.cursos, atualizado=excluded.atualizado`)
    .bind(a.pedido, a.email, cursos.join(','), a.nomeProduto, agora()).run();
  return 'liberado: ' + cursos.join(' + ');
}
export async function registrar(DB, a, resultado) {
  await DB.batch([
    DB.prepare('INSERT INTO avisos (quando,tipo,email,pedido,produto,nome_produto,resultado) VALUES (?,?,?,?,?,?,?)').bind(agora(), a.tipo || '', a.email || '', a.pedido || '', a.produto || '', a.nomeProduto || '', resultado),
    DB.prepare('DELETE FROM avisos WHERE id < (SELECT MAX(id) FROM avisos) - 500'),
  ]);
}
