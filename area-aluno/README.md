# Área do aluno

Aplicativo dos cursos Clone de IA e Editor com IA: login, primeiro acesso com troca de senha, imagem "Salvar dados",
aulas em vídeo, materiais, missão, certificado e painel do professor. Roda no Cloudflare (Workers + D1).

Os vídeos e os textos pagos **não** ficam aqui, porque este repositório é público. Eles entram só na publicação.

## Como o acesso é liberado

1. A Kiwify avisa a compra em `/api/kiwify` (assinada com o token do webhook).
2. O nome do produto decide o curso: "Clone" libera Clone, "Editor" libera Editor, os dois nomes juntos liberam os dois.
   Produto com outro nome aparece no painel, em "Últimos avisos", para você ligar ao curso com um toque.
3. O aluno entra com o e-mail da compra. A primeira senha é o que vem antes do @ mais `123`, e só serve uma vez: o
   aplicativo pede uma senha nova na hora.
4. Reembolso ou chargeback tira só o que aquele pedido liberou.

Vendas por Pix: abra `/painel.html`, escreva o e-mail e toque em "Liberar acesso".

## Publicar

```bash
npm install
cp conteudo/aulas.exemplo.js conteudo/aulas.js     # e preencha
node ferramentas/preparar.mjs <pasta com aula1.mp4…> # corta os vídeos em pedaços
npx wrangler d1 create aulas-gabriel-km             # só na primeira vez; copie o database_id para wrangler.jsonc
npx wrangler secret put ADMIN_SENHA                 # senha do painel
npx wrangler secret put SEGREDO                     # texto aleatório longo; nunca troque depois
npm run publicar
```

Depois, em `/painel.html`, cole o token do webhook da Kiwify.

## Testar

```bash
printf 'ADMIN_SENHA=painel-teste\nSEGREDO=segredo-teste\n' > .dev.vars
npx wrangler dev --port 8787      # em um terminal
npm run teste                     # em outro
```
