#!/usr/bin/env bash
# Monta o vídeo inteiro: pausas da voz -> quadros -> trilha/efeitos -> MP4 final.
# Precisa de: node + playwright, python3 + numpy + scipy, ffmpeg e a pasta ../biblioteca-sfx (efeitos e samples da trilha).
set -euo pipefail
cd "$(dirname "$0")"
python3 scripts/tighten.py                 # audio/voz.mp3 + audio/words.json -> audio/voz_tight.wav + timing.js
node scripts/render.js                     # quadros 1080x1920 30fps -> saida/video_sem_audio.mp4 + audio/sfx.json
python3 scripts/audio.py                   # trilha + efeitos da biblioteca + voz -> audio/mix.wav (-14 LUFS)
ffmpeg -v error -y -i saida/video_sem_audio.mp4 -i audio/mix.wav -map 0:v -map 1:a \
  -c:v libx264 -preset slow -crf 20 -profile:v high -pix_fmt yuv420p \
  -af "aresample=192000,alimiter=limit=0.75:level=false:attack=8:release=80,aresample=48000" -c:a aac -b:a 192k -ar 48000 -movflags +faststart -shortest saida/video_final_1080x1920.mp4
echo "pronto: saida/video_final_1080x1920.mp4"
