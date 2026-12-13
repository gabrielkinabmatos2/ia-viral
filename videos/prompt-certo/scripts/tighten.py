"""Edita a narração (pausas, ritmo e ênfase) e gera timing.js com o tempo de cada palavra.

Uso: python3 scripts/tighten.py
Lê  audio/voz.mp3 + audio/words.json (tempos das palavras do ElevenLabs Scribe)
Gera audio/voz_tight.wav + timing.js

v1: só encurtava as pausas longas (o vídeo ficou "corrido").
v2 (depois da análise do Blow UP: "fluxo contínuo demais, falta pausa entre blocos", "pouca variação nos
contrastes", "trechos longos soam corridos", "desacelerar nos momentos de impacto"):
  - PAUSA: respiro de propósito antes de cada bloco (as 6 trocas, a regra, o CTA) e uma micro-pausa antes da
    versão certa do prompt ("Escreva:", "Peça:", "por", "diga:"). Se a pausa original for menor, entra silêncio.
  - DEVAGAR: os trechos longos e o momento de impacto ficam mais lentos (rubberband: muda o tempo sem mudar o tom).
  - ENFASE: as palavras de contraste ficam um pouco mais altas.
Nada é acelerado: a voz só fica igual ou mais lenta.
"""
import json, subprocess, unicodedata
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
SR = 48000
LEAD = 0.10        # silêncio antes da 1ª palavra (o "hit" do frame 0 entra aqui)
KEEP = 0.075       # quanto de respiro fica de cada lado de uma pausa comum
MIN_GAP = 0.18     # pausas comuns menores que isso ficam como estão
TAIL = 0.45

raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(ROOT / "audio/voz.mp3"), "-f", "f32le",
                      "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
a = np.frombuffer(raw, np.float32).copy()
norm = lambda x: "".join(c for c in unicodedata.normalize("NFD", x.lower()) if c.isalnum() and ord(c) < 128)
# só palavras faladas: tira as marcações de direção da voz ([excited], [long pause] vem partido em 2)
words = [w for w in json.load(open(ROOT / "audio/words.json"))["words"]
         if w.get("type") == "word" and not (w["text"].strip().startswith("[") or w["text"].strip().endswith("]"))]


def F(w, depois=None):
    """índice da palavra w (sem acento/pontuação), a primeira depois da palavra-âncora 'depois'"""
    i0 = 0 if depois is None else F(depois) + 1
    return next(i for i in range(i0, len(words)) if norm(words[i]["text"]) == w)


# pausa total (s) antes da palavra
PAUSA = {
    # entre blocos
    F("nao", "generico"): .55, F("tire"): .55, F("troque"): .55, F("em", "robo"): .55,
    F("e", "resposta"): .60, F("uma", "pratica"): .65, F("quer", "viraliza"): .75,
    # antes da versão certa do prompt (o contraste)
    F("escreva", "faca"): .30, F("peca", "ideias"): .30, F("e", "bom"): .22, F("por", "isso"): .22,
    F("diga", "legenda"): .25, F("diga", "melhore"): .30,
    # antes da consequência / da virada
    F("a", "segundos"): .25, F("quando"): .28, F("a", "especifico"): .28, F("mas"): .32, F("agora"): .25,
    F("quanto"): .38, F("muda", "prompt"): .30, F("principalmente"): .32, F("me", "verdade"): .25, F("comenta"): .28,
}
# trechos mais lentos (da palavra a até a palavra b, tempo: 0,9 = 10% mais devagar)
DEVAGAR = [
    (F("me", "peca"), F("tema"), .93),                 # me dê cinco ângulos que ninguém está usando sobre esse tema
    (F("extraia"), F("compartilhaveis"), .88),          # extraia os três pontos mais compartilháveis
    (F("escreva", "diga"), F("scroll"), .93),           # escreva um hook de sete palavras que pare o scroll
    (F("reescreva", "melhore"), F("pratica"), .93),     # reescreva com o tom de alguém que já testou isso na prática
    (F("uma", "pratica"), F("tudo"), .88),              # Uma palavra trocada no prompt... muda TUDO
]
# ênfase (dB) nas palavras de contraste e de impacto
ENFASE = {F("especifico"): 2.5, F("bom"): 1.0, F("completamente"): 1.5, F("especifica"): 1.5, F("criador"): 1.5,
          F("nunca"): 2.0, F("tudo"): 2.0, F("pratica"): 1.0}

# silêncios reais do áudio
hop = SR // 100
env = np.sqrt(np.convolve(a ** 2, np.ones(hop) / hop, mode="same") + 1e-12)
quiet = 20 * np.log10(env) < -40
sil, s = [], None
for i in range(0, len(quiet), hop // 4):
    if quiet[i] and s is None: s = i
    if not quiet[i] and s is not None:
        sil.append((s / SR, i / SR)); s = None
sil = [(x, y) for x, y in sil if y - x >= 0.05]

# onde forçar um corte (início e fim dos trechos lentos), mesmo sem mudar a pausa
SPLIT = {k for a_, b_, _ in DEVAGAR for k in (a_, b_ + 1) if b_ + 1 < len(words)}

cortes = []   # (fim da voz anterior, início da próxima, silêncio inserido)
for k in range(1, len(words)):
    ws = words[k]["start"]
    gap = next(((x, y) for x, y in sil if abs(y - ws) < 0.25 and x >= words[k - 1]["start"]), None)
    if gap is None:   # palavras emendadas: corta no ponto mais baixo logo antes da palavra
        i0, i1 = int((ws - .08) * SR), int((ws + .02) * SR)
        c = (i0 + int(np.argmin(env[i0:i1]))) / SR
        gap = (c, c)
    x, y = gap; d = y - x
    if k in PAUSA:
        m = min(KEEP, d / 2)
        cortes.append((x + m, y - m, max(0.0, PAUSA[k] - 2 * m)))
    elif d >= MIN_GAP:
        cortes.append((x + KEEP, y - KEEP, 0.0))
    elif k in SPLIT:
        cortes.append((x + d / 2, x + d / 2, 0.0))

# pedaços de voz (início, fim) e silêncios
pecas, t = [], 0.0
for c0, c1, z in cortes:
    pecas.append(("v", t, c0)); pecas.append(("z", z)); t = c1
pecas.append(("v", t, min(len(a) / SR, words[-1]["end"] + TAIL)))


def tempo_de(s0, s1):
    mid = (s0 + s1) / 2
    for i0, i1, f in DEVAGAR:
        if words[i0]["start"] - .05 <= mid <= words[i1]["end"] + .05: return f
    return 1.0


def esticar(x, f):
    r = subprocess.run(["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-",
                        "-af", f"rubberband=tempo={f}:transients=smooth:window=standard", "-f", "f32le", "-"],
                       input=x.astype(np.float32).tobytes(), capture_output=True, check=True).stdout
    return np.frombuffer(r, np.float32).copy()


xf = int(0.008 * SR)
out = [np.zeros(int(LEAD * SR), np.float32)]
mapa = []   # (origem s0, origem s1, saída o0, fator)
pos = LEAD
for p in pecas:
    if p[0] == "z":
        n = int(p[1] * SR); out.append(np.zeros(n, np.float32)); pos += n / SR; continue
    _, s0, s1 = p
    seg = a[int(s0 * SR):int(s1 * SR)].copy()
    f = tempo_de(s0, s1)
    if f != 1.0 and len(seg) > SR // 10:
        seg = esticar(seg, f)
    if len(seg) > 2 * xf:
        seg[:xf] *= np.linspace(0, 1, xf); seg[-xf:] *= np.linspace(1, 0, xf)
    fator = (len(seg) / SR) / max(1e-9, s1 - s0)
    mapa.append((s0, s1, pos, fator))
    out.append(seg); pos += len(seg) / SR
y = np.concatenate(out)


def remap(t):
    for s0, s1, o0, fa in mapa:
        if t <= s1:
            return o0 + max(0.0, t - s0) * fa
    s0, s1, o0, fa = mapa[-1]
    return o0 + (s1 - s0) * fa


tw = []
for i, w in enumerate(words):
    s_, e_ = remap(w["start"]), remap(w["end"])
    tw.append({"i": i, "w": w["text"], "s": round(s_, 3), "e": round(max(e_, s_ + 0.05), 3)})
# o alinhamento estica o fim da palavra para dentro da pausa: limita ao início da próxima
for a_, b_ in zip(tw, tw[1:]):
    a_["e"] = round(min(a_["e"], b_["s"]), 3)

# ênfase: sobe o volume da palavra com rampas curtas
g = np.ones(len(y))
for k, db in ENFASE.items():
    i0, i1 = int((tw[k]["s"] - .03) * SR), int((tw[k]["e"] + .05) * SR)
    r = int(.03 * SR); gg = 10 ** (db / 20)
    env_k = np.full(i1 - i0, gg); env_k[:r] = np.linspace(1, gg, r); env_k[-r:] = np.linspace(gg, 1, r)
    g[i0:i1] = np.maximum(g[i0:i1], env_k)
y = (y * g).astype(np.float32)
dur = len(y) / SR

wav = ROOT / "audio/voz_tight.wav"
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-",
                "-c:a", "pcm_s16le", str(wav)], input=y.tobytes(), check=True)
(ROOT / "timing.js").write_text("// gerado por scripts/tighten.py\nwindow.VOICE_DURATION = %.3f;\nwindow.WORDS = %s;\n"
                                % (dur, json.dumps(tw, ensure_ascii=False)))
n_ins = sum(1 for p in pecas if p[0] == "z" and p[1] > 0)
print(f"cortes: {len(cortes)} | pausas aumentadas: {n_ins} | trechos mais lentos: {len(DEVAGAR)} | "
      f"original {len(a)/SR:.2f}s -> {dur:.2f}s | {len(tw)} palavras")
