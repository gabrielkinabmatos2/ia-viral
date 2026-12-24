#!/bin/bash
# versao curta completa: imagem (4 processos), som, juncao e conferencia. Saida: ../entrega/pare_de_ficar_para_tras_curto.mp4
cd "$(dirname "$0")"; mkdir -p cseg aud ../entrega; O=../entrega/pare_de_ficar_para_tras_curto.mp4
printf "0 220\n220 440\n440 550\n550 660\n660 770\n770 879\n" | xargs -P 4 -L1 bash -c 'python3 curto.py $0 $1 cseg/c$(printf %03d $0).mp4 > cseg/l$0.txt 2>&1' || { tail -n2 cseg/l*.txt; exit 1; }
python3 curto_som.py || exit 1
printf "file 'cseg/c%s.mp4'\n" 000 220 440 550 660 770 > clista.txt
ffmpeg -y -loglevel error -f concat -safe 0 -i clista.txt -i aud/c_final.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -movflags +faststart $O
ffprobe -v error -show_entries stream=codec_name,width,height,nb_frames,duration -of default=nw=1 $O
