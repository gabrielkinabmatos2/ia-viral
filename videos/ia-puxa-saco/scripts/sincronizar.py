#!/usr/bin/env python3
"""Gera timing.js (tempo de cada palavra), que comanda animação, efeitos e trilha.

SEM voz:  python3 scripts/sincronizar.py
          tempos provisórios calculados a partir do ritmo real da voz do Gabriel (vídeo "6 trocas no prompt").
COM voz:  coloque audio/voz.mp3 (ou .wav/.m4a) e audio/words.json (transcrição com o tempo de cada palavra:
          [{"w": "...", "s": 0.0, "e": 0.3}, ...]) e rode o mesmo comando.
          1. casa a transcrição com o roteiro, mesmo que uma palavra saia diferente ("51%" em vez de "cinquenta e um");
          2. ajusta só os silêncios ENTRE frases para o valor de "pausa" do roteiro (nunca acelera nem estica a fala);
          3. escreve audio/voz_tight.wav e timing.js.
"""
import difflib, json, re, subprocess, sys, unicodedata
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
SR = 48000
norm = lambda s: "".join(c for c in unicodedata.normalize("NFD", s.lower()) if c.isalnum() and ord(c) < 128)


def roteiro():
    ws = []
    for fi, f in enumerate(json.load(open(ROOT / "roteiro/roteiro.json"))["frases"]):
        toks = f["txt"].split()
        for k, w in enumerate(toks):
            ws.append({"w": w, "f": fi, "cena": f["cena"], "pausa": f["pausa"] if k == len(toks) - 1 else None})
    return ws


def provisorio(ws):
    t = 0.10
    for x in ws:
        n = norm(x["w"]); vog = max(1, len(re.findall("[aeiou]+", n)))
        d = 1.07 * max(0.11, -0.085 + 0.014 * vog + 0.076 * len(n))     # regressão feita nas 171 palavras do vídeo anterior
        if x["w"].strip("…:.,?") .isupper() and len(n) > 2: d *= 1.18   # ênfase: mais devagar
        x["s"], x["e"] = t, t + d
        t += d + (x["pausa"] if x["pausa"] is not None else (0.12 if x["w"][-1] in ",?:…" else 0.015))
    return ws[-1]["e"] + ws[-1]["pausa"]


def casar(ws, fala):
    a, b = [norm(x["w"]) for x in ws], [norm(x["w"]) for x in fala]
    sm = difflib.SequenceMatcher(None, a, b, autojunk=False)
    certas = 0
    for op, i0, i1, j0, j1 in sm.get_opcodes():
        if op == "equal":
            for i, j in zip(range(i0, i1), range(j0, j1)):
                ws[i]["s"], ws[i]["e"] = fala[j]["s"], fala[j]["e"]; certas += 1
        elif i1 > i0:                                 # trecho dito diferente: reparte o tempo pelas letras
            s = fala[j0]["s"] if j1 > j0 else (fala[j0 - 1]["e"] if j0 else 0.0)
            e = fala[j1 - 1]["e"] if j1 > j0 else (fala[j0]["s"] if j0 < len(fala) else s + .2)
            tam = [max(1, len(a[i])) for i in range(i0, i1)]; tot = sum(tam); ac = 0
            for i, k in zip(range(i0, i1), tam):
                ws[i]["s"] = s + (e - s) * ac / tot; ac += k; ws[i]["e"] = s + (e - s) * ac / tot
            print(f"  aviso: roteiro '{' '.join(ws[i]['w'] for i in range(i0, i1))}' x fala '{' '.join(x['w'] for x in fala[j0:j1])}'")
    r = certas / len(ws)
    print(f"{certas}/{len(ws)} palavras casadas com a fala ({r:.0%})")
    if r < .7: sys.exit("A fala está muito diferente do roteiro: atualize roteiro/roteiro.json antes de sincronizar.")


def ajustar_pausas(ws, arq):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(arq), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"],
                         capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).copy()
    F = int(.008 * SR); fade = np.linspace(0, 1, F)
    partes, novo, cursor, desloc = [], [], 0, 0.0
    ini = max(0.0, ws[0]["s"] - .10); cursor = int(ini * SR); desloc = -ini
    for i, w in enumerate(ws):
        novo.append((w["s"] + desloc, w["e"] + desloc))
        if w["pausa"] is None or i == len(ws) - 1: continue
        s, e = w["e"], ws[i + 1]["s"]; gap = max(0.0, e - s); d = w["pausa"] - gap
        if abs(d) < .03: continue
        meio = s + gap * .6                             # corta/insere no meio do silêncio, longe das sílabas
        if d < 0: c0, c1 = meio - (-d) / 2, meio + (-d) / 2; c0 = max(s + .03, c0); c1 = min(max(c0, c0 - d), e - .02); z = 0
        else: c0 = c1 = meio; z = int(d * SR)
        seg = x[cursor:int(c0 * SR)].copy(); m = min(F, len(seg)); seg[-m:] *= fade[::-1][-m:]
        partes += [seg, np.zeros(z, np.float32)]
        cursor = int(c1 * SR); m = min(F, len(x) - cursor); x[cursor:cursor + m] *= fade[:m]
        desloc += z / SR - (c1 - c0)
    fim = int(min(len(x), (ws[-1]["e"] + .12) * SR)); partes.append(x[cursor:fim])
    y = np.concatenate(partes)
    m = min(F * 4, len(y)); y[-m:] *= np.linspace(1, 0, m)
    for w, (s, e) in zip(ws, novo): w["s"], w["e"] = s, e
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", str(ROOT / "audio/voz_tight.wav")],
                   input=y.astype(np.float32).tobytes(), check=True)
    return max(len(y) / SR, ws[-1]["e"] + ws[-1]["pausa"])


def main():
    ws = roteiro()
    voz = next((p for p in (ROOT / "audio" / f"voz.{x}" for x in ("mp3", "wav", "m4a", "ogg", "aac")) if p.exists()), None)
    wj = ROOT / "audio/words.json"
    if voz and wj.exists():
        fala = json.load(open(wj)); fala = [w for w in fala if norm(w["w"])]
        casar(ws, fala); dur = ajustar_pausas(ws, voz); modo = "voz"
    elif voz:
        sys.exit("Achei a voz, mas falta audio/words.json (transcrição com o tempo de cada palavra).")
    else:
        (ROOT / "audio/voz_tight.wav").unlink(missing_ok=True)
        dur = provisorio(ws); modo = "provisorio"
    out = [{"i": i, "w": w["w"], "s": round(w["s"], 3), "e": round(w["e"], 3), "f": w["f"], "cena": w["cena"]} for i, w in enumerate(ws)]
    (ROOT / "timing.js").write_text(f"// gerado por scripts/sincronizar.py ({modo})\nwindow.MODO = \"{modo}\";\nwindow.VOICE_DURATION = {dur:.3f};\n"
                                    f"window.WORDS = {json.dumps(out, ensure_ascii=False)};\n")
    print(f"timing.js ({modo}): {len(out)} palavras, {dur:.2f}s, {len(out) / dur * 60:.0f} palavras/min")
    f = -1
    for w in out:
        if w["f"] != f: f = w["f"]; print(f"  {w['s']:6.2f}  {w['cena']:<7}", " ".join(z["w"] for z in out if z["f"] == f))


if __name__ == "__main__":
    main()
