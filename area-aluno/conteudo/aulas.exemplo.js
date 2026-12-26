// Modelo do conteúdo. Copie para conteudo/aulas.js (que fica fora do GitHub) e preencha.
export const CURSOS = [
  { id: 'editor', nome: 'Editor com IA', resumo: 'Uma frase sobre o curso.', aulas: [
    // n: 0 marca a aula de preparação: ela aparece como "Comece aqui" e a numeração começa na próxima
    { id: 'editor-0', n: 0, titulo: 'Prepare o seu celular', resumo: 'O que instalar antes de começar.', video: 'aula0', capa: 'aula0', minutos: 4, passos: [], prompts: [], ajuda: [], missao: ['Item para marcar'] },
    { id: 'editor-1', titulo: 'Título da aula', resumo: 'O que a pessoa aprende.', video: 'aula1', capa: 'aula1', minutos: 3,
      passos: [['Nome do passo', 'Como fazer.']],
      prompts: [['Nome do comando', 'Texto para copiar e colar na IA.']],
      ajuda: [['Dúvida comum', 'Resposta curta.']],
      missao: ['Item para marcar'],
      arquivos: [{ id: 'pacote-sfx', nome: 'pacote.zip', titulo: 'Pacote', detalhe: 'O que tem dentro' }] } ] },
  // bonus: true libera o curso sozinho para quem tem qualquer outro ativo. Não tem certificado e não aparece no painel.
  // cada arquivo é lido de entrega-arquivos/<id>.zip; botao muda o texto do botão de baixar
  { id: 'claude', nome: 'Bônus: nome do bônus', bonus: true, resumo: 'Uma frase sobre o bônus.', aulas: [
    { id: 'claude-1', titulo: 'Título da aula', resumo: 'O que a pessoa aprende.', video: 'aula6', capa: 'aula6', minutos: 2, passos: [], prompts: [], ajuda: [], missao: ['Item para marcar'],
      arquivos: [{ id: 'skill-exemplo', nome: 'exemplo.zip', botao: 'Baixar skill', titulo: 'Exemplo', detalhe: 'Para que serve' }] } ] },
];
