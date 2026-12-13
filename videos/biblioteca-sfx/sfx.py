"""Biblioteca de efeitos sonoros reutilizável (todos CC0).

    import sys; sys.path.insert(0, 'videos/biblioteca-sfx')
    from sfx import Biblioteca
    lib = Biblioteca()
    lib.buscar(pasta='03_transicao', texto='whoosh')     # lista de ids
    x = lib.carregar('whoosh-fast-hard')                 # np.float32 (amostras, 2) a 48 kHz, nível padronizado
    lib.colocar(buf, 'impact-heavy-hard', t=3.2, db=-2)  # põe no buffer estéreo com o ponto de sincronia em t

Nível: cada som é ajustado para o mesmo volume percebido (ALVO_LUFS) usando o nível do catálogo, então
db=0 em qualquer efeito soa parecido; use db para dar mais ou menos peso.
Sincronia: o catálogo traz o instante do "acerto" de cada som (pico do whoosh, batida do impacto, ataque do clique).
colocar() alinha esse instante com o tempo pedido, então o pico do whoosh cai exatamente no corte.
"""
import json, subprocess
from collections import Counter
from pathlib import Path
import numpy as np

AQUI = Path(__file__).resolve().parent
SR = 48000
ALVO_LUFS = -20.0


class Biblioteca:
    def __init__(self, raiz=AQUI):
        self.raiz = Path(raiz)
        cat = json.load(open(self.raiz / 'catalogo.json'))
        self.pastas = cat['pastas']
        self.sons = {s['id']: s for s in cat['sons']}
        self._cache = {}
        self.uso = Counter()

    def info(self, sid):
        return self.sons[sid]

    def buscar(self, pasta=None, grupo=None, texto=None):
        t = (texto or '').lower()
        return [s['id'] for s in self.sons.values()
                if (pasta is None or s['pasta'] == pasta) and (grupo is None or s['grupo'] == grupo)
                and (not t or t in (s['id'] + ' ' + s['descricao'] + ' ' + ' '.join(s['tags'])).lower())]

    def carregar(self, sid, rate=1.0):
        """rate < 1 deixa mais grave e longo, > 1 mais agudo e curto (varia o som sem soar repetido)"""
        key = (sid, round(rate, 3))
        if key not in self._cache:
            s = self.sons[sid]
            raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(self.raiz / s['arquivo']), '-f', 'f32le', '-ac', '2',
                                  '-ar', str(int(SR / rate)), '-'], capture_output=True, check=True).stdout
            x = np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64)
            x *= 10 ** ((ALVO_LUFS - s['lufs']) / 20)
            self._cache[key] = x
        return self._cache[key]

    def sync(self, sid, rate=1.0):
        return self.sons[sid]['sync'] / rate

    def colocar(self, buf, sid, t, db=0.0, pan=0.0, rate=1.0, sync=True, fade_out=None):
        """buf: array (2, n) a 48 kHz. pan -1 (esq.) a 1 (dir.) ou (início, fim) para atravessar o estéreo."""
        x = self.carregar(sid, rate) * 10 ** (db / 20)
        if fade_out:
            k = int(fade_out * SR); x = x[:k].copy(); x[-min(k, int(.03 * SR)):] *= np.linspace(1, 0, min(k, int(.03 * SR)))[:, None]
        st = t - (self.sync(sid, rate) if sync else 0)
        i0 = int(round(st * SR)); a = max(0, -i0); i0 = max(0, i0)
        m = min(len(x) - a, buf.shape[1] - i0)
        if m <= 0: return
        seg = x[a:a + m]
        p = np.linspace(pan[0], pan[1], m) if isinstance(pan, tuple) else np.full(m, float(pan))
        gl, gr = np.sqrt((1 - p) / 2) * 1.414, np.sqrt((1 + p) / 2) * 1.414
        buf[0, i0:i0 + m] += seg[:, 0] * gl
        buf[1, i0:i0 + m] += seg[:, 1] * gr
        self.uso[sid] += 1
