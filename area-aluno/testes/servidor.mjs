// Testa o servidor de verdade (wrangler dev). Uso: node testes/servidor.mjs http://localhost:8787
import { createHmac, createHash } from 'node:crypto'; import fs from 'node:fs';
const B = process.argv[2] || 'http://localhost:8787'; let ok = 0, ruim = 0;
const t = (n, c, extra = '') => { c ? ok++ : (ruim++, console.log('FALHOU:', n, extra)); };
class Nav { constructor() { this.c = {}; } async q(p, d, h = {}) { const r = await fetch(B + p, { redirect: 'manual', method: d ? 'POST' : 'GET', headers: { ...(d ? { 'Content-Type': 'application/json' } : {}), Cookie: Object.entries(this.c).map(x => x.join('=')).join('; '), ...h }, body: d ? JSON.stringify(d) : undefined }); for (const s of r.headers.getSetCookie()) { const [k, v] = s.split(';')[0].split('='); if (v) this.c[k] = v; else delete this.c[k]; } r.j = await r.clone().json().catch(() => null); return r; } }
const TOK = 'tok123', N = Date.now();
const kiwi = async (corpo, tok = TOK) => { const c = JSON.stringify(corpo), s = createHmac('sha1', tok).update(c).digest('hex'); const r = await fetch(`${B}/api/kiwify?signature=${s}`, { method: 'POST', body: c, headers: { 'Content-Type': 'application/json' } }); return { s: r.status, ...(await r.json()) }; };
const compra = (id, email, prod, pid, ev = 'order_approved', st = 'paid') => ({ order_id: id, order_status: st, webhook_event_type: ev, Product: { product_id: pid, product_name: prod }, Customer: { full_name: 'Maria <b>Teste</b>', email } });
const adm = new Nav(), a = new Nav(); let r;
r = await a.q('/api/eu'); t('sem login 401', r.status === 401);
r = await adm.q('/api/admin/dados'); t('painel fechado', r.status === 401);
r = await adm.q('/api/admin/entrar', { senha: 'errada' }); t('painel senha errada', r.status === 401);
r = await adm.q('/api/admin/entrar', { senha: 'painel-teste' }); t('painel entra', r.status === 200, r.status);
r = await adm.q('/api/admin/token', { token: TOK }); t('token', r.status === 200);
const E1 = `maria${N}@gmail.com`, E2 = `joao${N}@gmail.com`;
t('assinatura errada', (await kiwi(compra('x' + N, E1, 'Editor com IA', 'p1'), 'outro')).s === 401);
t('ebook não libera', (await kiwi(compra('eb' + N, E1, 'O Código da Internet', 'e' + N))).resultado === 'produto não reconhecido');
r = await a.q('/api/entrar', { email: E1, senha: `maria${N}123` }); t('sem compra não entra', r.status === 401);
t('compra editor', (await kiwi(compra('a' + N, ' ' + E1.toUpperCase(), 'Editor com IA', 'p1'))).resultado === 'liberado: editor');
r = await a.q('/api/entrar', { email: E1, senha: 'maria123' }); t('senha errada', r.status === 401);
r = await a.q('/api/entrar', { email: E1.toUpperCase(), senha: `maria${N}123` }); t('senha automática entra', r.status === 200 && r.j.primeiroAcesso); t('só o curso comprado, mais o bônus', r.j.cursos?.map(c => c.id).join() === 'editor,claude' && r.j.cursos[0].id === 'editor');
t('cookie protegido', /HttpOnly/.test(r.headers.getSetCookie()[0]) && /Secure/.test(r.headers.getSetCookie()[0]));
r = await a.q('/api/senha', { nova: '123' }); t('senha curta', r.status === 400); r = await a.q('/api/senha', { nova: `maria${N}123` }); t('não aceita a automática', r.status === 400);
const velho = { ...a.c }; r = await a.q('/api/senha', { nova: 'Minha Senha 9', nome: 'Maria da Silva' }); t('troca senha', r.status === 200);
const v = new Nav(); v.c = velho; t('sessão antiga cai', (await v.q('/api/eu')).status === 401);
t('automática não vale mais', (await new Nav().q('/api/entrar', { email: E1, senha: `maria${N}123` })).status === 401); t('nova vale', (await new Nav().q('/api/entrar', { email: E1, senha: 'Minha Senha 9' })).status === 200);
t('trocar sem a atual', (await a.q('/api/senha', { nova: 'outra senha' })).status === 400); t('conferir', (await a.q('/api/conferir', { senha: 'Minha Senha 9' })).status === 200);
// vídeo
t('vídeo sem login', (await fetch(B + '/video/editor-1')).status === 401); t('curso não comprado', (await a.q('/video/clone-1')).status === 403);
const orig = fs.readFileSync(new URL('../../curso-editor/entrega/aula1.mp4', import.meta.url)), sha = b => createHash('sha1').update(b).digest('hex');
r = await a.q('/video/editor-1'); let b = Buffer.from(await r.arrayBuffer()); t('vídeo inteiro igual', r.status === 200 && sha(b) === sha(orig), r.status + ' ' + b.length);
for (const [x, y] of [[0, 1], [4194300, 4194310], [100, 9000000], [orig.length - 50, orig.length - 1], [4194304, 8388607]]) { r = await a.q('/video/editor-1', null, { Range: `bytes=${x}-${y}` }); b = Buffer.from(await r.arrayBuffer()); t(`range ${x}-${y}`, r.status === 206 && b.equals(orig.subarray(x, y + 1)) && r.headers.get('content-range') === `bytes ${x}-${y}/${orig.length}`, r.status + ' ' + b.length); }
r = await a.q('/video/editor-1', null, { Range: 'bytes=-500' }); b = Buffer.from(await r.arrayBuffer()); t('range final', b.equals(orig.subarray(-500))); r = await a.q('/video/editor-1', null, { Range: `bytes=${orig.length}-` }); t('range fora', r.status === 416);
r = await a.q('/arquivo/pacote-sfx'); t('pacote', r.status === 200 && Buffer.from(await r.arrayBuffer()).subarray(0, 2).toString() === 'PK'); t('pacote sem login', (await fetch(B + '/arquivo/pacote-sfx')).status === 401);
const pasta = fs.readFileSync(new URL('../conteudo/pasta.js', import.meta.url), 'utf8').match(/'(\w+)'/)[1];
for (const p of [`/privado/${pasta}/aula1/000.bin`, `/%70rivado/${pasta}/aula1/000.bin`, `//privado/${pasta}/aula1/000.bin`, `/x/../privado/${pasta}/aula1/info.json`, `/Privado/${pasta}/aula1/000.bin`]) { const s = (await fetch(B + p)).status; if (s === 200) console.log('aviso: aberto só para quem sabe o nome secreto:', p.replace(pasta, '…')); if (p.startsWith('/privado')) t('pasta fechada', s === 404); }
// progresso e certificado
t('progresso de outro curso', (await a.q('/api/progresso', { aula: 'clone-1', feita: true })).status === 403); r = await a.q('/api/certificado', { curso: 'editor', nome: 'Maria da Silva' }); t('certificado cedo', r.status === 400);
for (let i = 0; i < 6; i++) { await a.q('/api/progresso', { aula: 'editor-' + i, segundos: 12 }); await a.q('/api/progresso', { aula: 'editor-' + i, feita: true }); } r = await a.q('/api/eu'); t('segundos guardados', r.j.progresso['editor-2'].segundos === 12 && r.j.progresso['editor-2'].feita);
r = await a.q('/api/certificado', { curso: 'editor', nome: 'Maria da Silva' }); const cod = r.j.codigo; t('certificado', r.status === 200 && /^[0-9A-F]{10}$/.test(cod)); r = await a.q('/api/certificado', { curso: 'editor', nome: 'Outro' }); t('não muda', r.j.codigo === cod && r.j.nome === 'Maria da Silva');
r = await fetch(B + '/api/verificar?codigo=' + cod.toLowerCase()); t('verificar', (await r.json()).curso === 'Editor com IA'); t('código falso', (await fetch(B + '/api/verificar?codigo=AAA')).status === 404); r = await a.q('/c/' + cod); t('link do certificado', r.status === 302);
// bônus: vem junto, baixa as skills, não trava nem gera certificado
{ const { CURSOS } = await import('../conteudo/aulas.js'), bo = CURSOS.find(c => c.bonus), cr = (await import('node:zlib')).crc32;
  t('certificado saiu sem o bônus feito', !!cod); r = await a.q('/api/certificado', { curso: 'claude', nome: 'Maria da Silva' }); t('bônus sem certificado', r.status === 400, r.status);
  for (const x of bo.aulas.flatMap(y => y.arquivos || [])) { r = await a.q('/arquivo/' + x.id); const g = Buffer.from(await r.arrayBuffer()); t('skill ' + x.id, r.status === 200 && g.equals(fs.readFileSync(new URL(`../entrega-arquivos/${x.id}.zip`, import.meta.url))) && r.headers.get('Content-Disposition')?.includes(x.nome)); }
  for (const x of bo.aulas) { r = await a.q('/video/' + x.id, null, { Range: 'bytes=0-99' }); t('vídeo ' + x.id, r.status === 206); await r.arrayBuffer(); }
  t('skill sem login', (await fetch(B + '/arquivo/skill-melhorar-pedido')).status === 401); t('progresso do bônus', (await a.q('/api/progresso', { aula: 'claude-1', feita: true })).status === 200);
  r = await adm.q('/api/admin/dados'); t('painel não oferece o bônus', r.j.cursos.map(c => c.id).join() === 'editor,clone'); }
// segundo curso, reembolso
await kiwi(compra('b' + N, E1, 'Criando seu Clone de IA', 'p2')); r = await a.q('/api/eu'); t('dois cursos e o bônus uma vez só', r.j.cursos.map(c => c.id).join() === 'editor,clone,claude');
t('repetido não duplica', (await kiwi(compra('b' + N, E1, 'Criando seu Clone de IA', 'p2'))).s === 200);
await kiwi(compra('a' + N, E1, 'Editor com IA', 'p1', 'order_refunded', 'refunded')); r = await a.q('/api/eu'); t('reembolso tira só um', r.j.cursos.map(c => c.id).join() === 'clone,claude'); t('bônus continua com um curso', (await a.q('/video/claude-1', null, { Range: 'bytes=0-9' })).status === 206); t('vídeo fecha', (await a.q('/video/editor-1')).status === 403);
t('aprovação atrasada', (await kiwi(compra('a' + N, E1, 'Editor com IA', 'p1'))).resultado.includes('reembolsado')); await kiwi(compra('b' + N, E1, 'x', 'p2', 'chargeback', 'chargedback')); r = await new Nav().q('/api/entrar', { email: E1, senha: 'Minha Senha 9' }); t('sem curso explica', r.status === 403);
t('combo', (await kiwi(compra('c' + N, E2, 'Clone de IA + Editor com IA', 'p3'))).resultado === 'liberado: clone + editor'); t('pix esperando', (await kiwi(compra('w' + N, E2, 'Editor com IA', 'p1', 'pix_created', 'waiting_payment'))).resultado.startsWith('sem ação'));
// painel: ligar produto desconhecido e liberar na mão
const E3 = `ana${N}@gmail.com`; await kiwi(compra('d' + N, E3, 'Pacotão', 'z' + N)); r = await adm.q('/api/admin/dados'); const av = r.j.avisos.find(x => x.produto === 'z' + N); r = await adm.q('/api/admin/produto', { aviso: av.id, cursos: ['clone', 'editor'] }); t('ligar produto libera atrasados', r.j.liberados === 1, JSON.stringify(r.j));
const c = new Nav(); r = await c.q('/api/entrar', { email: E3, senha: `ana${N}123` }); t('entrou depois', r.j?.cursos?.length === 3); await adm.q('/api/admin/aluno', { email: E3, cursos: ['editor'] }); r = await c.q('/api/eu'); t('painel tira um curso', r.j.cursos.length === 2); await adm.q('/api/admin/aluno', { email: E3, cursos: ['editor', 'clone'] }); r = await c.q('/api/eu'); t('painel devolve', r.j.cursos.length === 3); await adm.q('/api/admin/aluno', { email: E3, cursos: [] }); r = await c.q('/api/eu'); t('painel tira tudo', r.j.cursos.length === 0);
await adm.q('/api/admin/aluno', { email: E3, cursos: ['editor'] }); await c.q('/api/senha', { nova: 'abcdef1' }); r = await adm.q('/api/admin/zerarSenha', { email: E3 }); t('zerar', r.j.senha === `ana${N}123` && (await c.q('/api/eu')).status === 401); t('aluno não abre painel', (await a.q('/api/admin/dados')).status === 401); t('rota estranha', (await a.q('/api/constructor')).status === 404 && (await adm.q('/api/admin/constructor')).status === 404);
await adm.q('/api/admin/apagar', { email: E3 }); r = await adm.q('/api/admin/dados'); t('apagar', !r.j.alunos.some(x => x.email === E3));
let s; for (let i = 0; i < 9; i++) s = (await new Nav().q('/api/entrar', { email: E2, senha: 'x' + i })).status; t('trava após 8 erros', s === 429, s);
console.log(`${ok} passaram, ${ruim} falharam`); process.exit(ruim ? 1 : 0);
