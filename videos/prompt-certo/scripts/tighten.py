"""Encurta as pausas da narração (sem acelerar a voz) e gera timing.js com o tempo de cada palavra.

Uso: python3 scripts/tighten.py
Lê  audio/voz.mp3 + audio/words.json (tempos das palavras do ElevenLabs Scribe)
Gera audio/voz_tight.wav + timing.js

Diferença do vídeo anterior: as pausas são achadas direto no áudio (silêncio real), porque o alinhamento
estica o fim das palavras para dentro das pausas e o método antigo deixava respiros longos demais.
"""
import json, re, subprocess, unicodedata
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
SR = 48000
LEAD = 0.10        # silêncio antes da 1ª palavra (o "hit" do frame 0 entra aqui)
KEEP = 0.075       # quanto de respiro fica de cada lado de uma pausa
MIN_GAP = 0.18     # pausas menores que isso ficam como estão
TAIL = 0.45
# respiros de propósito (antes de uma virada): a pausa antes dessas palavras fica com até X segundos
KEEP_BEFORE = {"mas": 0.30, "uma": 0.42, "quer": 0.70}

raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(ROOT / "audio/voz.mp3"), "-f", "f32le",
                      "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
a = np.frombuffer(raw, np.float32).copy()
norm = lambda x: "".join(c for c in unicodedata.normalize("NFD", x.lower()) if c.isalnum())
# só palavras faladas: tira as marcações de direção da voz ([excited], [long pause] vem partido em 2)
words = [w for w in json.load(open(ROOT / "audio/words.json"))["words"]
         if w.get("type") == "word" and not (w["text"].strip().startswith("[") or w["text"].strip().endswith("]"))]

hop = SR // 100
env = np.sqrt(np.convolve(a ** 2, np.ones(hop) / hop, mode="same") + 1e-12)
quiet = 20 * np.log10(env) < -40
# trechos contínuos de silêncio
sil, s = [], None
for i in range(0, len(quiet), hop // 4):
    if quiet[i] and s is None: s = i
    if not quiet[i] and s is not None:
        sil.append((s / SR, i / SR)); s = None
sil = [(x, y) for x, y in sil if y - x >= MIN_GAP and x > words[0]["start"] and y < words[-1]["end"] + 0.2]

cuts = []
for x, y in sil:
    nxt = next((w for w in words if w["start"] >= y - 0.12), None)
    want = KEEP_BEFORE.get(norm(nxt["text"])) if nxt and abs(nxt["start"] - y) < 0.25 else None
    d = y - x
    if want is not None:
        if d > want + 0.02: cuts.append((x + want / 2, y - want / 2))
    else:
        cuts.append((x + KEEP, y - KEEP))

last_end = words[-1]["end"]
segs, t = [], 0.0
for c0, c1 in cuts:
    segs.append((t, c0)); t = c1
segs.append((t, min(len(a) / SR, last_end + TAIL)))

xf = int(0.008 * SR)
out = [np.zeros(int(LEAD * SR), np.float32)]
for s0, s1 in segs:
    seg = a[int(s0 * SR):int(s1 * SR)].copy()
    if len(seg) > 2 * xf:
        seg[:xf] *= np.linspace(0, 1, xf); seg[-xf:] *= np.linspace(1, 0, xf)
    out.append(seg)
y = np.concatenate(out)


def remap(t):
    acc = LEAD
    for s0, s1 in segs:
        if t <= s1:
            return acc + max(0.0, t - s0)
        acc += s1 - s0
    return acc


tw = []
for i, w in enumerate(words):
    s_, e_ = remap(w["start"]), remap(w["end"])
    tw.append({"i": i, "w": w["text"], "s": round(s_, 3), "e": round(max(e_, s_ + 0.05), 3)})
# o alinhamento estica o fim da palavra para dentro da pausa: limita ao início da próxima
for a_, b_ in zip(tw, tw[1:]):
    a_["e"] = round(min(a_["e"], b_["s"]), 3)
dur = len(y) / SR

wav = ROOT / "audio/voz_tight.wav"
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-",
                "-c:a", "pcm_s16le", str(wav)], input=y.astype(np.float32).tobytes(), check=True)
(ROOT / "timing.js").write_text("// gerado por scripts/tighten.py\nwindow.VOICE_DURATION = %.3f;\nwindow.WORDS = %s;\n"
                                % (dur, json.dumps(tw, ensure_ascii=False)))
print(f"pausas cortadas: {len(cuts)}  |  original {len(a)/SR:.2f}s -> {dur:.2f}s  |  {len(tw)} palavras")
