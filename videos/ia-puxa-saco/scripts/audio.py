#!/usr/bin/env python3
"""Mixagem: narração (se existir) + efeitos da biblioteca + trilha "furtiva" feita com samples CC0.

Sem audio/voz_tight.wav sai a versão SEM narração (trilha mais presente); com a voz, a trilha desce ~19 dB abaixo da fala.
Trilha (116 BPM, Dó menor com blue note): estalo de dedo + baixo picado = clima de "alguém tá aprontando".
A grade recomeça em cada virada do roteiro, então a batida cai na palavra:
  0 furtivo | para antes de "ELOGIOU" e entra cheia nele | prova/número: furtivo | "E a IA deu razão...": crescendo
  "CINQUENTA E UM": tudo cai, silêncio de verdade ("o olhar") | perigo: coração + drone | truque: crescendo até o Raio-X
  "ONDE": cheia | "ESPERA AÍ": a trilha trava e volta em "Ela" | "DUVIDA?": trava | loop: puxada para a batida do quadro 0
Gera audio/mix.wav (-14 LUFS, pico <= -1,2 dBTP), stems e audio/uso_sfx.json.
"""
import importlib.util, json, subprocess, sys, unicodedata
from collections import Counter
from pathlib import Path
import numpy as np
from scipy import signal

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT.parent / "biblioteca-sfx"))
from sfx import Biblioteca, SR  # noqa: E402
_s = importlib.util.spec_from_file_location("audio_base", ROOT.parent / "prompt-certo/scripts/audio.py")
_b = importlib.util.module_from_spec(_s); _s.loader.exec_module(_b)
env_follow = _b.env_follow
BEAT = 60 / 116
st = lambda s: 2 ** (s / 12)
RIFF = [[(0, 0), (.75, 0), (1.5, 3), (2.5, 5), (3, 6), (3.5, 5)], [(0, 0), (.75, 0), (1.5, 3), (2.5, -2), (3.25, -1)],
        [(0, -4), (.75, -4), (1.5, 0), (2.5, 3), (3, 2), (3.5, 0)], [(0, -5), (.75, -5), (1.5, -2), (2.5, -1), (3.5, -1)]]


class Trilha(_b.Trilha):
    def grade(self, t0, t1, estilo):
        k = 0
        while True:
            t = t0 + k * BEAT
            if t >= t1 - .03: break
            bar, b = divmod(k, 4); q = estilo == 'cheio'
            if b == 0:
                for pos, n in RIFF[bar % 4]:
                    tb = t + pos * BEAT
                    if tb < t1 - .05: self.nota('baixo', 'baixo-duro-do', tb, dur=min(BEAT * (.42 if not q else .5), t1 - tb), db=-3 if not q else -2, rate=st(n))
            if b in (1, 3): self.nota('bat', 'estalo-dedo' if b == 1 else 'estalo-dedo-2', t, db=-5, pan=.15)
            if q:
                self.nota('bat', 'bumbo-klub', t, db=-2)
                if b in (1, 3): self.nota('bat', 'caixa-dub', t, db=-8, pan=-.1)
                for s in (.5, .75) if b % 2 else (.5,):
                    if t + s * BEAT < t1: self.nota('bat', 'chimbal-fechado', t + s * BEAT, db=-8 - 4 * (s == .75), pan=-.3)
                if b == 0: self.nota('pad', 'pad-vidro', t, dur=min(4 * BEAT, t1 - t) + .1, db=-13, rate=st([-6, -6, -1, 1][bar % 4]), ataque=.05, solta=.2, sync=False, ini=.3)
            else:
                if b in (0, 2): self.nota('bat', 'bumbo-808', t, db=-7 - 3 * (b == 2))
                if t + BEAT / 2 < t1: self.nota('bat', 'chimbal-pedal', t + BEAT / 2, db=-14, pan=-.3)
            k += 1

    def coracao(self, t0, t1):
        self.nota('pad', 'drone', t0, dur=t1 - t0, db=-3, ataque=.1, solta=.1, sync=False)
        t = t0
        while t < t1 - .2:
            self.nota('bat', 'bumbo-808', t, db=-3); self.nota('bat', 'bumbo-808', t + .24, db=-8); t += 2 * BEAT

    def corta(self, t):
        i = int(t * SR); f = int(.012 * SR)
        for y in self.st.values(): y[:, i - f:i] *= np.linspace(1, 0, f); y[:, i:] = 0


def ff_ler(p):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(p), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64)


def ff_gravar(p, x):
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", str(p)], input=x.T.astype(np.float32).tobytes(), check=True)


def main():
    meta = json.load(open(ROOT / "audio/sfx.json")); dur = meta["duration"]; n = int(dur * SR)
    vp = ROOT / "audio/voz_tight.wav"; tem_voz = vp.exists(); v = np.zeros(n)
    if tem_voz:
        voz = signal.sosfilt(signal.butter(2, 80, 'highpass', fs=SR, output='sos'), ff_ler(vp)); m = min(n, len(voz)); v[:m] = voz[:m]; v *= .5 / np.max(np.abs(v))
    words = json.loads((ROOT / "timing.js").read_text().split("window.WORDS = ")[1].rstrip().rstrip(";"))
    nm = lambda x: "".join(c for c in unicodedata.normalize("NFD", x.lower()) if c.isalnum() and ord(c) < 128)
    I = lambda w, a=0: next(i for i in range(a, len(words)) if nm(words[i]["w"]) == w)
    s = lambda i: words[i]["s"]; e = lambda i: words[i]["e"]
    cena = lambda c: next(x["s"] for x in words if x["cena"] == c)

    gpt, elog = e(I("chatgpt")), s(I("elogiou")); err = I("errado"); cinq, cento = s(I("cinquenta")), e(I("cento"))
    onde = s(I("onde")); esp = s(I("espera")); ela = s(I("ela", I("espera"))); duv = s(I("duvida"))
    tr = Trilha(dur)
    tr.grade(0, elog - .02, 'furtivo'); tr.tape_stop(min(gpt + .1, elog - .1), .22); tr.corta(min(gpt + .1, elog - .1))
    tr.prato(elog, -8); tr.grade(elog, cena("numero") - .1, 'cheio'); tr.corta(cena("numero") - .1)
    tr.grade(cena("numero") - .1, s(err), 'furtivo'); tr.corta(s(err))
    tr.build(s(err + 1) - .1, cinq, db=2); tr.corta(cinq)
    p0 = cena("perigo"); tr.coracao(p0, cena("truque") - .1)
    tr.build(cena("truque") - .1, onde + .1, db=1); tr.corta(onde + .1); tr.prato(onde + .1, -5)
    tr.grade(onde + .1, esp, 'cheio'); tr.corta(esp - .02)
    tr.grade(ela - .02, duv - .03, 'cheio'); tr.corta(duv - .04)
    mus = tr.mix(); mus /= np.max(np.abs(mus)) or 1
    act = np.zeros(n)
    if tem_voz:
        ev = env_follow(v, 8); act = np.clip(ev / (np.percentile(ev[np.abs(v) > 1e-3], 60) + 1e-9), 0, 1)
        act = np.clip(signal.sosfilt(signal.butter(1, 4, 'lowpass', fs=SR, output='sos'), act), 0, 1)
    mus = mus * ((.085 - .050 * act) if tem_voz else .15)

    lib = Biblioteca(); fx = np.zeros((2, n))
    for ev in meta["events"]:
        pan = ev.get("pan", 0); lib.colocar(fx, ev["id"], ev["t"], db=ev.get("db", 0), pan=tuple(pan) if isinstance(pan, list) else pan, rate=ev.get("rate", 1) or 1)
    fx *= 1 - .25 * act
    r = np.random.default_rng(3); k = int(.6 * SR); ir = r.standard_normal(k) * np.exp(-np.arange(k) / (.13 * SR))
    ir = signal.sosfilt(signal.butter(2, 5500, 'lowpass', fs=SR, output='sos'), ir); ir /= np.sqrt(np.sum(ir ** 2))
    fx = (fx + np.stack([signal.fftconvolve(fx[c], ir)[:n] for c in range(2)]) * .08) * .62
    # "o olhar": silêncio depois do 51% (a cauda do boom é recolhida)
    a, b = int((cento + .05) * SR), int((p0 - .06) * SR)
    if b > a: g = np.ones(n); g[a:b] = np.linspace(1, 0, b - a) ** .7; fx[:, :b] *= g[:b]
    f = int(.012 * SR); fx[:, -f:] *= np.linspace(1, 0, f)
    mix = np.tanh((np.stack([v, v]) + mus + fx) * 1.05) / 1.05
    tmp = ROOT / "audio/mix_pre.wav"; ff_gravar(tmp, mix)
    for nome, x in (("stem_voz", np.stack([v, v])), ("stem_trilha", mus), ("stem_sfx", fx)): ff_gravar(ROOT / f"audio/{nome}.wav", x)
    rr = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(tmp), "-af", "loudnorm=I=-14:TP=-1.2:LRA=11:print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr
    m = json.loads(rr[rr.rindex("{"):rr.rindex("}") + 1])
    ln = f"loudnorm=I=-14:TP=-1.2:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(tmp), "-af", ln, "-ar", str(SR), "-c:a", "pcm_s16le", str(ROOT / "audio/mix.wav")], check=True); tmp.unlink()
    uso = lib.uso; rep = sorted(uso.items(), key=lambda kv: -kv[1])
    print(f"mix pronto ({'COM' if tem_voz else 'SEM'} narração, {dur:.2f}s): {sum(uso.values())} efeitos, {len(uso)} sons diferentes; mais repetidos: " + ", ".join(f"{a}×{b}" for a, b in rep[:6]))
    json.dump({"efeitos": sum(uso.values()), "sons_diferentes": len(uso), "uso": dict(rep), "por_pasta": dict(sorted(Counter(lib.info(k)['pasta'] for k in uso.elements()).items()))}, open(ROOT / "audio/uso_sfx.json", "w"), indent=1, ensure_ascii=False)


if __name__ == "__main__":
    main()
