# Continuar de onde parou — vídeo "6 trocas no prompt"

Estado salvo em 13/12/2026. Trabalho no branch `claude/jolly-maxwell-xhhv5c`.

## O que foi feito
- Pedido do usuário: vídeo novo, mesma identidade e qualidade do vídeo do Pomelli (`../google-vs-canva`, que
  ficou intacto), com prioridade máxima nos efeitos sonoros, formato aceito pelo Blow UP.
- Biblioteca de efeitos reutilizável em `../biblioteca-sfx`: 553 sons CC0 em 9 pastas, com catálogo, página para
  ouvir (`ouvir.html`) e `sfx.py` para usar em qualquer vídeo. Fontes e licenças em `../biblioteca-sfx/LICENCAS.md`.
  Freesound, Pixabay e Mixkit estão bloqueados na rede desta nuvem; os sons vieram do kit Wyzowl (CC0, pelo npm),
  dos samples do Sonic Pi (CC0, pelo arquivo do Ubuntu) e do uisfx (CC0, pelo npm).
- Narração nova com a voz Gabriel (1 geração, 574 créditos; sobraram cerca de 300).
- Vídeo final de 65,2 s, 1080×1920, 30 fps, H.264 + AAC, -14 LUFS. MP4 e capa enviados ao usuário no chat.
- Blow UP: não há especificação técnica pública do app; usamos o padrão de Reels/TikTok/Shorts, o mesmo da v3
  do vídeo anterior, que o app aceitou.

## O que falta
- O usuário assistir e, se quiser, passar no Blow UP. Ajustes pedidos entram em `video.js` (cenas/efeitos) ou
  `scripts/audio.py` (trilha/volumes) e `bash build.sh` refaz tudo.
- Postar: **só com o "sim" do usuário** para aquela postagem. Título e legenda prontos em
  `roteiro/roteiro_e_post.md`. Marcar o rótulo de IA (voz clonada).

## Recursos
- ElevenLabs, voz Gabriel `CCbAazaUUtByoLNvNeYa`, modelo `eleven_v4`.
  - Narração: flow `su1CDIsU3CRyxT0yTu2K`, sessão `PyCOt35vih2h6vxcA10r`, geração `64fxJczTp0aTE4DlT3PU`.
    **Não regere**: baixe de novo com `creative_get_flow_run_status` (flow_id + session_id) e salve em `audio/voz.mp3`.
  - Transcrição com tempos (Scribe): já salva em `audio/words.json`.
- Refazer o vídeo numa máquina nova: `audio/voz.mp3` no lugar, depois `bash build.sh` e
  `node scripts/render.js --capa 52.4` (converta a capa para JPEG; recortes do feed no README).

## Combinados
- A narração com voz clonada e o MP4 não vão para o repositório público (estão no `.gitignore`).
- Não postar, não gastar créditos e não publicar nada sem o "sim" do usuário para aquela ação específica.
- Não sobrescrever arquivos originais: trabalhar em cópia.
