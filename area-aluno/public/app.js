import { imagemDados, imagemCertificado } from './imagens.js';
const P = window.PREVIA; // só existe na prévia: troca o servidor por dados de exemplo
const $ = s => document.querySelector(s), app = $('#app');
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const WHATS = 'https://wa.me/5541997740149?text=' + encodeURIComponent('Olá, Gabriel! Preciso de ajuda com o meu acesso às aulas.');
const guarda = { ler(k, p) { try { return JSON.parse(localStorage.getItem(k)) ?? p; } catch { return p; } }, por(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
let eu = null, senhaDigitada = '';

async function api(rota, dados) {
  if (P) return P.api(rota, dados);
  let r;
  try { r = await fetch('/api/' + rota, dados ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(dados) } : {}); }
  catch { throw Error('Sem internet agora. Confira a conexão e tente de novo.'); }
  const d = await r.json().catch(() => ({}));
  if (!r.ok) { if (r.status === 401 && !['entrar', 'eu'].includes(rota)) { eu = null; mostrar(); } throw Object.assign(Error(d.erro || 'Não deu certo. Tente de novo.'), { status: r.status }); }
  return d;
}
let tAviso; function avisar(t) { const a = $('#aviso'); a.textContent = t; a.classList.add('on'); clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove('on'), 3200); }
const ICO = {
  aulas: '<path d="M4 5h16v14H4zM10 9l5 3-5 3z"/>', certificado: '<circle cx="12" cy="9" r="6"/><path d="M8.5 14 7 22l5-3 5 3-1.500-8"/>', conta: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7"/>',
  ok: '<path d="M5 12l5 5 9-10"/>',
};
const ico = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICO[n]}</svg>`;
const feita = id => !!eu.progresso[id]?.feita;
/** Número que aparece na tela. A aula com n: 0 é a de preparação e não conta na numeração. */
const num = (c, i) => i + 1 - (c.aulas[0]?.n === 0 ? 1 : 0);
const achar = id => { for (const c of eu.cursos) { const i = c.aulas.findIndex(a => a.id === id); if (i >= 0) return { c, a: c.aulas[i], i, prox: c.aulas[i + 1] }; } };

function tempo(c, ligado = true) {
  const f = c.aulas.filter(a => ligado && feita(a.id)).length, n = c.aulas.length;
  return `<div class="tempo" style="--n:${n}">${c.aulas.map((a, i) => { const ok = ligado && feita(a.id), t = ligado ? 'a' : 'span';
    return `<${t} class="clipe${ok || !ligado ? ' feito' : ''}" ${ligado ? `href="#aula-${a.id}" aria-label="${num(c, i) ? 'Aula ' + num(c, i) : 'Comece aqui'}, ${esc(a.titulo)}${ok ? ', concluída' : ''}"` : ''}>${a.capa ? `<img src="capas/${a.capa}.jpg" alt="">` : ''}<b>${num(c, i)}</b>${ok ? `<i>${ico('ok')}</i>` : ''}</${t}>`; }).join('')}<span class="agulha" style="--x:${ligado ? f / n * 100 : 62}%"></span></div>`;
}
const campoSenha = (id, rot, ac) => `<div class="campo"><label for="${id}">${rot}</label><span class="senha"><input id="${id}" type="password" autocomplete="${ac}" autocapitalize="none" required><button type="button" data-ver="${id}">Mostrar</button></span></div>`;
const barra = v => `<nav class="barra" aria-label="Menu"><div class="miolo">${[['aulas', 'Aulas'], ['certificado', 'Certificado'], ['conta', 'Conta']].map(([k, t]) => `<a href="#${k}" ${v === k ? 'aria-current="page"' : ''}>${ico(k)}${t}</a>`).join('')}</div></nav>`;
function pagina(h, titulo) { app.innerHTML = h; document.title = titulo + ' | Aulas do Gabriel KM'; scrollTo(0, 0); }
function enviar(sel, fn) {
  $(sel).addEventListener('submit', async e => { e.preventDefault(); const f = e.target, b = f.querySelector('.bt'), er = f.querySelector('.erro'); er.textContent = ''; b.disabled = true;
    try { await fn(f); } catch (x) { er.textContent = x.message; } finally { b.disabled = false; } });
}
const PORTA = { aulas: [0, 1, 2, 3, 4, 5].map(i => ({ capa: 'aula' + i, ...(i ? {} : { n: 0 }) })) };

function telaEntrar() {
  pagina(`<div class="porta"><header class="faixa"><div class="miolo"><div class="topo"><span>Aulas do Gabriel KM</span></div><h1>Entre e continue de onde parou</h1>${tempo(PORTA, false)}</div></header>
  <main class="corpo miolo"><form id="f"><div class="campo"><label for="email">E‑mail da compra</label><input id="email" type="email" autocomplete="username" inputmode="email" autocapitalize="none" required></div>
  ${campoSenha('senha', 'Senha', 'current-password')}<p class="erro" role="alert"></p><button class="bt cheio">Entrar</button></form>
  <h3 style="margin-top:30px">Primeiro acesso?</h3><p class="sub">Sua senha é o que vem antes do @ do seu e‑mail, mais 123. Exemplo: maria@gmail.com entra com maria123. Em seguida, você cria a sua.</p>
  <p style="margin-top:12px"><a class="link" href="${WHATS}" target="_blank" rel="noopener">Esqueci a senha, quero ajuda no WhatsApp</a></p></main></div>`, 'Entrar');
  if (P) { $('#email').value = P.email; $('#senha').value = P.senha; }
  enviar('#f', async () => { senhaDigitada = $('#senha').value; eu = await api('entrar', { email: $('#email').value, senha: senhaDigitada }); mostrar(); });
}
function telaNovaSenha() {
  pagina(`<div class="porta"><header class="faixa"><div class="miolo"><div class="topo"><span>Primeiro acesso</span></div><h1>Crie a sua senha</h1><p class="sub">A senha automática é fácil de adivinhar. A partir de agora, só vale a que você escolher.</p></div></header>
  <main class="corpo miolo"><form id="f"><input type="email" autocomplete="username" value="${esc(eu.email)}" hidden>
  <div class="campo"><label for="nome">Seu nome</label><input id="nome" autocomplete="name" value="${esc(eu.nome || '')}" required minlength="2" maxlength="80"></div>
  ${campoSenha('nova', 'Senha nova, com 6 letras ou números ou mais', 'new-password')}${campoSenha('de-novo', 'Repita a senha nova', 'new-password')}
  <p class="erro" role="alert"></p><button class="bt cheio">Criar senha</button></form></main></div>`, 'Crie a sua senha');
  enviar('#f', async () => {
    const n = $('#nova').value; if (n !== $('#de-novo').value) throw Error('As duas senhas estão diferentes. Digite de novo.');
    const nome = $('#nome').value.trim(); await api('senha', { nova: n, atual: senhaDigitada, nome });
    eu.primeiroAcesso = false; eu.nome = nome; senhaDigitada = n; telaSalvar(n);
  });
}
async function salvarImagem(blob, arquivo) {
  if (P?.baixar) return P.baixar(blob, arquivo);
  const f = new File([blob], arquivo, { type: blob.type });
  // no iPhone, a folha de compartilhar tem "Salvar imagem", que manda direto para as Fotos
  if (/iPhone|iPad/.test(navigator.userAgent) && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return true; } catch (e) { if (e.name === 'AbortError') return false; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = arquivo; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); return true;
}
async function telaSalvar(senha) {
  pagina(`<main class="miolo estreito" style="padding-block:calc(30px + env(safe-area-inset-top)) 40px;display:grid;gap:18px"><h1>Guarde o seu acesso</h1><p>Salve esta imagem no celular. Ela tem o seu e‑mail e a sua senha.</p>
  <img class="papel" id="img" alt="Imagem com o seu e‑mail, a sua senha e o endereço das aulas" style="aspect-ratio:4/5;max-width:340px;margin-inline:auto;background:#FFD60A">
  <button class="bt cheio" id="salvar" disabled>Salvar dados</button><p class="sub">Se não baixar, toque e segure na imagem e escolha salvar.</p><button class="bt vazado cheio" id="ir">Ir para as aulas</button></main>`, 'Guarde o seu acesso');
  const blob = await imagemDados({ email: eu.email, senha, nome: eu.nome, endereco: P?.endereco || location.host });
  const img = $('#img'); if (!img) return; img.src = URL.createObjectURL(blob); $('#salvar').disabled = false;
  $('#salvar').onclick = async () => { if (await salvarImagem(blob, 'meu-acesso-aulas.png').catch(() => false)) avisar('Dados salvos'); };
  $('#ir').onclick = () => { senhaDigitada = ''; if (location.hash === '#aulas') mostrar(); else location.hash = '#aulas'; };
}
function telaAulas() {
  if (!eu.cursos.length) return pagina(`<main class="miolo estreito" style="padding-block:20vh;display:grid;gap:16px"><h1>Nenhum curso ativo</h1><p>Este e‑mail não tem um curso liberado agora. Se você comprou com outro e‑mail, entre com ele.</p><a class="bt" href="${WHATS}" target="_blank" rel="noopener">Chamar no WhatsApp</a></main>${barra('aulas')}`, 'Aulas');
  const nome = (eu.nome || '').split(' ')[0];
  pagina(`<div class="com-barra"><header class="faixa"><div class="miolo"><div class="topo"><span>${nome ? `Olá, ${esc(nome)}` : 'Suas aulas'}</span></div></div></header>
  ${eu.cursos.map(c => { const f = c.aulas.filter(a => feita(a.id)).length, pr = c.aulas.find(a => !feita(a.id));
    return `<section><div class="faixa${c.bonus ? ' bonus' : ''}" style="padding-top:0"><div class="miolo curso"><h1>${esc(c.nome)}</h1><p class="sub">${f === c.aulas.length ? (c.bonus ? 'Bônus completo. As skills são suas.' : 'Curso completo. Seu certificado está pronto.') : f ? `${f} de ${c.aulas.length} aulas concluídas` : esc(c.resumo)}</p>${tempo(c)}
    ${!pr && c.bonus ? '' : `<a class="bt cheio" style="background:#000;color:#fff;margin-top:18px" href="#${pr ? 'aula-' + pr.id : 'certificado'}">${!pr ? 'Ver certificado' : pr.n === 0 ? 'Comece aqui' : (f ? 'Continuar na aula ' : 'Começar pela aula ') + num(c, c.aulas.indexOf(pr))}</a>`}</div></div>
    <ol class="lista miolo" style="padding-block:6px 30px">${c.aulas.map((a, i) => `<li class="${feita(a.id) ? 'feita' : ''}"><a href="#aula-${a.id}"><span class="n">${num(c, i)}</span><span><h3>${esc(a.titulo)}</h3><span class="sub">${esc(a.resumo)}</span></span><span class="est">${feita(a.id) ? 'Concluída' : a.video ? a.minutos + ' min' : 'Leitura'}</span></a></li>`).join('')}</ol></section>`; }).join('')}</div>${barra('aulas')}`, 'Suas aulas');
}
function telaAula(id) {
  const r = achar(id); if (!r) { location.hash = '#aulas'; return; }
  const { c, a, i, prox } = r, chave = 'missao:' + eu.email + ':' + a.id, marc = guarda.ler(chave, []);
  const abas = [['passos', 'Passos'], ['materiais', 'Materiais'], ['missao', 'Missão'], ['ajuda', 'Ajuda']];
  pagina(`<main class="aula"><section class="tela"><div class="topo"><a href="#aulas" aria-label="Voltar para as aulas"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M15 5l-7 7 7 7"/></svg>Aulas</a><span>${num(c, i) ? `${num(c, i)} de ${num(c, c.aulas.length - 1)}` : 'Comece aqui'}</span></div>
  ${a.video ? `<video id="v" src="${P ? P.video(a) : '/video/' + a.id}" poster="capas/${a.capa}.jpg" controls playsinline preload="metadata" controlslist="nodownload"></video>` : `<div class="falta"><h2>O vídeo desta aula ainda vai entrar</h2><p>Enquanto isso, siga o passo a passo aqui embaixo.</p></div>`}</section>
  <div><div class="info"><h1 style="font-size:clamp(28px,7vw,40px)">${esc(a.titulo)}</h1><p class="sub" style="margin-top:8px">${esc(a.resumo)}</p>
  <div class="abas" role="tablist">${abas.map(([k, t], n) => `<button role="tab" id="t-${k}" aria-controls="p-${k}" aria-selected="${!n}" ${n ? 'tabindex="-1"' : ''}>${t}</button>`).join('')}</div>
  <div class="painel" role="tabpanel" id="p-passos" aria-labelledby="t-passos"><ol class="passos">${a.passos.map(([t, d]) => `<li><h3>${esc(t)}</h3><p>${esc(d)}</p></li>`).join('')}</ol></div>
  <div class="painel" role="tabpanel" id="p-materiais" aria-labelledby="t-materiais" hidden>${(a.arquivos || []).map(x => `<div class="pronto"><h3>${esc(x.titulo)}</h3><p>${esc(x.detalhe)}</p><a class="bt mini" ${P ? `href="#" data-arq="${esc(x.id)}"` : `href="/arquivo/${esc(x.id)}" download`}>${esc(x.botao || 'Baixar pacote')}</a></div>`).join('')}
    ${a.prompts.map(([t, d], n) => `<div class="pronto"><h3>${esc(t)}</h3><p>${esc(d)}</p><button class="bt mini" data-copiar="${n}">Copiar comando</button></div>`).join('')}</div>
  <div class="painel missao" role="tabpanel" id="p-missao" aria-labelledby="t-missao" hidden>${a.missao.map((m, n) => `<label><input type="checkbox" data-m="${n}" ${marc.includes(n) ? 'checked' : ''}>${esc(m)}</label>`).join('')}</div>
  <div class="painel" role="tabpanel" id="p-ajuda" aria-labelledby="t-ajuda" hidden>${a.ajuda.map(([t, d]) => `<details><summary>${esc(t)}</summary><p>${esc(d)}</p></details>`).join('')}<p style="padding-top:16px"><a class="link" href="${WHATS}" target="_blank" rel="noopener">Perguntar ao Gabriel no WhatsApp</a></p></div></div>
  <div class="fim" id="fim"></div></div></main>`, a.titulo);

  const T = [...document.querySelectorAll('[role=tab]')];
  const abrir = t => { T.forEach(o => { const s = o === t; o.setAttribute('aria-selected', s); o.tabIndex = s ? 0 : -1; $('#' + o.getAttribute('aria-controls')).hidden = !s; }); };
  T.forEach((t, n) => { t.onclick = () => abrir(t); t.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { const o = T[(n + d + T.length) % T.length]; abrir(o); o.focus(); } }; });
  document.querySelectorAll('[data-copiar]').forEach(b => b.onclick = async () => {
    const t = a.prompts[b.dataset.copiar][1];
    try { await navigator.clipboard.writeText(t); b.textContent = 'Comando copiado'; setTimeout(() => b.textContent = 'Copiar comando', 2500); }
    catch { const s = getSelection(), g = document.createRange(); g.selectNodeContents(b.previousElementSibling); s.removeAllRanges(); s.addRange(g); avisar('Texto selecionado. Toque em Copiar.'); }
  });
  document.querySelectorAll('[data-arq]').forEach(b => b.onclick = e => { e.preventDefault(); P.arquivo(b.dataset.arq).catch(() => avisar('Na prévia este arquivo não baixa. No site, o botão baixa normalmente.')); });
  document.querySelectorAll('[data-m]').forEach(m => m.onchange = () => guarda.por(chave, [...document.querySelectorAll('[data-m]:checked')].map(x => +x.dataset.m)));

  const fim = () => {
    const ok = feita(a.id), tudo = c.aulas.every(x => feita(x.id));
    $('#fim').innerHTML = !ok ? '<button class="bt cheio" id="ok">Marcar como concluída</button>'
      : `<p style="font-weight:700;color:var(--ok)">Aula concluída</p>${tudo ? (c.bonus ? '<a class="bt cheio" href="#aulas">Voltar para as aulas</a>' : '<a class="bt cheio" href="#certificado">Pegar meu certificado</a>') : prox ? `<a class="bt cheio" href="#aula-${prox.id}">Ir para: ${esc(prox.titulo)}</a>` : '<a class="bt cheio" href="#aulas">Ver as aulas que faltam</a>'}<button class="link" id="nao">Desmarcar</button>`;
    const muda = v => async e => { e.currentTarget.disabled = true; try { await api('progresso', { aula: a.id, feita: v }); (eu.progresso[a.id] ??= { segundos: 0 }).feita = v ? new Date().toISOString() : null; if (v) avisar('Aula concluída'); } catch (x) { avisar(x.message); } fim(); };
    if (!ok) $('#ok').onclick = muda(true); else $('#nao').onclick = muda(false);
  };
  fim();

  const v = $('#v'); if (!v) return;
  const s0 = eu.progresso[a.id]?.segundos || 0; let ult = s0;
  v.addEventListener('loadedmetadata', () => { if (s0 > 5 && s0 < v.duration - 8) v.currentTime = s0; }, { once: true });
  const grava = (forca) => { const s = v.ended ? 0 : v.currentTime; if (!forca && Math.abs(s - ult) < 10) return; ult = s; (eu.progresso[a.id] ??= {}).segundos = s; api('progresso', { aula: a.id, segundos: s }).catch(() => {}); };
  v.ontimeupdate = () => grava(false); v.onpause = () => { if (Math.abs(v.currentTime - ult) > 1) grava(true); };
  v.onended = () => { grava(true); $('#fim').scrollIntoView({ block: 'center' }); };
  v.onerror = () => avisar('O vídeo não abriu. Confira a internet e volte nesta aula.');
}
const comCertificado = () => eu.cursos.filter(c => !c.bonus);
function telaCertificado() {
  pagina(`<div class="com-barra"><header class="faixa"><div class="miolo" style="padding-block:24px"><h1>Certificado</h1></div></header><main class="miolo" style="max-width:820px">${comCertificado().map(c => {
    const falta = c.aulas.filter(a => !feita(a.id)), ce = eu.certificados.find(x => x.curso === c.id);
    return `<section class="cert" data-c="${c.id}"><h2>${esc(c.nome)}</h2>${ce ? '<img class="papel" alt="Seu certificado" style="aspect-ratio:2000/1414"><button class="bt" data-baixar disabled>Baixar certificado</button>'
      : falta.length ? `<p>${falta.length === 1 ? 'Falta só 1 aula' : `Faltam ${falta.length} aulas`} para liberar: ${falta.map(a => esc(a.titulo)).join(', ')}.</p><a class="bt" href="#aula-${falta[0].id}">Ir para a próxima aula</a>`
      : `<p>Você concluiu todas as aulas. Confira o nome: depois de emitido, ele não muda.</p><form><div class="campo"><label for="n-${c.id}">Nome completo no certificado</label><input id="n-${c.id}" autocomplete="name" maxlength="60" required value="${esc(eu.nome || '')}"></div><p class="erro" role="alert"></p><button class="bt">Emitir certificado</button></form>`}</section>`; }).join('')}</main></div>${barra('certificado')}`, 'Certificado');
  comCertificado().forEach(async c => {
    const s = `[data-c="${c.id}"]`, ce = eu.certificados.find(x => x.curso === c.id);
    if (ce) { const b = await imagemCertificado({ ...ce, curso: c.nome, aulas: c.aulas.map(a => a.titulo), primeira: num(c, 0), endereco: (P?.endereco || location.host) + '/c/' + ce.codigo }); if (!$(s)) return;
      $(s + ' img').src = URL.createObjectURL(b); const bt = $(s + ' [data-baixar]'); bt.disabled = false; bt.onclick = async () => { if (await salvarImagem(b, `certificado-${c.id}.png`).catch(() => false)) avisar('Certificado salvo'); }; }
    else if ($(s + ' form')) enviar(s + ' form', async () => { eu.certificados.push(await api('certificado', { curso: c.id, nome: $('#n-' + c.id).value })); telaCertificado(); });
  });
}
function telaConta() {
  pagina(`<div class="com-barra"><header class="faixa"><div class="miolo" style="padding-block:24px"><h1>Conta</h1></div></header><main class="miolo estreito" style="margin-inline:auto">
  <div class="linhas"><div><span class="sub">Nome</span><b>${esc(eu.nome || 'Não informado')}</b></div><div><span class="sub">E‑mail</span><b style="overflow-wrap:anywhere">${esc(eu.email)}</b></div><div><span class="sub">Cursos</span><b>${eu.cursos.map(c => esc(c.nome)).join(' e ') || 'Nenhum'}</b></div></div>
  <section class="bloco"><h2 style="margin-bottom:8px">Salvar dados</h2><p class="sub" style="margin-bottom:16px">Baixe de novo a imagem com o seu acesso. Digite a sua senha para ela entrar na imagem.</p><form id="g">${campoSenha('s1', 'Sua senha', 'current-password')}<p class="erro" role="alert"></p><button class="bt">Criar imagem</button></form></section>
  <section class="bloco"><h2 style="margin-bottom:16px">Trocar a senha</h2><form id="t">${campoSenha('s2', 'Senha atual', 'current-password')}${campoSenha('s3', 'Senha nova', 'new-password')}<p class="erro" role="alert"></p><button class="bt">Trocar senha</button></form></section>
  <section class="bloco" style="display:flex;flex-wrap:wrap;gap:6px 26px"><a class="link" href="${WHATS}" target="_blank" rel="noopener">Ajuda no WhatsApp</a><button class="link" id="sair">Sair da conta</button></section></main></div>${barra('conta')}`, 'Conta');
  enviar('#g', async () => { const s = $('#s1').value; await api('conferir', { senha: s }); telaSalvar(s); });
  enviar('#t', async () => { const n = $('#s3').value; await api('senha', { atual: $('#s2').value, nova: n }); avisar('Senha trocada'); telaSalvar(n); });
  $('#sair').onclick = async () => { await api('sair', {}).catch(() => {}); eu = null; location.hash = ''; mostrar(); };
}
app.addEventListener('click', e => { const b = e.target.closest('[data-ver]'); if (!b) return; const i = $('#' + b.dataset.ver), s = i.type === 'password'; i.type = s ? 'text' : 'password'; b.textContent = s ? 'Esconder' : 'Mostrar'; });

function mostrar() {
  if (!eu) return telaEntrar();
  if (eu.primeiroAcesso) return telaNovaSenha();
  const h = location.hash.slice(1);
  if (h.startsWith('aula-')) return telaAula(h.slice(5));
  return ({ certificado: telaCertificado, conta: telaConta }[h] || telaAulas)();
}
addEventListener('hashchange', mostrar);
try { eu = await api('eu'); } catch (e) { if (e.status !== 401 && !P) avisar(e.message); }
mostrar();
