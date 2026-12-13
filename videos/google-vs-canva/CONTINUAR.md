# Continuar de onde parou

Gatilho: quando o usuário disser **"lembra da conversa de agora?"**, leia este arquivo e continue o trabalho
daqui, sem pedir para ele repetir nada. Estado salvo em 12/12/2026.

## O que foi feito
- Vídeo vertical do **Pomelli** (Google Labs) "Google vs Canva vs ChatGPT", em motion design feito em código.
  Narração com a voz clonada **Gabriel** (ElevenLabs). Roteiro em `roteiro/roteiro_e_post.md`, fontes em
  `roteiro/fontes.md`.
- v1 (Veo 3 / Gemini / AI Studio) foi descartada: as afirmações estavam desatualizadas ou eram falsas.
- v2: roteiro novo do Pomelli, com fatos checados.
- O usuário passou a v2 no app **Blow UP** (emulador BlueStacks no PC dele). O app apontou:
  - "tom linear, falta variação de energia nos picos";
  - "transição pro CTA final soa corrida e colada ao resto".
- A **v3** corrige os dois pontos:
  - narração regerada com tags de emoção do eleven_v4 nos picos;
  - pausas mantidas antes de "Pomelli", "Mas" e "Quer";
  - a trilha para em "Só um detalhe" e volta com whoosh + impacto no CTA;
  - 1,6 s a mais no final.
- Números da v3: 46,9 s, -14,6 LUFS, pico real -1,9 dBTP. O MP4 e a capa foram enviados ao usuário no chat.

## O que falta: postar no Instagram (@gabriel_km_1)
- O usuário aprovou postar o Reel v3. Título escolhido por ele, vindo do Blow UP:
  "Canva e ChatGPT em perigo? Conhece o Pomelli?". Ele escreveu "Pomeli"; corrigimos para Pomelli.
- A legenda está pronta em `roteiro/roteiro_e_post.md` → "Legenda pronta para colar". A postagem vai com a capa,
  aparecendo no feed, e com o rótulo de IA (por causa da voz clonada).
- **Não foi publicado.** Motivos:
  - O Instagram só aceita vídeo por link público.
  - O GitHub bloqueou criar release nesta sessão ("not permitted for this session type"), então não houve
    hospedagem temporária.
  - A extensão Claude in Chrome não estava conectada (o usuário pediu para usar o Chrome dele, logado no
    Instagram).
- Opções oferecidas ao usuário (ele ainda não escolheu):
  1. Ele posta pelo instagram.com no Chrome: Criar → Postar → vídeo → recorte "Original" → capa JPEG → legenda
     → Configurações avançadas → rótulo de IA → Compartilhar.
  2. Ele manda um link do Dropbox. Troque o final para `?dl=1` e publique pelo Windsor.ai:
     - connector `instagram`, account `17841445831618704`, action `create_video_post`;
     - params: `video_url`, `caption`, `cover_url` (JPEG público ou link do action `upload_image`),
       `share_to_feed: true`, `is_ai_generated: true`.
- **Antes de publicar**:
  - pergunte se ele já postou à mão, para não duplicar;
  - confirme de novo, porque a publicação sai na hora;
  - lembre que o "passo a passo completo" precisa estar no link da bio, porque o vídeo promete isso;
  - confira no Pomelli se continua grátis, no Brasil e só em inglês.
- Sugestão pendente: passar a v3 no Blow UP de novo para ver se os dois avisos sumiram.

## Recursos
- **ElevenLabs**:
  - voz Gabriel: `voice_id CCbAazaUUtByoLNvNeYa`, modelo `eleven_v4`, flow `IIuiEWMfcvMYqpvASzpV`;
  - a narração v3 é a sessão `Jp600cedYiMzjdhczOHc` (custou 392,5 créditos; sobraram cerca de 875 em dez/2026);
  - **não regere**: baixe de novo pelo flow (`creative_get_flow_run_status` com o flow_id e esse session_id)
    e salve como `audio/voz.mp3`.
- **Windsor.ai**: Instagram conectado (gabriel_km_1, id `17841445831618704`).
- O PC do usuário não está acessível pela nuvem: nenhuma pasta foi compartilhada no Remote Control.

## Refazer o vídeo (se a máquina foi recriada, `saida/` e `audio/*.mp3` somem)
1. Coloque a narração v3 em `audio/voz.mp3`. `audio/words.json` e `timing.js` já estão no git.
2. Rode `bash build.sh` (precisa de node + playwright, python3 + numpy + scipy e ffmpeg). Ele gera
   `saida/video_final_1080x1920.mp4`.
3. Rode `node scripts/render.js --capa 4.9` para gerar `saida/capa_1080x1920.png` e `saida/capa_feed_1080x1350.png`.
   Para o Instagram, converta a capa em JPEG.

## Combinados
- A narração com voz clonada e o MP4 não vão para o repositório público (estão no `.gitignore`).
- Todo o trabalho está no branch `claude/zealous-cannon-bw69qb`.
- Não postar, não gastar créditos e não publicar nada sem o "sim" do usuário para aquela ação específica.
