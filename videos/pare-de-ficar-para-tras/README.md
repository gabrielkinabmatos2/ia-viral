# Pare de Ficar Para Trás: clipe em anime

Clipe vertical (1080×1920, 30 fps, 205,8 s) do Gabriel KM cantando a música, feito só com código em cima dos desenhos dele.
Nenhum gerador pago foi usado.

## Como funciona
| Arquivo | O que faz |
|---|---|
| `codigo/rig.py` | Transforma cada pose em "boneco": 7 formas de boca + repouso, piscada, respiração, balanço e luz de contorno |
| `codigo/fx.py` | Cenários e efeitos de anime: linhas de foco, aura, raios, cacos, painéis de mangá, etiquetas em pincelada |
| `codigo/core.py` | Tempo da música (131 BPM), boca por sílaba, legenda e placar "NÍVEL" |
| `codigo/scenes1.py`, `scenes2.py` | Os planos do clipe |
| `codigo/render.py` | Linha do tempo (117 planos, cada corte na batida) e transições |
| `codigo/sfx.py` | Efeitos sonoros sintetizados, nos mesmos tempos dos cortes |
| `codigo/words.json` | A letra cantada, palavra por palavra, com o tempo de cada uma e de cada som (fonema) |
| `codigo/curto.py`, `curto_som.py`, `curto.sh` | **Versão curta de 29,3 s**: 4 trechos da música emendados na batida, gancho novo e final em loop |
| `preparo/` | Recorte das poses, ampliação 4×, batida e alinhamento da letra |

## Boca sincronizada
Na primeira versão os tempos vinham do Whisper, que marca palavra cantada com atraso (metade das palavras do trecho curto passava de 100 ms).
Agora a boca segue os fonemas: `preparo/voz.py` isola a voz, `alinha.py` alinha os sons, `fala.py` junta as medições e `ajuste.py` crava à mão os versos da versão curta, conferidos no espectrograma e com `teste_de_corte.py`. `medir_boca.py` mede o resultado: correlação boca × voz de 0,48 (antes 0,12), com a boca 30 ms adiantada.
Os versos que não estão na versão curta usam só o alinhamento automático e ainda precisam de conferência.

## Para renderizar de novo
Versão curta: `cd codigo && ./curto.sh` (precisa também de `voz.wav`, gerado por `preparo/voz.py`). Versão longa:
1. Coloque ao lado de `codigo/`: `spr/x4/` (poses em PNG transparente) e `a/full.wav` (a música). Em `codigo/`: `fonts/` e `env.npy` (volume da música por quadro).
2. `cd codigo && ./run.sh` (ou `./run.sh 4 7` para refazer só os trechos 4 e 7, de 10 s cada).
3. `python3 sfx.py`, depois junte `seg/*.mp4` com o áudio usando ffmpeg.

Dependências: Python 3, `skia-python`, `opencv-python`, `numpy`, `scipy`, `soundfile`, ffmpeg.

A arte, a música, a voz e o vídeo **não** estão aqui, porque o repositório é público.
