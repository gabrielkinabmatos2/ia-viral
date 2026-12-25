const $ = s => document.querySelector(s), app = $('#app');
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let t; const avisar = m => { const a = $('#aviso'); a.textContent = m; a.classList.add('on'); clearTimeout(t); t = setTimeout(() => a.classList.remove('on'), 5000); };
async function api(r, d) { const q = await fetch('/api/admin/' + r, d ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) } : {}), j = await q.json().catch(() => ({})); if (!q.ok) throw Object.assign(Error(j.erro || 'Não deu certo'), { status: q.status }); return j; }
const faz = fn => async e => { e?.preventDefault?.(); try { await fn(e); } catch (x) { if (x.status === 401 && $('#novo')) entrar(); avisar(x.message); } };
const caixas = (C, m, n) => C.map(c => `<label><input type="checkbox" value="${esc(c.id)}" name="${n}" ${m.includes(c.id) ? 'checked' : ''}>${esc(c.nome)}</label>`).join('');
const marcados = el => [...el.querySelectorAll('input[type=checkbox]:checked')].map(x => x.value);
const data = d => new Date(d).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
let D, busca = '';
function entrar() {
  app.innerHTML = `<header class="faixa"><div class="miolo" style="padding-block:28px"><h1>Painel</h1></div></header><main class="miolo estreito" style="margin-inline:auto;padding-block:28px"><form id="e"><input autocomplete="username" value="painel" hidden><div class="campo"><label for="s">Senha do painel</label><input id="s" type="password" autocomplete="current-password" required></div><button class="bt">Entrar</button></form></main>`;
  $('#e').onsubmit = faz(async () => { await api('entrar', { senha: $('#s').value }); await abrir(); });
}
function lista() {
  const L = D.alunos.filter(a => (a.email + ' ' + (a.nome || '')).toLowerCase().includes(busca));
  $('#lista').innerHTML = L.map(a => { const c = [...new Set(a.pedidos.filter(p => p.ativo).flatMap(p => p.cursos.split(',')))].filter(Boolean);
    return `<div class="al" data-e="${esc(a.email)}"><div><b>${esc(a.email)}</b><br><span class="sub">${esc(a.nome || 'Sem nome')}. ${a.entrou ? `${a.feitas} aulas concluídas${a.certificados ? `, ${a.certificados} certificado(s)` : ''}` : 'Ainda não entrou'}. ${a.pedidos.some(p => p.origem === 'kiwify') ? 'Comprou na Kiwify' : 'Liberado por você'}</span></div><div class="li">${caixas(D.cursos, c, 'c')}</div><div class="li"><button class="bt mini" data-a="salvar">Salvar cursos</button><button class="link" data-a="senha">Zerar senha</button><button class="link" data-a="apagar">Apagar aluno</button></div></div>`; }).join('') || `<p class="sub" style="padding:20px 0">${busca ? 'Nenhum aluno com esse nome ou e‑mail.' : 'Nenhum aluno ainda. Eles aparecem aqui quando compram, ou quando você libera acima.'}</p>`;
}
async function abrir() {
  D = await api('dados');
  app.innerHTML = `<header class="faixa"><div class="miolo" style="padding-block:28px"><h1>${D.alunos.length} ${D.alunos.length === 1 ? 'aluno' : 'alunos'}</h1></div></header><main class="miolo duas" style="padding-block:26px 60px"><div>
  <section><h2 style="margin-bottom:16px">Liberar acesso</h2><form id="novo"><div class="campo"><label for="ne">E‑mail do aluno</label><input id="ne" type="email" required></div><div class="campo"><label for="nn">Nome (se souber)</label><input id="nn"></div><div class="li">${caixas(D.cursos, [], 'n')}</div><button class="bt">Liberar acesso</button></form></section>
  <section class="bloco"><h2 style="margin-bottom:16px">Alunos</h2><div class="campo"><label for="b">Procurar por nome ou e‑mail</label><input id="b" type="search" value="${esc(busca)}"></div><div id="lista"></div></section></div>
  <div><section><h2 style="margin-bottom:10px">Kiwify</h2><p>Endereço para colar no webhook:</p><p class="pronto" style="margin:8px 0 14px;user-select:all;overflow-wrap:anywhere">${esc(location.origin)}/api/kiwify</p>
  <p class="${D.temToken ? 'sub' : 'erro'}">${D.temToken ? 'Token guardado. Para trocar, cole o novo.' : 'Falta colar o token. Sem ele, nenhuma compra libera acesso.'}</p><form id="tk" style="margin-top:12px"><div class="campo"><label for="tok">Token do webhook</label><input id="tok" type="password" autocomplete="off" required></div><button class="bt mini" style="justify-self:start">Guardar token</button></form></section>
  <section class="bloco"><h2 style="margin-bottom:6px">Últimos avisos da Kiwify</h2>${D.avisos.map(v => `<div class="al" data-v="${v.id}"><div><b>${esc(v.nome_produto || v.tipo || 'Aviso')}</b><br><span class="sub">${esc(data(v.quando))}. ${esc(v.email)}<br>${esc(v.resultado)}</span></div>${v.resultado === 'produto não reconhecido' && v.produto ? `<div class="li">${caixas(D.cursos, [], 'p')}<button class="bt mini" data-a="produto">Este produto libera isto</button></div>` : ''}</div>`).join('') || '<p class="sub">Nada chegou ainda. Use o botão de teste do webhook na Kiwify.</p>'}</section></div></main>`;
  lista();
  $('#b').oninput = e => { busca = e.target.value.trim().toLowerCase(); lista(); };
  $('#novo').onsubmit = faz(async e => { const email = $('#ne').value.trim().toLowerCase(), c = marcados(e.target); if (!c.length) throw Error('Marque pelo menos um curso');
    const ja = D.alunos.find(a => a.email === email)?.pedidos.filter(p => p.ativo).flatMap(p => p.cursos.split(',')) || [];
    await api('aluno', { email, nome: $('#nn').value, cursos: [...new Set([...c, ...ja])].filter(Boolean) }); await abrir(); avisar(`Acesso liberado. Senha do primeiro acesso: ${email.split('@')[0]}123`); });
  $('#tk').onsubmit = faz(async () => { await api('token', { token: $('#tok').value }); await abrir(); avisar('Token guardado'); });
}
app.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; const l = b.closest('.al'), email = l.dataset.e;
  faz(async () => ({
    async salvar() { await api('aluno', { email, cursos: marcados(l) }); await abrir(); avisar('Cursos salvos'); },
    async senha() { const r = await api('zerarSenha', { email }); await abrir(); avisar('Senha voltou para ' + r.senha); },
    async apagar() { if (b.dataset.certeza) { await api('apagar', { email }); await abrir(); avisar('Aluno apagado'); } else { b.dataset.certeza = 1; b.textContent = 'Toque de novo para apagar tudo'; } },
    async produto() { const r = await api('produto', { aviso: l.dataset.v, cursos: marcados(l) }); await abrir(); avisar(`Produto ligado. ${r.liberados} compra(s) liberada(s) agora.`); },
  })[b.dataset.a]())(); });
abrir().catch(entrar);
