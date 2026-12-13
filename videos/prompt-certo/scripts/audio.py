#!/usr/bin/env python3
"""Mixagem do vídeo "6 trocas no prompt": narração + efeitos reais da biblioteca + trilha feita com samples.

Lê   audio/voz_tight.wav  (narração já com as pausas encurtadas, scripts/tighten.py)
     audio/sfx.json       (cada efeito com tempo, id, volume, pitch e pan; gerado por render.js)
     timing.js            (tempo de cada palavra, para a trilha seguir o roteiro)
Gera audio/mix.wav (48 kHz, -14 LUFS integrado, pico <= -1,2 dBTP) e imprime o relatório de uso dos efeitos.

Efeitos: vêm de videos/biblioteca-sfx (todos CC0). O ponto de sincronia do catálogo (pico do whoosh,
batida do impacto) cai exatamente no tempo pedido pela animação.

Trilha (124 BPM, Dó menor): bateria, baixo e pads tirados da pasta 09_ritmo da biblioteca. A grade da
música recomeça em cada "drop", então o primeiro bumbo cai exatamente na palavra de impacto:
  0,0  "Não escreva"            intro: bumbo + baixo só no tempo forte
  2,2  "Escreva:" (a versão certa) entra o groove completo
  15,1 "Quando você força..."   break: pad + drone + rufar subindo
  17,9 "COMPLETAMENTE"          drop (prato + grade nova)
  23,1 "pra você..."            a bateria some por um instante e volta no "mas"
  37,8 "pare o scroll"          a trilha PARA (tape stop) e volta no "Quanto"
  42,4 "E nunca diga..."        sem bumbo (tensão), volta cheia no "Diga:"
  49,0 "Uma palavra trocada..." break com drone e rufar -> drop no "TUDO"
  57,5 CTA                      groove mais leve e quente, termina resolvendo no acorde de Mi bemol
"""
import json, subprocess, sys, unicodedata
from collections import Counter
from pathlib import Path

import numpy as np
from scipy import signal

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT.parent / "biblioteca-sfx"))
from sfx import Biblioteca, SR  # noqa: E402

BPM = 124
BEAT = 60 / BPM
BAR = 4 * BEAT
st = lambda s: 2 ** (s / 12)          # semitons -> rate

# Dó menor: baixo C | Ab | Eb | Bb ; pad (pad-vidro é um acorde de Lá maior) Eb/C (= Cm7) | Ab | Eb | Bb
PROG = [(0, -6), (-4, -1), (3, -6), (-2, 1)]
# CTA: Ab | Eb | Bb | Eb (resolve em Mi bemol maior); pad-piano é um Si bemol
PROG_CTA = [(-4, -1, -2), (3, -6, 5), (-2, 1, 0), (3, -6, 5)]


def env_follow(x, fc):
    return np.sqrt(np.maximum(signal.sosfilt(signal.butter(1, fc, 'lowpass', fs=SR, output='sos'), x ** 2), 0))


class Trilha:
    def __init__(self, dur):
        self.n = int(dur * SR)
        self.lib = Biblioteca()  # instância separada: o uso da trilha não entra no relatório de efeitos
        self.st = {k: np.zeros((2, self.n)) for k in ('bat', 'baixo', 'pad', 'fx')}

    def nota(self, stem, sid, t, dur=None, db=0.0, rate=1.0, pan=0.0, ataque=0.005, solta=0.03, sync=True, ini=0.0):
        """Toca um sample: com sync=True o ataque do sample cai em t. dur corta com fade de saída."""
        x = self.lib.carregar(sid, rate)
        a = int(ini * SR)
        x = x[a:]
        if dur is not None:
            x = x[:int(dur * SR)].copy()
            k = min(len(x), int(solta * SR))
            if k: x[-k:] *= np.linspace(1, 0, k)[:, None]
        else:
            x = x.copy()
        k = min(len(x), int(ataque * SR))
        if k: x[:k] *= np.linspace(0, 1, k)[:, None]
        x *= 10 ** (db / 20)
        t0 = t - (self.lib.sync(sid, rate) if sync and not ini else 0)
        i0 = int(round(t0 * SR)); off = max(0, -i0); i0 = max(0, i0)
        m = min(len(x) - off, self.n - i0)
        if m <= 0: return
        gl, gr = np.sqrt((1 - pan) / 2) * 1.414, np.sqrt((1 + pan) / 2) * 1.414
        self.st[stem][0, i0:i0 + m] += x[off:off + m, 0] * gl
        self.st[stem][1, i0:i0 + m] += x[off:off + m, 1] * gr

    def secao(self, t0, t1, estilo):
        """Grade de batidas começando exatamente em t0 (o drop) e indo até t1."""
        k = 0
        while True:
            t = t0 + k * BEAT
            if t >= t1 - 0.02: break
            bar, b = divmod(k, 4)
            frase = (bar // 4) % 2       # a cada 4 compassos alterna a variação dos chimbais
            if estilo == 'cta':
                baixo, pad, piano = PROG_CTA[bar % 4]
            else:
                baixo, pad = PROG[bar % 4]
            fim_compasso = min(BAR, t1 - t)
            if estilo == 'intro':
                if b == 0:
                    self.nota('bat', 'bumbo-house', t, db=-1)
                    self.nota('baixo', 'baixo-duro-do', t, dur=min(BEAT * 1.5, t1 - t), db=-4, rate=st(baixo))
                if b == 2: self.nota('bat', 'bumbo-house', t, db=-4)
            if estilo in ('full', 'cta'):
                self.nota('bat', 'bumbo-house' if estilo == 'full' else 'bumbo-klub', t, db=-1 if estilo == 'full' else -5)
                if b in (1, 3):
                    self.nota('bat', 'caixa-zome' if estilo == 'full' else 'caixa-dolf', t, db=-6 if estilo == 'full' else -10, pan=-.1)
                # chimbal aberto no contratempo, fechado em semicolcheias
                if t + BEAT / 2 < t1:
                    self.nota('bat', 'chimbal-aberto', t + BEAT / 2, dur=.22, db=-12 if estilo == 'full' else -15, pan=.25)
                for s in (1, 3) if (frase or estilo == 'cta') else (1,):
                    if t + s * BEAT / 4 < t1:
                        self.nota('bat', 'chimbal-fechado', t + s * BEAT / 4, db=-8 - 3 * (s == 3), pan=-.3, rate=1.0 + .03 * s)
                # baixo rolando nas colcheias de contratempo
                for s in (2,) if estilo == 'full' else (0, 2):
                    tb = t + s * BEAT / 4
                    if tb < t1 - .05:
                        self.nota('baixo', 'baixo-duro-do', tb, dur=min(BEAT * .45, t1 - tb), db=-5, rate=st(baixo))
            if estilo == 'light':     # sem bumbo: só chimbal e baixo longo (tensão)
                for s in (1, 3):
                    if t + s * BEAT / 4 < t1:
                        self.nota('bat', 'chimbal-fechado', t + s * BEAT / 4, db=-10, pan=-.3)
                if b == 0:
                    self.nota('baixo', 'baixo-grosso-do', t, dur=fim_compasso, db=-8, rate=st(baixo), solta=.15)
            if b == 0 and estilo != 'intro':
                self.nota('pad', 'pad-vidro', t, dur=fim_compasso + .15, db=-14 if estilo != 'cta' else -11,
                          rate=st(pad), ataque=.08, solta=.25, sync=False, ini=.3)
                if estilo == 'cta':
                    self.nota('pad', 'pad-piano', t, dur=fim_compasso + .3, db=-9, rate=st(piano), ataque=.01, solta=.3, sync=False)
            k += 1

    def build(self, t0, t1, rufar=True, db=0):
        """Break: drone grave em Dó + pad, e o rufar crescendo até o drop em t1."""
        self.nota('pad', 'drone', t0, dur=t1 - t0 + .05, db=db - 4, ataque=.25, solta=.08, sync=False)
        self.nota('pad', 'pad-vidro', t0, dur=t1 - t0 + .05, db=db - 2, rate=st(-6), ataque=.2, solta=.08, sync=False, ini=.3)
        if rufar:
            L = min(t1 - t0, 2.4)
            x = self.lib.carregar('rufar')
            seg = x[len(x) - int(L * SR):].copy()
            seg *= (10 ** (np.linspace(-16, 4, len(seg)) / 20))[:, None]
            i0 = int((t1 - L) * SR); m = min(len(seg), self.n - i0)
            self.st['fx'][:, i0:i0 + m] += seg[:m].T

    def prato(self, t, db=-7):
        self.nota('fx', 'prato-ataque', t, db=db, pan=.15)

    def tape_stop(self, ts, d=.32):
        """A trilha 'desliga' como um toca-discos parando, terminando em ts."""
        for k in self.st:
            y = self.st[k]
            a, b = int((ts - d) * SR), int(ts * SR)
            nseg = b - a
            vel = np.linspace(1, 0, nseg) ** 1.4
            pos = a + np.cumsum(vel)
            for c in range(2):
                y[c, a:b] = np.interp(pos, np.arange(self.n), y[c]) * np.linspace(1, .2, nseg)
            y[:, b:b + int(.01 * SR)] *= np.linspace(1, 0, int(.01 * SR))

    def silencio(self, t0, t1, stems=('bat', 'baixo', 'pad', 'fx'), fade=.02):
        a, b = int(t0 * SR), int(t1 * SR); f = int(fade * SR)
        for k in stems:
            y = self.st[k]
            y[:, a:a + f] *= np.linspace(1, 0, f)
            y[:, a + f:b] = 0

    def mix(self):
        bat = self.st['bat']
        # um pouco de "cola": compressão leve no baixo e pad, que abaixam a cada bumbo (sidechain)
        kick_env = env_follow(bat.mean(0), 12)
        sc = 1 - 0.45 * np.clip(kick_env / (np.percentile(kick_env, 99) + 1e-9), 0, 1)
        baixo = self.st['baixo'] * sc
        baixo = signal.sosfilt(signal.butter(2, 900, 'lowpass', fs=SR, output='sos'), baixo)
        pad = self.st['pad'] * sc
        pad = signal.sosfilt(signal.butter(2, 180, 'highpass', fs=SR, output='sos'), pad)
        return bat * .9 + baixo * 1.0 + pad * .9 + self.st['fx']


def main():
    voz_raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(ROOT / "audio/voz_tight.wav"), "-f", "f32le",
                              "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    voz = np.frombuffer(voz_raw, np.float32).astype(np.float64)
    voz = signal.sosfilt(signal.butter(2, 80, 'highpass', fs=SR, output='sos'), voz)
    meta = json.load(open(ROOT / "audio/sfx.json"))
    dur = meta["duration"]; n = int(dur * SR)
    v = np.zeros(n); v[:min(n, len(voz))] = voz[:n]
    v *= 0.5 / (np.max(np.abs(v)) or 1)

    words = json.loads((ROOT / "timing.js").read_text().split("window.WORDS = ")[1].rstrip().rstrip(";"))
    nm = lambda x: "".join(c for c in unicodedata.normalize("NFD", x.lower()) if c.isalnum() and ord(c) < 128)

    def W(w, apos=0):
        return next(x["s"] for x in words[apos:] if nm(x["w"]) == w)

    def I(w, apos=0):
        return next(i for i in range(apos, len(words)) if nm(words[i]["w"]) == w)

    t_escreva = W("escreva", 2)                 # "Escreva:" (a versão certa)
    t_quando = W("quando")
    t_compl = W("completamente")
    i_mas = I("mas")
    t_voce = words[i_mas - 1]["s"]; t_mas = words[i_mas]["s"]
    t_pare = W("pare"); t_scroll_fim = words[I("scroll")]["e"]
    t_quanto = W("quanto")
    i_nunca = I("nunca"); t_e = words[i_nunca - 1]["s"]
    t_diga = W("diga", I("melhore"))
    t_uma = W("uma", I("pratica"))
    t_tudo = W("tudo")
    t_quer = W("quer", I("viraliza"))

    tr = Trilha(dur)
    tr.secao(0.0, t_escreva, 'intro')
    tr.secao(t_escreva, t_quando - .02, 'full')
    tr.build(t_quando - .02, t_compl)
    tr.prato(t_compl, -5)
    tr.secao(t_compl, t_pare + .1, 'full')
    tr.silencio(t_voce + .05, t_mas - .03, stems=('bat', 'baixo'))
    # o groove volta no "mas" com grade nova: apaga o que sobrou da grade antiga e recomeça
    tr.st['bat'][:, int((t_mas - .03) * SR):] = 0; tr.st['baixo'][:, int((t_mas - .03) * SR):] = 0
    tr.secao(t_mas, t_pare + .1, 'full')
    tr.tape_stop(t_pare + .1)
    tr.silencio(t_pare + .1, t_quanto - .01)
    tr.secao(t_quanto, t_e - .04, 'full')
    tr.secao(t_e - .04, t_diga, 'light')
    tr.prato(t_diga, -9)
    tr.secao(t_diga, t_uma - .12, 'full')
    tr.build(t_uma - .12, t_tudo, db=1)
    tr.prato(t_tudo, -4)
    tr.secao(t_tudo, t_quer - .12, 'full')
    tr.secao(t_quer - .12, dur, 'cta')
    mus = tr.mix()
    # fim: fade de 1,6 s
    f = int(1.6 * SR); mus[:, -f:] *= np.linspace(1, 0, f) ** 1.5
    mus /= (np.max(np.abs(mus)) or 1)

    # ducking: a trilha fica ~19 dB abaixo da voz enquanto ele fala e sobe nas pausas e nos breaks
    act = np.clip(env_follow(v, 8) / (np.percentile(env_follow(v, 8)[np.abs(v) > 1e-3], 60) + 1e-9), 0, 1)
    act = signal.sosfilt(signal.butter(1, 4, 'lowpass', fs=SR, output='sos'), act)
    duck = 0.085 - 0.050 * np.clip(act, 0, 1)
    mus = mus * duck

    # efeitos da biblioteca
    lib = Biblioteca()
    fx = np.zeros((2, n))
    for ev in meta["events"]:
        pan = ev.get("pan", 0)
        if isinstance(pan, list): pan = tuple(pan)
        lib.colocar(fx, ev["id"], ev["t"], db=ev.get("db", 0), pan=pan, rate=ev.get("rate", 1) or 1)
    # efeitos ficam um pouco abaixo quando a voz está ativa (a narração sempre na frente), menos nos impactos
    fx *= (1 - 0.25 * np.clip(act, 0, 1))
    # ambiência curta só nos efeitos, para colar no mesmo "espaço"
    rng = np.random.default_rng(3)
    irn = int(.7 * SR); ir = rng.standard_normal(irn) * np.exp(-np.arange(irn) / (.16 * SR))
    ir = signal.sosfilt(signal.butter(2, 5500, 'lowpass', fs=SR, output='sos'), ir); ir /= np.sqrt(np.sum(ir ** 2))
    fx = fx + np.stack([signal.fftconvolve(fx[c], ir)[:n] for c in range(2)]) * .10

    G_FX = 0.62
    mix = np.stack([v, v]) + mus + fx * G_FX
    mix = np.tanh(mix * 1.05) / 1.05
    tmp = ROOT / "audio/mix_pre.wav"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", str(tmp)],
                   input=mix.T.astype(np.float32).tobytes(), check=True)
    # stems para a revisão (não vão para o repositório)
    for nome, x in (("stem_voz", np.stack([v, v])), ("stem_trilha", mus), ("stem_sfx", fx * G_FX)):
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-",
                        str(ROOT / f"audio/{nome}.wav")], input=x.T.astype(np.float32).tobytes(), check=True)
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(tmp), "-af", "loudnorm=I=-14:TP=-1.2:LRA=11:print_format=json",
                        "-f", "null", "-"], capture_output=True, text=True)
    m = json.loads(r.stderr[r.stderr.rindex("{"):r.stderr.rindex("}") + 1])
    ln = (f"loudnorm=I=-14:TP=-1.2:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}"
          f":measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(tmp), "-af", ln, "-ar", str(SR), "-c:a", "pcm_s16le",
                    str(ROOT / "audio/mix.wav")], check=True)
    tmp.unlink()

    uso = lib.uso
    rep = sorted(uso.items(), key=lambda kv: -kv[1])
    print(f"mix pronto: audio/mix.wav ({dur:.2f}s) | {sum(uso.values())} efeitos, {len(uso)} sons diferentes")
    print("mais repetidos:", ", ".join(f"{k}×{c}" for k, c in rep[:8]))
    pastas = Counter(lib.info(k)['pasta'] for k in uso.elements())
    print("por pasta:", dict(sorted(pastas.items())))
    json.dump({"efeitos": sum(uso.values()), "sons_diferentes": len(uso), "uso": dict(rep), "por_pasta": dict(pastas)},
              open(ROOT / "audio/uso_sfx.json", "w"), indent=1, ensure_ascii=False)


if __name__ == "__main__":
    main()
