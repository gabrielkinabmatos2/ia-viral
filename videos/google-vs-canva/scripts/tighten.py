"""Encurta as pausas da narração (sem acelerar a voz) e gera timing.js com o tempo de cada palavra.

Uso: python3 scripts/tighten.py
Lê  audio/voz.mp3 + audio/words.json (transcrição do ElevenLabs Scribe)
Gera audio/voz_tight.wav + timing.js
"""
import json, subprocess, sys
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
SR = 48000
LEAD = 0.10        # silêncio antes da 1ª palavra (o "hit" do frame 0 entra aqui)
KEEP = 0.085       # quanto de respiro fica de cada lado de uma pausa
MIN_GAP = 0.20     # pausas menores que isso ficam como estão
TAIL = 0.45
# pausas de propósito (respiro antes de uma virada): a pausa antes dessas palavras fica com até X segundos
KEEP_BEFORE = {"pomelli": 0.40, "mas": 0.45, "quer": 0.75}

raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(ROOT / "audio/voz.mp3"), "-f", "f32le",
                      "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
a = np.frombuffer(raw, np.float32).copy()
import re, unicodedata
norm = lambda x: "".join(c for c in unicodedata.normalize("NFD", x.lower()) if c.isalnum())
# só palavras faladas: tira as marcações de direção da voz, como [excited] ou [pause]
words = [w for w in json.load(open(ROOT / "audio/words.json"))["words"]
         if w.get("type") == "word" and not re.fullmatch(r"\[.*\]", w["text"].strip())]

# energia em janelas de 10 ms para achar o silêncio real dentro de cada intervalo entre palavras
hop = SR // 100
env = np.sqrt(np.convolve(a ** 2, np.ones(hop) / hop, mode="same") + 1e-12)
db = 20 * np.log10(env)
quiet = db < -40

cuts = []  # (início, fim) em segundos a remover
for w0, w1 in zip(words, words[1:]):
    gs, ge = w0["end"] - 0.05, w1["start"] + 0.05
    i0, i1 = int(gs * SR), int(ge * SR)
    q = quiet[i0:i1]
    if q.size == 0 or not q.any():
        continue
    # maior trecho contínuo de silêncio dentro do intervalo
    best, cur, bs, s = 0, 0, 0, 0
    for k, v in enumerate(q):
        if v:
            if cur == 0: s = k
            cur += 1
            if cur > best: best, bs = cur, s
        else:
            cur = 0
    d = best / SR
    ss = (i0 + bs) / SR
    want = KEEP_BEFORE.get(norm(w1["text"]))
    if want is not None:
        if d > want + 0.02:
            cuts.append((ss + want / 2, ss + d - want / 2))
    elif d >= MIN_GAP:
        cuts.append((ss + KEEP, ss + d - KEEP))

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

tw = [{"i": i, "w": w["text"], "s": round(remap(w["start"]), 3), "e": round(remap(w["end"]), 3)}
      for i, w in enumerate(words)]
dur = len(y) / SR

wav = ROOT / "audio/voz_tight.wav"
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-",
                "-c:a", "pcm_s16le", str(wav)], input=y.astype(np.float32).tobytes(), check=True)
(ROOT / "timing.js").write_text("// gerado por scripts/tighten.py\nwindow.VOICE_DURATION = %.3f;\nwindow.WORDS = %s;\n"
                                % (dur, json.dumps(tw, ensure_ascii=False)))
print(f"pausas cortadas: {len(cuts)}  |  original {len(a)/SR:.2f}s -> {dur:.2f}s")
