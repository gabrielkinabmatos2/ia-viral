# Vídeo: "O Google entrou na guerra contra o Canva e o ChatGPT"

Modelo de vídeo vertical (1080×1920, 30 fps, 47 s) em motion design, feito em código: cada quadro é
desenhado em HTML/CSS/JS e renderizado com o Chromium. Narração com a voz **Gabriel** (clone do ElevenLabs),
legenda palavra a palavra sincronizada com a narração, trilha e efeitos sonoros sintetizados (sem músicas
ou arquivos de terceiros).

**Roteiro v2 (dez/2026)** — a versão 1 falava de Veo 3, Gemini 2.5 Pro e AI Studio "grátis e sem marca d'água",
o que já não vale. A v2 fala do **Pomelli**, do Google Labs, que faz o que o roteiro prometia (lê a sua marca e
cria posts e vídeos com a cara dela). Texto e fontes em `roteiro/`.

**v3** — depois da análise do Blow UP ("tom linear" e "transição pro CTA corrida"): narração regerada com
direção de energia nos picos (tags do eleven_v4), respiros mantidos antes de "Pomelli", "Mas" e "Quer"
(`KEEP_BEFORE` em `scripts/tighten.py`), trilha parada em "Só um detalhe" e de volta com whoosh + impacto
no CTA, e 1,6 s a mais no final.

## O que tem no vídeo
| Tempo | Cena | O que acontece |
|---|---|---|
| 0–6,0 s | Gancho | "O GOOGLE ENTROU NA GUERRA" já no quadro 0, Google bate com boom, Canva e ChatGPT entram com "VS" |
| 6,0–9,3 s | O nome | Letras embaralhadas travam em "Pomelli", selo Google Labs |
| 9,3–10,4 s | De graça | Dígitos girando e caindo em R$ 0,00 + carimbo GRÁTIS |
| 10,4–12,2 s | Brasil | Globo girando, pino cai no Brasil, carimbo "FUNCIONA NO BRASIL" |
| 12,2–18,0 s | DNA da marca | Link colado no navegador, scanner lendo o site, painel com tom de voz, cores e fontes |
| 18,0–20,6 s | Cap. 2 "O mais insano" | Transição em mosaico, texto com glitch, a trilha para |
| 20,6–23,9 s | Campanha inteira | Leque de 10 slides, coverflow 3D, slides ganham as cores da marca |
| 23,9–25,8 s | Revisa e posta | Celular com o post deslizando + carimbo |
| 25,8–27,9 s | Cap. 3 "Agora em vídeo" | "FAZ VÍDEO" com glitch, botão de play |
| 27,9–31,8 s | Fotos → vídeo | 3 fotos voam para dentro do celular, vídeo vertical tocando, selo 9:16, notas musicais |
| 31,8–36,5 s | Cap. 4 "3 passos" | Abrir o Pomelli → login com a conta Google → colar o link do site |
| 36,5–39,9 s | Só um detalhe | Idioma: English ✓ / Português "ainda não" + carimbo "SÓ EM INGLÊS", trilha parada |
| 39,9–46,9 s | CTA | Whoosh + impacto, trilha volta, guia "passo a passo", bio do @gabriel_km_1, botão Seguir → Seguindo, "IA DO JEITO CERTO" |

Fixo o vídeo todo: título "Google vs Canva vs ChatGPT 🤯", barra de progresso em 4 capítulos e etiqueta "01/04 · …".

## Antes de postar
- **As telas são ilustrações**, não gravações do Pomelli: o site "seusite.com.br", o painel de DNA, a campanha e o
  vídeo no celular foram desenhados aqui, sem copiar a interface nem a marca do Pomelli. Se você gravar a tela do
  Pomelli com o seu site, troque a cena do DNA (12,2–18 s) ou a da campanha (20,6–23,9 s) pela gravação:
  prova real segura mais a retenção e a confiança do que animação.
- O CTA promete "o passo a passo completo na bio": deixe o guia no link da bio antes de postar.
- Ferramentas do Google Labs mudam rápido (preço, países, idioma). Confira em `roteiro/fontes.md` e no próprio
  Pomelli se continua grátis, liberado no Brasil e só em inglês no dia de postar.

## Como refazer / trocar o roteiro
1. Gere a narração no ElevenLabs com a voz "Gabriel" e salve como `audio/voz.mp3`
   (escreva números por extenso para a voz ler certo: "dez slides", "dois ponto cinco").
2. Salve o JSON com as palavras e tempos como `audio/words.json` (o ElevenLabs devolve junto com a fala;
   se não vier, transcreva com o Scribe).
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
- `video.js` — as cenas. Cada tempo usa o índice da palavra na narração: `W(20)` é o início da 21ª palavra
  ("Pomelli"). Se mudar o roteiro, os índices mudam: a lista sai em `timing.js`, e a tabela `CHECK` no
  começo das cenas para o vídeo com uma mensagem dizendo qual palavra não bate.
- Efeitos sonoros: cada cena registra os seus com `sfx(tempo, 'whoosh' | 'boom' | 'pop' | 'click' | 'tick' | 'ding' | 'stamp' | 'glitch' | 'riser' | 'shimmer' | 'scan' | 'key', volume)`.
  Toda troca de cena ganha um whoosh automático.
- Legendas: os blocos de 1–3 palavras saem sozinhos da narração; `KEYW` lista as palavras-chave (serif itálica colorida)
  e `DISP` muda como uma palavra aparece escrita (ex.: "dez" → "10").
- `index.html` — estilos (cores, fontes, cartões).
- Fontes: Anton, Inter Tight, Instrument Serif, JetBrains Mono e Noto Color Emoji (todas com licença livre, em `assets/fonts/`).

A narração (`audio/*.mp3`, `audio/*.wav`) não vai para o repositório porque ele é público e o áudio tem a sua voz clonada.
