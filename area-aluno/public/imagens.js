// Desenha a imagem com os dados de acesso e o certificado. Tudo acontece no aparelho do aluno.
const fonte = () => Promise.all([document.fonts.load('850 80px Archivo'), document.fonts.load('500 40px Archivo')]).catch(() => {});
const F = (peso, px, larg = 100) => { const n = larg > 110 ? 'expanded ' : ''; return `${n}${peso} ${px}px Archivo, system-ui, sans-serif`; };
function caber(x, t, peso, px, max, larg) { do { x.font = F(peso, px, larg); if (x.measureText(t).width <= max) break; px -= 2; } while (px > 18); return px; }
function linhas(x, t, max) { const L = []; let l = ''; for (const p of t.split(' ')) { const n = l ? l + ' ' + p : p; if (x.measureText(n).width > max && l) { L.push(l); l = p; } else l = n; } L.push(l); return L; }
const png = c => new Promise(r => c.toBlob(r, 'image/png'));

export async function imagemDados({ email, senha, nome, endereco }) {
  await fonte();
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const x = c.getContext('2d');
  x.fillStyle = '#FFD60A'; x.fillRect(0, 0, 1080, 1350); x.fillStyle = '#000'; x.textBaseline = 'alphabetic';
  for (let i = 0; i < 1080; i += 45) x.fillRect(i, 0, 3, i % 225 ? 26 : 46);
  x.font = F(850, 92, 118); x.fillText('Meu acesso', 80, 210); x.fillText('às aulas', 80, 306);
  if (nome) { caber(x, nome, 600, 40, 920); x.fillText(nome, 80, 376); }
  x.fillStyle = '#fff'; x.beginPath(); x.roundRect(60, 430, 960, 600, 36); x.fill(); x.fillStyle = '#000';
  let y = 510;
  for (const [r, v] of [['E-mail', email], ['Senha', senha], ['Endereço das aulas', endereco]]) { x.fillStyle = '#54545c'; x.font = F(600, 32); x.fillText(r, 110, y); x.fillStyle = '#000'; caber(x, v, 750, 54, 860); x.fillText(v, 110, y + 66); y += 185; }
  x.font = F(700, 36); x.fillText('Guarde só para você.', 80, 1120); x.font = F(500, 34);
  linhas(x, 'Quem vê esta imagem consegue entrar na sua conta. Não mande em grupos.', 900).forEach((l, i) => x.fillText(l, 80, 1172 + i * 46));
  return png(c);
}
export async function imagemCertificado({ nome, curso, aulas, primeira = 1, emitido, codigo, endereco }) {
  await fonte();
  const c = document.createElement('canvas'); c.width = 2000; c.height = 1414; const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, 2000, 1414); x.fillStyle = '#FFD60A'; x.fillRect(0, 0, 2000, 330); x.fillStyle = '#000';
  for (let i = 0; i < 2000; i += 50) x.fillRect(i, 0, 4, i % 250 ? 28 : 52);
  caber(x, 'Certificado de conclusão', 850, 118, 1740, 118); x.fillText('Certificado de conclusão', 130, 225);
  x.font = F(500, 42); x.fillText('Certificamos que', 130, 455);
  caber(x, nome, 850, 112, 1740, 118); x.fillText(nome, 130, 580);
  x.font = F(500, 42); x.fillText('concluiu todas as aulas do curso livre', 130, 672);
  caber(x, curso, 850, 78, 1740, 118); x.fillText(curso, 130, 768);
  // as aulas viram os clipes da linha do tempo
  const L = 1740 / aulas.length; aulas.forEach((a, i) => { const X = 130 + i * L; x.fillStyle = '#000'; x.beginPath(); x.roundRect(X, 850, L - 12, 190, 18); x.fill(); x.fillStyle = '#FFD60A'; x.font = F(850, 48, 118); x.fillText(String(i + primeira), X + 24, 912); x.fillStyle = '#fff'; x.font = F(600, 29); linhas(x, a, L - 55).slice(0, 3).forEach((l, k) => x.fillText(l, X + 24, 958 + k * 34)); });
  x.fillStyle = '#e3131b'; x.fillRect(1862, 826, 6, 238); x.beginPath(); x.moveTo(1845, 822); x.lineTo(1885, 822); x.lineTo(1865, 848); x.fill();
  x.fillStyle = '#000'; x.font = F(850, 54, 118); x.fillText('Gabriel KM', 130, 1210); x.font = F(500, 32); x.fillText('Professor do curso', 130, 1256);
  x.textAlign = 'right'; x.font = F(650, 34); x.fillText('Emitido em ' + new Date(emitido).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' }), 1870, 1200);
  x.font = F(500, 30); x.fillText('Código ' + codigo, 1870, 1250); x.fillText('Confira em ' + endereco, 1870, 1294);
  return png(c);
}
