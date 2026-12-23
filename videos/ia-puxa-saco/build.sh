#!/usr/bin/env bash
# Gera o vídeo. Sem audio/voz.* sai a versão sem narração; com a voz + audio/words.json sai a versão final, já sincronizada.
#   ./build.sh          tudo      |   ./build.sh audio   só refaz o som sobre o vídeo já renderizado
set -euo pipefail
cd "$(dirname "$0")"
if [ "${1:-}" = audio ]; then node scripts/render.js --sfx; else python3 scripts/sincronizar.py; node scripts/render.js; fi
python3 scripts/audio.py
NOME=video_sem_narracao; grep -q 'MODO = "voz"' timing.js && NOME=video_final
ffmpeg -v error -y -i saida/video_sem_audio.mp4 -i audio/mix.wav -c:v libx264 -preset medium -crf 20 -profile:v high -pix_fmt yuv420p \
  -af "aresample=192000,alimiter=limit=0.75:level=false:attack=8:release=80,aresample=48000" -c:a aac -b:a 192k -ar 48000 -movflags +faststart -shortest "saida/${NOME}_1080x1920.mp4"
ls -la "saida/${NOME}_1080x1920.mp4"
