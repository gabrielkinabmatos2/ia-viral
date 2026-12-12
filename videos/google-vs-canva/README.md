# Vídeo: "O Google entrou na guerra contra o Canva e o ChatGPT"

Modelo de vídeo vertical (1080×1920, 30 fps, ~59 s) em motion design, feito em código: cada quadro é
desenhado em HTML/CSS/JS e renderizado com o Chromium. Narração com a voz **Gabriel** (clone do ElevenLabs),
legenda palavra a palavra sincronizada pela transcrição, trilha e efeitos sonoros sintetizados (sem músicas
ou arquivos de terceiros).

## O que tem no vídeo
| Tempo | Cena | O que acontece |
|---|---|---|
| 0–5,9 s | Gancho | "O GOOGLE ENTROU NA GUERRA" já no quadro 0, Google bate com boom, Canva e ChatGPT entram com "VS" |
| 5,9–10,3 s | Lançamento | Cartões 3D do Veo 3 e do Gemini, imagens geradas saindo do Gemini |
| 10,3–11,6 s | Grátis | Dígitos girando e caindo em R$ 0,00 + carimbo GRÁTIS |
| 11,6–14,5 s | Sem marca d'água / sem limite | Marca d'água apagada por um feixe, contador de exportações virando ∞ |
| 14,5–16,6 s | Qualidade absurda | Imagem pixelada ficando nítida em 5 passos, boom no "absurda" |
| 16,6–25,7 s | 1 frase → 10 slides | Prompt digitado, leque de 10 slides, coverflow 3D, slides ganham a paleta da marca |
| 25,7–27,6 s | Cap. 2 "O mais insano" | Transição em mosaico, texto com glitch, riser |
| 27,6–33,7 s | Analisa o perfil | Scanner no perfil, tom da audiência, "antes × adaptado" + chave automática |
| 33,7–40,6 s | Cap. 3 "O teste" | Chat do Gemini, prompt digitado no ritmo da fala, cronômetro 0→11 s, resultado |
| 40,6–43,1 s | Pronto pra postar | Celular com o post deslizando + carimbo |
| 43,1–51,2 s | Cap. 4 "3 passos" | Navegador no AI Studio → conectar conta grátis → escolher Gemini 2.5 Pro |
| 51,2–52,5 s | Comece a criar | Explosão de brilhos |
| 52,5–59,4 s | CTA | Guia "passo a passo", bio do @gabriel_km_1, botão Seguir → Seguindo, "IA DO JEITO CERTO" |

Fixo o vídeo todo: título "Google vs Canva vs ChatGPT 🤯", barra de progresso em 4 capítulos e etiqueta "01/04 · …".

## Antes de postar
- **O carrossel mostrado é uma simulação** (os slides de "produtividade pra criadores" foram desenhados aqui).
  Se você fez o teste de verdade no Gemini, troque as cenas do resultado (33,7–43,1 s) pela gravação de tela real:
  prova real segura mais a retenção e a confiança do que animação.
- Confira se as promessas do roteiro (grátis, sem marca d'água, sem limite, análise do perfil) valem hoje para a sua conta.

## Como refazer / trocar o roteiro
1. Gere a narração no ElevenLabs com a voz "Gabriel" e salve como `audio/voz.mp3`
   (escreva números por extenso para a voz ler certo: "Veo três", "dez slides", "dois ponto cinco").
2. Transcreva com o ElevenLabs Scribe e salve o JSON com as palavras e tempos como `audio/words.json`.
3. Rode `./build.sh` (precisa de node com playwright, python3 com numpy e scipy, e ffmpeg).

Passos separados:
- `python3 scripts/tighten.py` — encurta as pausas da voz (sem acelerar a fala) e gera `timing.js`.
- `node scripts/render.js --sheet 1.6` — folha de contato rápida em `saida/folha.png` para revisar o visual.
- `node scripts/render.js --stills 0,12.5` — quadros soltos em `saida/stills/`.
- `node scripts/render.js --capa 4.9` — capa sem legenda: `saida/capa_1080x1920.png` e o recorte do feed `saida/capa_feed_1080x1350.png`.
- `node scripts/render.js` — todos os quadros → `saida/video_sem_audio.mp4` (≈4 min em 4 núcleos).
- `python3 scripts/audio.py` — trilha 120 BPM + efeitos + voz → `audio/mix.wav` (-14 LUFS, trilha ~17 dB abaixo da voz).

Para ver a animação no navegador, abra `index.html` (toca em loop) ou `index.html?t=20` (congela em 20 s).

## Onde mexer
- `video.js` — as cenas. Cada tempo usa o índice da palavra na narração: `W(55)` é o início da 56ª palavra
  ("dez"). Se mudar o roteiro, os índices mudam: a lista sai em `timing.js`.
- Efeitos sonoros: cada cena registra os seus com `sfx(tempo, 'whoosh' | 'boom' | 'pop' | 'click' | 'tick' | 'ding' | 'stamp' | 'glitch' | 'riser' | 'shimmer' | 'scan' | 'key', volume)`.
  Toda troca de cena ganha um whoosh automático.
- Legendas: `GROUPS` (blocos de 1–3 palavras), `KEY` (palavras-chave em serif itálica colorida), `DISP` (como a palavra aparece escrita, ex.: "dez" → "10").
- `index.html` — estilos (cores, fontes, cartões).
- Fontes: Anton, Inter Tight, Instrument Serif, JetBrains Mono e Noto Color Emoji (todas com licença livre, em `assets/fonts/`).

A narração (`audio/*.mp3`, `audio/*.wav`) não vai para o repositório porque ele é público e o áudio tem a sua voz clonada.
