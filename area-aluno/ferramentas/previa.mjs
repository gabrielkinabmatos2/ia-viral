// Monta previa/: o mesmo aplicativo, com um servidor de mentira, para o Gabriel ver antes de publicar.
import fs from 'node:fs'; import { execFileSync } from 'node:child_process'; import { CURSOS } from '../conteudo/aulas.js';
const V = '../curso-editor/entrega/', D = 'previa/'; fs.mkdirSync(D, { recursive: true });
for (const f of ['app.css', 'app.js', 'imagens.js', 'fontes', 'capas', 'icones']) fs.cpSync('public/' + f, D + f, { recursive: true });
// arquivos para baixar, guardados em texto porque a página da prévia não serve .zip
fs.writeFileSync(D + 'arquivos.json', JSON.stringify(Object.fromEntries(CURSOS.flatMap(c => c.aulas.flatMap(a => a.arquivos || [])).map(x => [x.id, [x.nome, fs.readFileSync(`entrega-arquivos/${x.id}.zip`).toString('base64')]]))));
fs.writeFileSync(D + 'cursos.json', JSON.stringify(CURSOS));
let h = fs.readFileSync('public/index.html', 'utf8').replace(/<meta name="robots".*\n|<link rel="manifest".*\n|<meta name="apple.*\n/g, '').replace('<title>Aulas do Gabriel KM</title>', '<title>Prévia da área do aluno</title>\n<meta name="claude:search" content="Prévia da área do aluno dos cursos Clone de IA e Editor com IA, com o bônus Claude na prática. A pessoa entra com um acesso de exemplo, cria senha, salva os dados em imagem, assiste às aulas e emite o certificado. Visual amarelo e preto, com as aulas como clipes numa linha do tempo.">').replace('<script type="module" src="app.js"></script>', '<script src="previa.js"></script>\n<script type="module" src="app.js"></script>');
fs.writeFileSync(D + 'index.html', h);
fs.writeFileSync(D + 'previa.js', `// Servidor de mentira: guarda tudo só na memória, até recarregar a página.
{
const falha = (m, status = 400) => Object.assign(Error(m), { status });
const PESSOAS = { 'os2@exemplo.com': ['clone', 'editor', 'claude'], 'editor@exemplo.com': ['editor', 'claude'], 'clone@exemplo.com': ['clone', 'claude'] };
const S = {}; let quem = null, C;
const cursos = async () => C ??= await (await fetch('cursos.json')).json();
const eu = async () => { if (!quem) throw falha('Entre de novo', 401); const s = S[quem]; return JSON.parse(JSON.stringify({ email: quem, nome: s.nome, primeiroAcesso: !s.senha, cursos: (await cursos()).filter(c => PESSOAS[quem].includes(c.id)), progresso: s.progresso, certificados: s.certificados })); };
const certa = (e, x) => S[e].senha ? S[e].senha === x : x === e.split('@')[0] + '123';
const R = { eu,
  async entrar({ email, senha }) { const e = email.trim().toLowerCase(); if (!PESSOAS[e]) throw falha('Na prévia, use um dos acessos de exemplo.'); S[e] ??= { nome: '', senha: null, progresso: {}, certificados: [] }; if (!certa(e, senha)) throw falha('E-mail ou senha não conferem. Use o mesmo e-mail da compra.'); quem = e; return eu(); },
  async senha({ atual, nova, nome }) { const s = S[quem]; if (nova.length < 6) throw falha('A senha nova precisa ter pelo menos 6 letras ou números'); if (nova === quem.split('@')[0] + '123') throw falha('Escolha uma senha diferente da automática'); if (s.senha && s.senha !== atual) throw falha('A senha atual não confere'); s.senha = nova; if (nome) s.nome = nome; return {}; },
  async conferir({ senha }) { if (!certa(quem, senha)) throw falha('A senha não confere'); return {}; },
  async progresso({ aula, feita, segundos }) { const p = S[quem].progresso[aula] ??= { feita: null, segundos: 0 }; if (feita === undefined) p.segundos = segundos; else p.feita = feita ? new Date().toISOString() : null; return {}; },
  async certificado({ curso, nome }) { const c = { codigo: 'EXEMPLO000', curso, nome: nome.trim(), emitido: new Date().toISOString() }; S[quem].certificados.push(c); return { ...c }; },
  async sair() { quem = null; return {}; } };
const baixar = async (data, filename) => { const d = await window.claude?.use?.('downloads'); if (!d) throw Error('sem download'); await d.save({ filename, data }); return true; };
window.PREVIA = { email: 'os2@exemplo.com', senha: 'os2123', endereco: 'seu-site.com', api: (r, d = {}) => R[r](d), video: a => a.video + '.mp4', baixar, arquivo: async id => { const A = await (await fetch('arquivos.json')).json(), [n, b] = A[id]; try { await baixar(Uint8Array.from(atob(b), c => c.charCodeAt(0)), n); } catch (e) { if (e.code !== 'declined') throw e; } } };
// escolha rápida de qual compra testar, só na tela de entrada
new MutationObserver(() => { const f = document.querySelector('#f #email'); if (!f || document.querySelector('#teste')) return; const d = document.createElement('div'); d.id = 'teste'; d.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:22px'; d.innerHTML = '<p style="flex:1 0 100%;font-weight:650">Prévia: escolha quem está entrando</p>' + [['os2', 'Comprou os dois'], ['editor', 'Só o Editor'], ['clone', 'Só o Clone']].map(([k, t]) => '<button type="button" class="bt vazado mini" data-k="' + k + '">' + t + '</button>').join(''); f.closest('form').before(d); d.onclick = e => { const k = e.target.dataset.k; if (k) { f.value = k + '@exemplo.com'; document.querySelector('#senha').value = S[f.value]?.senha || k + '123'; } }; }).observe(document.querySelector('#app'), { childList: true });
}
`);
for (const n of (process.argv[2] || '').split(',').filter(Boolean)) execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', `${V}aula${n}.mp4`, '-vf', 'scale=720:-2', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '25', '-maxrate', '1000k', '-bufsize', '2000k', '-c:a', 'aac', '-b:a', '112k', '-movflags', '+faststart', `${D}aula${n}.mp4`]);
