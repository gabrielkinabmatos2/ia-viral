// Corta os vídeos e os arquivos para baixar (entrega-arquivos/*.zip) em pedaços e coloca numa pasta com nome secreto dentro de public/privado.
// Uso: node ferramentas/preparar.mjs <pasta com aula1.mp4 ... aula5.mp4>
import fs from 'node:fs'; import path from 'node:path'; import { randomBytes } from 'node:crypto';
const raiz = path.resolve(import.meta.dirname, '..'), origem = process.argv[2] || path.join(raiz, '../curso-editor/entrega'), PED = 4 * 1024 * 1024;
const arq = path.join(raiz, 'conteudo/pasta.js'); let pasta;
if (fs.existsSync(arq)) pasta = fs.readFileSync(arq, 'utf8').match(/'(\w+)'/)[1]; else { pasta = randomBytes(20).toString('hex'); fs.writeFileSync(arq, `export const PASTA = '${pasta}';\n`); }
const alvo = path.join(raiz, 'public/privado', pasta);
const L = [...fs.readdirSync(origem).filter(f => /^aula\d+\.mp4$/.test(f)).map(f => [path.join(origem, f), f.replace('.mp4', '')]), ...fs.readdirSync(path.join(raiz, 'entrega-arquivos')).filter(f => f.endsWith('.zip')).map(f => [path.join(raiz, 'entrega-arquivos', f), f.replace('.zip', '')])];
for (const [f, nome] of L) {
  const b = fs.readFileSync(f), d = path.join(alvo, nome); fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true });
  for (let i = 0; i * PED < b.length; i++) fs.writeFileSync(path.join(d, String(i).padStart(3, '0') + '.bin'), b.subarray(i * PED, (i + 1) * PED));
  fs.writeFileSync(path.join(d, 'info.json'), JSON.stringify({ tamanho: b.length, pedaco: PED })); console.log(nome, (b.length / 1e6).toFixed(1) + ' MB');
}
