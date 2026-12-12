"""Trilha + efeitos sonoros sintetizados (sem arquivos de terceiros) e mixagem com a narração.

Uso: python3 scripts/audio.py
Lê   audio/voz_tight.wav + audio/sfx.json (gerado pelo render.js com o tempo de cada efeito)
Gera audio/mix.wav (narração + trilha + efeitos, -14 LUFS)
"""
import json, subprocess
from pathlib import Path
import numpy as np
from scipy import signal

ROOT = Path(__file__).resolve().parent.parent
SR = 48000
rng = np.random.default_rng(7)


def t_(d):
    return np.arange(int(d * SR)) / SR


def decay(n, tau):
    return np.exp(-np.arange(n) / SR / tau)


def bp(x, lo, hi, order=2):
    return signal.sosfilt(signal.butter(order, [lo, hi], 'bandpass', fs=SR, output='sos'), x)


def hp(x, f, order=2):
    return signal.sosfilt(signal.butter(order, f, 'highpass', fs=SR, output='sos'), x)


def lp(x, f, order=2):
    return signal.sosfilt(signal.butter(order, f, 'lowpass', fs=SR, output='sos'), x)


def svf(x, fc, q=0.7):
    """filtro passa-banda com frequência variando no tempo (fc = array)"""
    out = np.zeros_like(x); low = band = 0.0
    f = 2 * np.sin(np.pi * np.clip(fc, 20, SR / 6.5) / SR)
    for i in range(len(x)):
        low += f[i] * band
        high = x[i] - low - q * band
        band += f[i] * high
        out[i] = band
    return out


def norm(x, peak=1.0):
    m = np.max(np.abs(x)) or 1
    return x / m * peak


def sweep(f0, f1, d, curve='exp'):
    t = t_(d)
    f = f0 * (f1 / f0) ** (t / d) if curve == 'exp' else f0 + (f1 - f0) * t / d
    return np.sin(2 * np.pi * np.cumsum(f) / SR)


# ------------------------------------------------------------ efeitos
def sfx_whoosh(d=0.42, peak=0.55, lo=350, hi=4200):
    n = int(d * SR); t = np.arange(n) / SR
    k = np.where(t < peak * d, t / (peak * d), 1 - (t - peak * d) / ((1 - peak) * d))
    fc = lo + (hi - lo) * np.sin(np.pi * np.clip(t / d, 0, 1)) ** 1.5
    x = svf(rng.standard_normal(n), fc, 0.55) * k ** 2.2
    return norm(x)


def sfx_swipe():
    return sfx_whoosh(0.24, 0.5, 900, 6000) * 0.8


def sfx_boom():
    d = 1.6; n = int(d * SR)
    f = 38 + 85 * np.exp(-t_(d) / 0.05)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * decay(n, 0.55)
    rumble = lp(rng.standard_normal(n), 140) * decay(n, 0.35) * 0.6
    click = hp(rng.standard_normal(n), 1500) * decay(n, 0.012) * 0.5
    return norm(np.tanh(1.6 * norm(body + rumble + click)))


def sfx_hit():
    b = sfx_boom()[:int(0.9 * SR)] * 0.8
    n = len(b)
    crash = hp(rng.standard_normal(n), 3000) * decay(n, 0.25) * 0.35
    return norm(b + crash)


def sfx_stamp():
    d = 0.5; n = int(d * SR)
    thud = np.sin(2 * np.pi * np.cumsum(70 + 90 * np.exp(-t_(d) / 0.03)) / SR) * decay(n, 0.12)
    slap = bp(rng.standard_normal(n), 600, 3500) * decay(n, 0.035) * 0.8
    return norm(np.tanh(2 * (thud + slap)))


def sfx_thud():
    d = 0.35; n = int(d * SR)
    return norm(np.sin(2 * np.pi * np.cumsum(60 + 70 * np.exp(-t_(d) / 0.025)) / SR) * decay(n, 0.09)) * 0.8


def sfx_pop():
    d = 0.12; n = int(d * SR)
    s = sweep(380, 1150, d) * decay(n, 0.035)
    return norm(s + hp(rng.standard_normal(n), 3000) * decay(n, 0.004) * 0.3)


def sfx_click():
    d = 0.06; n = int(d * SR)
    s = np.sin(2 * np.pi * 3200 * t_(d)) * decay(n, 0.006) + hp(rng.standard_normal(n), 2500) * decay(n, 0.003)
    s2 = np.sin(2 * np.pi * 1800 * t_(d)) * decay(n, 0.01) * 0.5
    return norm(s + np.roll(s2, int(0.012 * SR)))


def sfx_tick():
    d = 0.03; n = int(d * SR)
    return norm(np.sin(2 * np.pi * 2600 * t_(d)) * decay(n, 0.005)) * 0.7


def sfx_key():
    d = 0.05; n = int(d * SR)
    s = bp(rng.standard_normal(n), 1200, 5000) * decay(n, 0.006) + np.sin(2 * np.pi * rng.uniform(170, 230) * t_(d)) * decay(n, 0.01) * 0.6
    return norm(s) * rng.uniform(.7, 1)


def sfx_ding():
    d = 1.3; n = int(d * SR); t = t_(d)
    s = sum(a * np.sin(2 * np.pi * f * t) * decay(n, tau) for f, a, tau in
            [(1568, 1, .45), (2349, .5, .3), (4327, .25, .15), (3136, .2, .2)])
    att = np.minimum(1, np.arange(n) / (0.002 * SR))
    return norm(s * att)


def sfx_glitch():
    d = 0.16; n = int(d * SR); x = np.zeros(n); seg = int(0.012 * SR)
    for i in range(0, n, seg):
        f = rng.choice([180, 330, 660, 1240, 2100, 90])
        tt = np.arange(min(seg, n - i)) / SR
        x[i:i + seg] = np.sign(np.sin(2 * np.pi * f * tt)) * (rng.random() > .25)
    x = np.round(x * 4) / 4 + hp(rng.standard_normal(n), 4000) * .3
    return norm(x * np.minimum(1, (n - np.arange(n)) / (0.02 * SR)))


def sfx_riser():
    d = 1.75; n = int(d * SR); t = t_(d)
    nz = svf(rng.standard_normal(n), 300 * (20 ** (t / d)), 0.4)
    tone = sweep(180, 1400, d) * 0.4
    env = (t / d) ** 2.4
    return norm((nz + tone) * env)


def sfx_shimmer():
    d = 1.1; n = int(d * SR); x = np.zeros(n)
    for _ in range(22):
        st = int(rng.uniform(0, 0.45) * SR); f = rng.uniform(2200, 6500)
        m = n - st; x[st:] += np.sin(2 * np.pi * f * np.arange(m) / SR) * decay(m, rng.uniform(.08, .25)) * rng.uniform(.3, 1)
    return norm(x)


def sfx_scan():
    d = 0.7; n = int(d * SR); t = t_(d)
    s = sweep(500, 2600, d) * (0.6 + 0.4 * np.sin(2 * np.pi * 28 * t)) * np.sin(np.pi * t / d) ** 1.2
    return norm(s) * 0.6


SFX = {'whoosh': sfx_whoosh, 'swipe': sfx_swipe, 'boom': sfx_boom, 'hit': sfx_hit, 'stamp': sfx_stamp, 'thud': sfx_thud,
       'pop': sfx_pop, 'click': sfx_click, 'tick': sfx_tick, 'key': sfx_key, 'ding': sfx_ding, 'glitch': sfx_glitch,
       'riser': sfx_riser, 'shimmer': sfx_shimmer, 'scan': sfx_scan}
# volume de cada tipo (o boom é o mais forte do vídeo, como manda o manual)
LEVEL = {'whoosh': .19, 'swipe': .13, 'boom': .50, 'hit': .42, 'stamp': .32, 'thud': .22, 'pop': .15, 'click': .15, 'tick': .075,
         'key': .055, 'ding': .13, 'glitch': .11, 'riser': .2, 'shimmer': .11, 'scan': .1}
# o whoosh tem o pico no meio: adianta para o pico cair no corte
OFFSET = {'whoosh': 0.0}


# ------------------------------------------------------------ trilha (120 BPM, Lá menor)
def music(dur, breaks):
    n = int(dur * SR); L = np.zeros(n); Rr = np.zeros(n)
    bpm = 120; beat = 60 / bpm
    chords = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]  # Am F C G (MIDI)
    roots = [45, 41, 48, 43]
    mf = lambda m: 440 * 2 ** ((m - 69) / 12)

    def add(buf, x, t0, g=1.0):
        i = int(t0 * SR)
        if i >= n: return
        m = min(len(x), n - i); buf[i:i + m] += x[:m] * g

    def in_break(t):
        return any(a <= t < b for a, b in breaks)

    kick = (lambda d=0.4: np.sin(2 * np.pi * np.cumsum(46 + 110 * np.exp(-t_(d) / 0.035)) / SR) * decay(int(d * SR), 0.18))()
    kick = np.tanh(2.2 * kick)
    hat = hp(rng.standard_normal(int(0.06 * SR)), 7500) * decay(int(0.06 * SR), 0.012)
    clap_n = int(0.25 * SR); clap = np.zeros(clap_n)
    for off in (0, .009, .018):
        i = int(off * SR); clap[i:] += bp(rng.standard_normal(clap_n - i), 900, 3200) * decay(clap_n - i, 0.03 if off < .018 else 0.09)
    clap = norm(clap)
    side = np.ones(n)  # bombeado pelo bumbo
    nbeats = int(dur / beat) + 1
    for b in range(nbeats):
        t0 = b * beat
        if in_break(t0) or t0 > dur - 0.6: continue
        add(L, kick, t0, .9); add(Rr, kick, t0, .9)
        i = int(t0 * SR); m = min(int(0.3 * SR), n - i)
        if m > 0: side[i:i + m] = np.minimum(side[i:i + m], 1 - 0.6 * np.exp(-np.arange(m) / SR / 0.09))
        add(L, hat, t0 + beat / 2, .28); add(Rr, hat, t0 + beat / 2, .36)
        add(Rr, hat, t0 + beat / 4, .1); add(L, hat, t0 + 3 * beat / 4, .1)
        if b % 2 == 1:
            add(L, clap, t0, .38); add(Rr, clap, t0, .38)
    # baixo em colcheias
    for b in range(nbeats * 2):
        t0 = b * beat / 2
        if in_break(t0) or t0 > dur - 0.4: continue
        ch = int(t0 / (4 * beat)) % 4; f = mf(roots[ch] - 12 + (12 if b % 4 == 3 else 0))
        d = beat / 2; tt = t_(d)
        saw = 2 * ((f * tt) % 1) - 1
        x = lp(saw, 420) * decay(len(tt), 0.11) * np.minimum(1, np.arange(len(tt)) / 80)
        add(L, x, t0, .42); add(Rr, x, t0, .42)
    # pad
    bar = 4 * beat
    for c in range(int(dur / bar) + 1):
        t0 = c * bar; ch = chords[c % 4]; tt = t_(bar + 0.3)
        x = np.zeros(len(tt)); y = np.zeros(len(tt))
        for m in ch:
            for dt, buf in ((-0.08, x), (0.08, y), (0, x), (0, y)):
                f = mf(m) * 2 ** (dt / 12)
                buf += 2 * ((f * tt + rng.random()) % 1) - 1
        env = np.minimum(1, tt / 0.35) * np.minimum(1, (bar + 0.3 - tt) / 0.3)
        add(L, lp(x, 1100) * env, t0, .05); add(Rr, lp(y, 1100) * env, t0, .05)
    # arpejo com eco
    arpL = np.zeros(n); arpR = np.zeros(n)
    for s in range(int(dur / (beat / 4))):
        t0 = s * beat / 4
        if t0 > dur - 0.8: continue
        ch = chords[int(t0 / bar) % 4]; m = ch[[0, 1, 2, 1, 0, 2, 1, 2][s % 8]] + 12
        f = mf(m); d = 0.22; tt = t_(d)
        x = (np.sin(2 * np.pi * f * tt) + 0.3 * np.sin(4 * np.pi * f * tt)) * decay(len(tt), 0.06)
        add(arpL if s % 2 == 0 else arpR, x, t0, .07)
    dly = int(beat * 0.75 * SR)
    for _ in range(3):
        arpL[dly:] += arpR[:-dly] * .35; arpR[dly:] += arpL[:-dly] * .35
    L += arpL; Rr += arpR
    L *= side; Rr *= side
    # reverb simples
    ir_n = int(1.4 * SR); ir = rng.standard_normal(ir_n) * decay(ir_n, 0.35); ir = lp(ir, 5000); ir /= np.sqrt(np.sum(ir ** 2))
    L = L + signal.fftconvolve(L, ir)[:n] * .18; Rr = Rr + signal.fftconvolve(Rr, ir[::-1][::-1] * 1)[:n] * .18
    fade = np.minimum(1, (n - np.arange(n)) / (0.9 * SR))
    return np.stack([L * fade, Rr * fade])


def main():
    voz_raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(ROOT / "audio/voz_tight.wav"), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"],
                             capture_output=True, check=True).stdout
    voz = np.frombuffer(voz_raw, np.float32).astype(np.float64)
    voz = hp(voz, 75)
    meta = json.load(open(ROOT / "audio/sfx.json"))
    dur = meta["duration"]; n = int(dur * SR)
    v = np.zeros(n); v[:min(n, len(voz))] = voz[:n]
    v = norm(v, 0.5)

    # trilha: pausa (só pad + riser) em "o mais insano"
    words = json.loads((ROOT / "timing.js").read_text().split("window.WORDS = ")[1].rstrip().rstrip(";"))
    W = lambda i: words[i]["s"]
    # acha as palavras pelo texto (sem acento/pontuação), para não depender da posição no roteiro
    import unicodedata
    nm = lambda x: "".join(c for c in unicodedata.normalize("NFD", x.lower()) if c.isalnum())
    find = lambda w, start=0: next(i for i in range(start, len(words)) if nm(words[i]["w"]) == w)
    ins = find("insano"); agora = find("agora"); det = find("detalhe"); quer = find("quer")
    breaks = [(W(ins - 3) - .05, W(ins + 4) - .02),        # "Mas o mais insano é o seguinte."
              (W(agora - 1) - .08, W(agora + 5) - .06),    # "E agora ela faz vídeo também:"
              (W(det - 2) - .05, W(quer) - .38)]           # "Só um detalhe…" -> a trilha volta cheia no CTA
    mus = music(dur, breaks=breaks)
    mus = mus / (np.max(np.abs(mus)) or 1)
    # duck: abaixa a trilha quando tem voz
    env = np.sqrt(signal.sosfilt(signal.butter(1, 6, 'lowpass', fs=SR, output='sos'), v ** 2))
    act = np.clip(env / (np.percentile(env[env > 1e-4], 60) + 1e-9), 0, 1)
    act = signal.sosfilt(signal.butter(1, 3, 'lowpass', fs=SR, output='sos'), act)
    duck = 0.07 - 0.042 * np.clip(act, 0, 1)   # ~18 dB abaixo da voz, sobe nas pausas
    mus = mus * duck

    # efeitos
    fx = np.zeros((2, n)); cache = {}
    for ev in meta["events"]:
        typ = ev["type"]
        if typ not in SFX: continue
        x = SFX[typ]() if typ in ('key', 'glitch', 'shimmer', 'whoosh', 'swipe') or typ not in cache else cache[typ]
        cache.setdefault(typ, x)
        g = LEVEL[typ] * ev["g"]
        st = ev["t"] - OFFSET.get(typ, 0)
        i = int(max(0, st) * SR); m = min(len(x), n - i)
        if m <= 0: continue
        if typ in ('whoosh', 'swipe'):  # whoosh atravessa da esquerda pra direita
            pan = np.linspace(-0.6, 0.6, m)
        else:
            pan = np.zeros(m)
        fx[0, i:i + m] += x[:m] * g * np.sqrt((1 - pan) / 2) * 1.414
        fx[1, i:i + m] += x[:m] * g * np.sqrt((1 + pan) / 2) * 1.414
    ir_n = int(0.8 * SR); ir = rng.standard_normal(ir_n) * decay(ir_n, 0.18); ir = lp(ir, 6000); ir /= np.sqrt(np.sum(ir ** 2))
    fx = fx + np.stack([signal.fftconvolve(fx[c], ir)[:n] for c in range(2)]) * 0.12

    mix = np.stack([v, v]) + mus + fx
    mix = np.tanh(mix * 1.1) / 1.1
    tmp = ROOT / "audio/mix_pre.wav"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", str(tmp)],
                   input=mix.T.astype(np.float32).tobytes(), check=True)
    # loudnorm em duas passadas (-14 LUFS, pico -1,2 dBTP)
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(tmp), "-af", "loudnorm=I=-14:TP=-1.2:LRA=11:print_format=json", "-f", "null", "-"],
                       capture_output=True, text=True)
    m = json.loads(r.stderr[r.stderr.rindex("{"):r.stderr.rindex("}") + 1])
    ln = (f"loudnorm=I=-14:TP=-1.2:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}"
          f":measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(tmp), "-af", ln, "-ar", str(SR), "-c:a", "pcm_s16le", str(ROOT / "audio/mix.wav")], check=True)
    tmp.unlink()
    print(f"mix pronto: audio/mix.wav ({dur:.2f}s, {len(meta['events'])} efeitos)")


if __name__ == "__main__":
    main()
