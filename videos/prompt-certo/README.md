# Vídeo "6 trocas no prompt que mudam tudo" (Reels / TikTok / Shorts)

Motion design feito em código, na mesma identidade visual do vídeo `../google-vs-canva` (fundo escuro com grade
em perspectiva, gradiente azul → lilás → rosa, Anton + Inter Tight + Instrument Serif itálica + JetBrains Mono).
Este projeto é uma **cópia** do pipeline daquele vídeo: os arquivos originais não foram alterados.

- 1080×1920, 30 fps, H.264 (High) + AAC 192 kb/s 48 kHz, `faststart`, -14 LUFS, pico ≤ -1 dBTP.
- Duração: 71,5 s (v2). O roteiro não podia ser cortado e a voz nunca é acelerada; na v2 ganhou pausas entre
  os blocos e trechos mais lentos, a pedido da análise do Blow UP (ver `CONTINUAR.md`).
- Roteiro, estrutura das cenas, títulos e legenda: `roteiro/roteiro_e_post.md`.

## O que mudou em relação ao vídeo anterior
| | Antes (google-vs-canva) | Agora |
|---|---|---|
| Efeitos sonoros | 15 sons sintetizados no Python, repetidos | 231 efeitos, **109 sons diferentes**, gravados/produzidos (CC0), da `../biblioteca-sfx` |
| Sincronia do som | início do arquivo no tempo pedido | o **ponto de acerto** de cada som (pico do whoosh, batida do impacto) cai no quadro exato |
| Digitação | um clique repetido | uma tecla por letra (3 forças, tom variado), espaço, enter e "enviar" diferentes; digitação rápida no prompt forte |
| Trilha | sintetizada | bateria, baixo e pads gravados (pasta `09_ritmo`), 124 BPM em Dó menor, com breaks, paradas e drops nas palavras de impacto |
| Volume dos efeitos | fixo | todos igualados pelo volume percebido (catálogo) e balanceados contra a voz, cena a cena |
| Pausas da voz | pelo alinhamento das palavras | por detecção de silêncio no áudio (não corta respiração no meio da palavra) |

## Como montar
```bash
bash build.sh                       # tudo: pausas -> quadros -> mixagem -> MP4 final
node scripts/render.js --capa 59.1  # capa ("MUDA TUDO" + as 6 trocas): saida/capa_1080x1920.png
# para o feed/grade do perfil, recorte a capa a partir de y=40-50 para o título do topo não ser cortado:
# 1080x1350 (y 50-1400) e 1080x1440 (y 40-1480)
```
Precisa de node + playwright, python3 + numpy + scipy, ffmpeg, e da pasta `../biblioteca-sfx` ao lado.
A narração (`audio/voz.mp3`, voz clonada) não vai para o git; veja `CONTINUAR.md` para baixar de novo.

Atalhos para ajustar sem renderizar tudo:
```bash
node scripts/render.js --stills 3.5,17.9,51.4   # quadros soltos em saida/stills/
node scripts/render.js --sheet 1.2              # folha de contato (um quadro a cada 1,2 s) em saida/folha.png
node scripts/render.js --sfx && python3 scripts/audio.py   # refaz só a mixagem (audio/mix.wav + stems)
```

## Arquivos
- `index.html` + `video.js`: o vídeo inteiro. `window.renderAt(t)` desenha o instante `t`.
  - Cada cena é um `scene({start, end, tin, build, update})`; `tin` é a transição de entrada
    (cut, whip, zoom, glitch, swipe, mosaic, flash, spin, dissolve), cada uma com o seu som.
  - `sfx(t, id, db, {rate, pan})` marca um efeito da biblioteca no tempo `t` (o tempo vem das palavras: `W(I.tudo)`).
  - A barra de prompt (`pbar` / `pbConfig`) digita o prompt fraco, mata ele (laser, X, derreter, pixel, tesoura,
    backspace) e digita o prompt forte com as palavras-chave em gradiente.
- `timing.js`: tempo de cada palavra depois de encurtar as pausas (gerado por `scripts/tighten.py`).
- `scripts/tighten.py`: encurta pausas longas da narração sem mexer na velocidade da voz.
- `scripts/render.js`: renderiza os quadros com Chromium e exporta a lista de efeitos (`audio/sfx.json`).
- `scripts/audio.py`: trilha por seções + efeitos + voz, ducking, ambiência curta nos efeitos, loudnorm em duas
  passadas; grava `audio/uso_sfx.json` com quantas vezes cada som foi usado.
