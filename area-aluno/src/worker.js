import { CURSOS } from '../conteudo/aulas.js';
import { aleatorio, sha256, hashSenha, iguais, senhaPadrao, limpaEmail, emailValido, cookie } from './seguranca.js';
import { preparar, agora, ajuste, gravarAjuste, garantirAluno, cursosDe } from './banco.js';
import { assinaturaValida, ler, aplicar, registrar } from './kiwify.js';
import { servir } from './arquivos.js';

// O bônus não se vende separado: ele vem junto com qualquer curso ativo, então fica fora do painel e da Kiwify.
const DIA = 86400e3, IDS = CURSOS.filter(c => !c.bonus).map(c => c.id), BONUS = CURSOS.filter(c => c.bonus).map(c => c.id);
const json = (d, status = 200, extra = {}) => new Response(JSON.stringify(d), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extra } });
const erro = (msg, status = 400) => json({ erro: msg }, status);
class Falha extends Error { constructor(m, s = 400) { super(m); this.s = s; } }
const AULAS = Object.fromEntries(CURSOS.flatMap(c => c.aulas.map(a => [a.id, { ...a, curso: c.id }])));

async function corpo(req) {
  if (!(req.headers.get('Content-Type') || '').includes('application/json')) throw new Falha('Pedido inválido');
  try { return await req.json(); } catch { throw new Falha('Pedido inválido'); }
}
async function abrirSessao(env, aluno, admin = 0) {
  const t = aleatorio(), dias = admin ? 7 : 90;
  await env.DB.batch([
    env.DB.prepare('INSERT INTO sessoes VALUES (?,?,?,?)').bind(await sha256(t), aluno, admin, Date.now() + dias * DIA),
    env.DB.prepare('DELETE FROM sessoes WHERE expira<?').bind(Date.now()),
  ]);
  return { 'Set-Cookie': `${admin ? 'adm' : 'ses'}=${t}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${dias * 86400}` };
}
async function quem(env, req, admin = false) {
  const t = cookie(req, admin ? 'adm' : 'ses');
  if (!t) return null;
  const s = await env.DB.prepare('SELECT * FROM sessoes WHERE token=? AND admin=? AND expira>?').bind(await sha256(t), admin ? 1 : 0, Date.now()).first();
  if (!s) return null;
  return admin ? s : env.DB.prepare('SELECT * FROM alunos WHERE id=?').bind(s.aluno).first();
}
/** Trava depois de muitas senhas erradas: 8 por e-mail e 40 por conexão, a cada 15 minutos. */
async function podeTentar(env, chaves) {
  const desde = Date.now() - 15 * 60e3;
  for (const [k, max] of chaves) {
    const { n } = await env.DB.prepare('SELECT COUNT(*) n FROM tentativas WHERE chave=? AND quando>?').bind(k, desde).first();
    if (n >= max) throw new Falha('Muitas tentativas. Espere 15 minutos e tente de novo.', 429);
  }
}
const errou = (env, chaves) => env.DB.batch([...chaves.map(([k]) => env.DB.prepare('INSERT INTO tentativas VALUES (?,?)').bind(k, Date.now())), env.DB.prepare('DELETE FROM tentativas WHERE quando<?').bind(Date.now() - DIA)]);
async function senhaCerta(env, al, senha) {
  if (!al.senha) return iguais(senha.trim().toLowerCase(), senhaPadrao(al.email));
  return iguais(await hashSenha(senha, al.sal, env.SEGREDO), al.senha);
}
/** Cursos comprados mais o bônus. */
async function acessoDe(env, email) { const ids = await cursosDe(env.DB, email); return ids.length ? [...ids, ...BONUS] : ids; }
async function estado(env, al) {
  const ids = await acessoDe(env, al.email);
  const { results: pr } = await env.DB.prepare('SELECT aula, feita, segundos FROM progresso WHERE aluno=?').bind(al.id).all();
  const { results: ce } = await env.DB.prepare('SELECT codigo, curso, nome, emitido FROM certificados WHERE aluno=?').bind(al.id).all();
  return { email: al.email, nome: al.nome, primeiroAcesso: !al.senha, cursos: CURSOS.filter(c => ids.includes(c.id)), progresso: Object.fromEntries(pr.map(p => [p.aula, { feita: p.feita, segundos: p.segundos }])), certificados: ce };
}
async function exigirAula(env, al, id) {
  const a = AULAS[id];
  if (!a || !(await acessoDe(env, al.email)).includes(a.curso)) throw new Falha('Esta aula não está no seu plano', 403);
  return a;
}
const ESTADO_SEM_CURSO = 'Este e-mail não tem um curso ativo. Use o mesmo e-mail da compra ou chame o Gabriel no WhatsApp.';

const ALUNO = {
  async eu(env, al) { return json(await estado(env, al)); },
  async senha(env, al, d) {
    const n = String(d.nova || '');
    if (n.length < 6) throw new Falha('A senha nova precisa ter pelo menos 6 letras ou números');
    if (n.length > 100) throw new Falha('A senha é grande demais');
    if (iguais(n.toLowerCase(), senhaPadrao(al.email))) throw new Falha('Escolha uma senha diferente da automática');
    // no primeiro acesso a pessoa acabou de digitar a senha automática; depois, precisa confirmar a atual
    if (al.senha) { const k = [['s:' + al.id, 8]]; await podeTentar(env, k); if (!(await senhaCerta(env, al, String(d.atual || '')))) { await errou(env, k); throw new Falha('A senha atual não confere'); } }
    const nome = String(d.nome || '').trim().replace(/\s+/g, ' ').slice(0, 80), sal = aleatorio(16);
    await env.DB.prepare('UPDATE alunos SET senha=?, sal=?, nome=COALESCE(NULLIF(?,\'\'), nome) WHERE id=?').bind(await hashSenha(n, sal, env.SEGREDO), sal, nome, al.id).run();
    // derruba os outros aparelhos e abre uma sessão nova neste
    await env.DB.prepare('DELETE FROM sessoes WHERE aluno=? AND admin=0').bind(al.id).run();
    return json({ ok: true }, 200, await abrirSessao(env, al.id));
  },
  async conferir(env, al, d) {
    const k = [['s:' + al.id, 8]]; await podeTentar(env, k);
    if (!(await senhaCerta(env, al, String(d.senha || '')))) { await errou(env, k); throw new Falha('A senha não confere'); }
    return json({ ok: true });
  },
  async progresso(env, al, d) {
    const a = await exigirAula(env, al, d.aula), s = Math.max(0, Math.min(36000, +d.segundos || 0));
    if (d.feita === undefined) await env.DB.prepare('INSERT INTO progresso VALUES (?,?,NULL,?) ON CONFLICT(aluno,aula) DO UPDATE SET segundos=excluded.segundos').bind(al.id, a.id, s).run();
    else await env.DB.prepare('INSERT INTO progresso VALUES (?,?,?,0) ON CONFLICT(aluno,aula) DO UPDATE SET feita=excluded.feita').bind(al.id, a.id, d.feita ? agora() : null).run();
    return json({ ok: true });
  },
  async certificado(env, al, d) {
    const c = CURSOS.find(x => x.id === d.curso);
    if (!c || !(await acessoDe(env, al.email)).includes(c.id)) throw new Falha('Este curso não está no seu plano', 403);
    if (c.bonus) throw new Falha('O bônus não tem certificado');
    const ja = await env.DB.prepare('SELECT codigo,curso,nome,emitido FROM certificados WHERE aluno=? AND curso=?').bind(al.id, c.id).first();
    if (ja) return json(ja);
    const { results } = await env.DB.prepare('SELECT aula FROM progresso WHERE aluno=? AND feita IS NOT NULL').bind(al.id).all(), f = results.map(r => r.aula);
    const falta = c.aulas.filter(a => !f.includes(a.id));
    if (falta.length) throw new Falha(`Falta concluir: ${falta.map(a => a.titulo).join(', ')}`);
    const nome = String(d.nome || '').trim().replace(/\s+/g, ' ').slice(0, 60);
    if (nome.length < 3) throw new Falha('Escreva o seu nome completo');
    const ce = { codigo: aleatorio(5).toUpperCase(), curso: c.id, nome, emitido: agora() };
    await env.DB.prepare('INSERT INTO certificados VALUES (?,?,?,?,?)').bind(ce.codigo, al.id, ce.curso, ce.nome, ce.emitido).run();
    return json(ce);
  },
};

const lerCursos = v => { const c = (Array.isArray(v) ? v : []).filter(x => IDS.includes(x)); return c.sort(); };
const ADMIN = {
  async dados(env) {
    const [al, pe, pr, av, ce] = await env.DB.batch([
      'SELECT id,email,nome,criado,senha IS NOT NULL AS entrou FROM alunos ORDER BY id DESC LIMIT 1000', 'SELECT id,email,cursos,origem,produto,ativo,atualizado FROM pedidos',
      'SELECT aluno, COUNT(*) n FROM progresso WHERE feita IS NOT NULL GROUP BY aluno', 'SELECT * FROM avisos ORDER BY id DESC LIMIT 60', 'SELECT aluno, COUNT(*) n FROM certificados GROUP BY aluno'].map(s => env.DB.prepare(s)));
    const m = (r, k) => Object.fromEntries(r.results.map(x => [x[k], x.n]));
    const P = m(pr, 'aluno'), C = m(ce, 'aluno');
    return json({ alunos: al.results.map(a => ({ ...a, feitas: P[a.id] || 0, certificados: C[a.id] || 0, pedidos: pe.results.filter(p => p.email === a.email) })), avisos: av.results, temToken: !!(env.KIWIFY_TOKEN || await ajuste(env.DB, 'kiwify_token')), cursos: CURSOS.filter(c => !c.bonus).map(c => ({ id: c.id, nome: c.nome })) });
  },
  /** Deixa o aluno exatamente com estes cursos (compras por Pix, correções). */
  async aluno(env, d) {
    const email = limpaEmail(d.email), cursos = lerCursos(d.cursos);
    if (!emailValido(email)) throw new Falha('Confira o e-mail');
    await garantirAluno(env.DB, email, String(d.nome || '').trim().slice(0, 80));
    const L = [env.DB.prepare(`INSERT INTO pedidos VALUES (?,?,?,'manual','Liberado por você',?,?) ON CONFLICT(id) DO UPDATE SET cursos=excluded.cursos, ativo=excluded.ativo, atualizado=excluded.atualizado`).bind('manual:' + email, email, cursos.join(','), cursos.length ? 1 : 0, agora())];
    // tirar um curso que veio da Kiwify: o pedido fica só com o que continua marcado
    const { results } = await env.DB.prepare(`SELECT id,cursos FROM pedidos WHERE email=? AND origem='kiwify' AND ativo=1`).bind(email).all();
    for (const p of results) { const c = p.cursos.split(',').filter(x => cursos.includes(x)); if (c.join() !== p.cursos) L.push(env.DB.prepare('UPDATE pedidos SET cursos=?, atualizado=? WHERE id=?').bind(c.join(','), agora(), p.id)); }
    await env.DB.batch(L);
    return json({ ok: true, cursos: await cursosDe(env.DB, email) });
  },
  async zerarSenha(env, d) {
    const a = await env.DB.prepare('SELECT * FROM alunos WHERE email=?').bind(limpaEmail(d.email)).first();
    if (!a) throw new Falha('Aluno não encontrado', 404);
    await env.DB.batch([env.DB.prepare('UPDATE alunos SET senha=NULL, sal=NULL WHERE id=?').bind(a.id), env.DB.prepare('DELETE FROM sessoes WHERE aluno=? AND admin=0').bind(a.id), env.DB.prepare('DELETE FROM tentativas WHERE chave IN (?,?)').bind('e:' + a.email, 's:' + a.id)]);
    return json({ ok: true, senha: senhaPadrao(a.email) });
  },
  async apagar(env, d) {
    const a = await env.DB.prepare('SELECT * FROM alunos WHERE email=?').bind(limpaEmail(d.email)).first();
    if (!a) throw new Falha('Aluno não encontrado', 404);
    await env.DB.batch([...['sessoes', 'progresso', 'certificados'].map(t => env.DB.prepare(`DELETE FROM ${t} WHERE aluno=?${t === 'sessoes' ? ' AND admin=0' : ''}`).bind(a.id)), env.DB.prepare('DELETE FROM pedidos WHERE email=?').bind(a.email), env.DB.prepare('DELETE FROM alunos WHERE id=?').bind(a.id)]);
    return json({ ok: true });
  },
  async produto(env, d) {
    const av = await env.DB.prepare('SELECT * FROM avisos WHERE id=?').bind(+d.aviso || 0).first();
    if (!av?.produto) throw new Falha('Este aviso não tem produto');
    const c = lerCursos(d.cursos);
    await env.DB.prepare('INSERT INTO produtos VALUES (?,?,?) ON CONFLICT(id) DO UPDATE SET cursos=excluded.cursos').bind(av.produto, av.nome_produto, c.join(',')).run();
    // libera agora quem comprou esse produto e ficou sem acesso
    let n = 0;
    if (c.length) { const { results } = await env.DB.prepare(`SELECT DISTINCT pedido,email FROM avisos WHERE produto=? AND resultado='produto não reconhecido'`).bind(av.produto).all(); for (const p of results) if ((await aplicar(env.DB, { acao: 'liberar', pedido: p.pedido, email: p.email, produto: av.produto, nomeProduto: av.nome_produto })).startsWith('liberado')) n++; }
    await env.DB.prepare(`UPDATE avisos SET resultado=? WHERE produto=? AND resultado='produto não reconhecido'`).bind(c.length ? 'liberado depois: ' + c.join(' + ') : 'produto que não é curso', av.produto).run();
    return json({ ok: true, liberados: n });
  },
  async token(env, d) {
    const t = String(d.token || '').trim();
    if (t.length < 4) throw new Falha('Cole o token que aparece no webhook da Kiwify');
    await gravarAjuste(env.DB, 'kiwify_token', t); return json({ ok: true });
  },
};

async function api(req, env, rota) {
  const post = req.method === 'POST', ip = req.headers.get('CF-Connecting-IP') || 'local';
  if (rota === 'kiwify') {
    if (!post) return erro('Endereço do webhook da Kiwify. Está funcionando.', 405);
    const cru = await req.text(); if (cru.length > 100000) return erro('Grande demais', 413);
    let d; try { d = JSON.parse(cru); } catch { return erro('Aviso inválido'); }
    const token = env.KIWIFY_TOKEN || await ajuste(env.DB, 'kiwify_token'), sig = new URL(req.url).searchParams.get('signature');
    if (!d || typeof d !== 'object') return erro('Aviso inválido');
    if (!(await assinaturaValida(cru, d, sig, token))) { console.warn('kiwify: assinatura recusada'); await podeTentar(env, [['k:' + ip, 30]]); await errou(env, [['k:' + ip]]); await registrar(env.DB, { tipo: 'recusado' }, token ? 'assinatura não conferiu: confira o token' : 'falta colar o token da Kiwify'); return erro('Assinatura inválida', 401); }
    const a = ler(d), r = await aplicar(env.DB, a); await registrar(env.DB, a, r);
    return json({ ok: true, resultado: r });
  }
  if (rota === 'verificar') {
    const c = await env.DB.prepare('SELECT nome,curso,emitido FROM certificados WHERE codigo=?').bind(String(new URL(req.url).searchParams.get('codigo') || '').toUpperCase()).first();
    return c ? json({ nome: c.nome, emitido: c.emitido, curso: CURSOS.find(x => x.id === c.curso)?.nome }) : erro('Certificado não encontrado', 404);
  }
  if (rota === 'entrar' && post) {
    const d = await corpo(req), email = limpaEmail(d.email), senha = String(d.senha || '');
    if (!emailValido(email)) throw new Falha('Confira o e-mail');
    const k = [['e:' + email, 8], ['i:' + ip, 40]]; await podeTentar(env, k);
    const al = await env.DB.prepare('SELECT * FROM alunos WHERE email=?').bind(email).first();
    if (!al || !(await senhaCerta(env, al, senha))) { await errou(env, k); throw new Falha('E-mail ou senha não conferem. Use o mesmo e-mail da compra.', 401); }
    if (!(await cursosDe(env.DB, email)).length) throw new Falha(ESTADO_SEM_CURSO, 403);
    return json(await estado(env, al), 200, await abrirSessao(env, al.id));
  }
  if (rota === 'sair' && post) {
    const L = ['ses', 'adm'].map(n => cookie(req, n)).filter(Boolean); for (const t of L) await env.DB.prepare('DELETE FROM sessoes WHERE token=?').bind(await sha256(t)).run();
    const h = new Headers({ 'Content-Type': 'application/json' }); for (const n of ['ses', 'adm']) h.append('Set-Cookie', `${n}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`); return new Response('{"ok":true}', { headers: h });
  }
  if (rota === 'admin/entrar' && post) {
    if (!env.ADMIN_SENHA) throw new Falha('A senha do painel ainda não foi configurada', 503);
    const k = [['a:' + ip, 10], ['a', 60]]; await podeTentar(env, k); const d = await corpo(req);
    if (!iguais(d.senha || '', env.ADMIN_SENHA)) { await errou(env, k); throw new Falha('Senha incorreta', 401); }
    return json({ ok: true }, 200, await abrirSessao(env, 0, 1));
  }
  if (rota.startsWith('admin/')) {
    const f = Object.hasOwn(ADMIN, rota.slice(6)) && ADMIN[rota.slice(6)];
    if (!(await quem(env, req, true))) return erro('Entre de novo', 401);
    if (!f) return erro('Não existe', 404);
    if (rota !== 'admin/dados' && !post) return erro('Use POST', 405);
    return f(env, post ? await corpo(req) : {});
  }
  const f = Object.hasOwn(ALUNO, rota) && ALUNO[rota];
  if (!f) return erro('Não existe', 404);
  const al = await quem(env, req);
  if (!al) return erro('Entre de novo', 401);
  if (rota !== 'eu' && !post) return erro('Use POST', 405);
  return f(env, al, post ? await corpo(req) : {});
}

export default {
  async fetch(req, env) {
    const u = new URL(req.url), p = u.pathname;
    try {
      if (p.startsWith('/privado')) return new Response('Não encontrado', { status: 404 });
      if (p.startsWith('/c/')) return Response.redirect(`${u.origin}/certificado.html#${encodeURIComponent(p.slice(3))}`, 302);
      await preparar(env.DB);
      if (p.startsWith('/api/')) return await api(req, env, p.slice(5));
      const m = p.match(/^\/(video|arquivo)\/([\w-]+)$/);
      if (m && ['GET', 'HEAD'].includes(req.method)) {
        const al = await quem(env, req); if (!al) return erro('Entre de novo', 401);
        if (m[1] === 'video') { const a = await exigirAula(env, al, m[2]); return a.video ? servir(req, env, a.video, 'video/mp4') : erro('Sem vídeo', 404); }
        const dono = Object.values(AULAS).find(a => a.arquivos?.some(x => x.id === m[2])); if (!dono) return erro('Não existe', 404);
        await exigirAula(env, al, dono.id); const x = dono.arquivos.find(x => x.id === m[2]); return servir(req, env, x.id, 'application/zip', x.nome);
      }
      return new Response('Não encontrado', { status: 404 });
    } catch (e) {
      if (e instanceof Falha) return erro(e.message, e.s);
      console.error(e); return erro('Algo deu errado aqui. Tente de novo em um minuto.', 500);
    }
  },
};
