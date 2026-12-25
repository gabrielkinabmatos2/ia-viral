// Tabelas. São criadas sozinhas na primeira visita, então não há passo de instalação do banco.
const TABELAS = [
  `CREATE TABLE IF NOT EXISTS alunos (id INTEGER PRIMARY KEY, email TEXT UNIQUE NOT NULL, nome TEXT, senha TEXT, sal TEXT, criado TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS pedidos (id TEXT PRIMARY KEY, email TEXT NOT NULL, cursos TEXT NOT NULL, origem TEXT NOT NULL, produto TEXT, ativo INTEGER NOT NULL, atualizado TEXT NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS pedidos_email ON pedidos (email)`,
  `CREATE TABLE IF NOT EXISTS sessoes (token TEXT PRIMARY KEY, aluno INTEGER NOT NULL, admin INTEGER NOT NULL DEFAULT 0, expira INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS progresso (aluno INTEGER NOT NULL, aula TEXT NOT NULL, feita TEXT, segundos REAL NOT NULL DEFAULT 0, PRIMARY KEY (aluno, aula))`,
  `CREATE TABLE IF NOT EXISTS certificados (codigo TEXT PRIMARY KEY, aluno INTEGER NOT NULL, curso TEXT NOT NULL, nome TEXT NOT NULL, emitido TEXT NOT NULL, UNIQUE (aluno, curso))`,
  `CREATE TABLE IF NOT EXISTS tentativas (chave TEXT NOT NULL, quando INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS tentativas_chave ON tentativas (chave, quando)`,
  `CREATE TABLE IF NOT EXISTS produtos (id TEXT PRIMARY KEY, nome TEXT, cursos TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS avisos (id INTEGER PRIMARY KEY, quando TEXT NOT NULL, tipo TEXT, email TEXT, pedido TEXT, produto TEXT, nome_produto TEXT, resultado TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS ajustes (chave TEXT PRIMARY KEY, valor TEXT NOT NULL)`,
];
let pronto = null;
export function preparar(DB) {
  pronto ??= DB.batch(TABELAS.map(s => DB.prepare(s))).catch(e => { pronto = null; throw e; });
  return pronto;
}
export const agora = () => new Date().toISOString();
export async function ajuste(DB, chave) { return (await DB.prepare('SELECT valor FROM ajustes WHERE chave=?').bind(chave).first())?.valor ?? null; }
export function gravarAjuste(DB, chave, valor) { return DB.prepare('INSERT INTO ajustes VALUES (?,?) ON CONFLICT(chave) DO UPDATE SET valor=excluded.valor').bind(chave, valor).run(); }

export async function garantirAluno(DB, email, nome) {
  await DB.prepare('INSERT INTO alunos (email,nome,criado) VALUES (?,?,?) ON CONFLICT(email) DO UPDATE SET nome=COALESCE(alunos.nome, excluded.nome)').bind(email, nome || null, agora()).run();
  return DB.prepare('SELECT * FROM alunos WHERE email=?').bind(email).first();
}
/** Cursos liberados = soma de todos os pedidos ativos daquele e-mail. */
export async function cursosDe(DB, email) {
  const { results } = await DB.prepare('SELECT cursos FROM pedidos WHERE email=? AND ativo=1').bind(email).all();
  return [...new Set(results.flatMap(r => r.cursos.split(',')))].filter(Boolean).sort();
}
