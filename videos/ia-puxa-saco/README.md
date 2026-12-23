# "Sua IA tá puxando seu saco" (Reels/TikTok, 1080x1920, ~39 s)

Formato **Por Dentro**, identidade preto/amarelo/branco. Tudo é código: `index.html` + `video.js` desenham cada quadro a partir de `timing.js`.

```bash
./build.sh          # tudo (uns 3 min)
./build.sh audio    # só refaz o som sobre o vídeo já renderizado
node scripts/render.js --stills 0,4.6   # quadros soltos   |  --capa 0.3   |  --sheet 1
```
Abrir `index.html` no navegador mostra a prévia (sem som).

## Colocar a voz
1. `audio/voz.mp3` (ou .m4a/.wav) e `audio/words.json` = `[{"w":"palavra","s":0.0,"e":0.3}, ...]` (transcrição com tempo por palavra).
2. `./build.sh` → `saida/video_final_1080x1920.mp4`. `scripts/sincronizar.py` casa a fala com `roteiro/roteiro.json`, acerta só os silêncios entre frases e reposiciona animação, efeitos e trilha. A fala nunca é acelerada.

A voz e os MP4 ficam fora do repositório (`.gitignore`). Efeitos: `../biblioteca-sfx` (CC0). A trilha reaproveita a classe de `../prompt-certo/scripts/audio.py`.
Fontes: Anton, Montserrat e JetBrains Mono (OFL), Noto Color Emoji (OFL).
