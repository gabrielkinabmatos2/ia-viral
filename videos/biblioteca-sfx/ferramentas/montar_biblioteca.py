"""Monta a biblioteca de efeitos sonoros (videos/biblioteca-sfx) a partir das fontes originais.

Fontes (todas CC0 1.0 = domínio público, uso comercial liberado, sem crédito obrigatório):
  1. SFX Kit by Wyzowl (320 efeitos de estúdio)  -> npm @fastmotion/sfx 0.6.0 (FLAC 48 kHz, com ponto de sincronia e nível)
  2. Sonic Pi samples (freesound.org, CC0)         -> pacote Ubuntu sonic-pi-samples 3.2.2
  3. UI SFX / uisfx (sons de interface)            -> npm uisfx 0.4.0 (packs scifi e glass)

Como baixar de novo (em uma pasta vazia, fora do repositório):
  curl -sL https://registry.npmjs.org/@fastmotion/sfx/-/sfx-0.6.0.tgz | tar xz -C wyzowl
  curl -sL https://registry.npmjs.org/uisfx/-/uisfx-0.4.0.tgz | tar xz -C uisfx
  apt-get download sonic-pi-samples && dpkg-deb -x sonic-pi-samples_*.deb sonicpi
Uso:
  python3 -I ferramentas/montar_biblioteca.py <pasta wyzowl/package> <pasta sonicpi> <pasta uisfx/package>
"""
import json, subprocess, sys, unicodedata
from pathlib import Path
import numpy as np

LIB = Path(__file__).resolve().parent.parent
SR = 48000

PASTAS = {
    '01_digitacao': 'Digitação: teclas, teclado, escrita digital e à mão',
    '02_dinheiro': 'Dinheiro: moedas, notas, caixa registradora, pagamento',
    '03_transicao': 'Transição: whoosh, swoosh, swipe, zip, whoosh reverso',
    '04_zoom_movimento': 'Zoom e movimento: zoom in/out, mola, giro, crescer/encolher',
    '05_glitch': 'Glitch: falhas digitais, estática, interferência, scan, robô',
    '06_interface': 'Interface (UI): cliques, toggles, notificações, pops, tons, dados, telefone',
    '07_impacto': 'Impacto: batidas, bass hits, booms, sub drops, risers e fallers',
    '08_criativo': 'Criativo: brilhos, stings, celebração, relógio, mecânico, foley, scratch de vinil',
    '09_ritmo': 'Ritmo (para montar trilhas): bumbos, caixas, palmas, pratos, baixos e pads gravados',
}
WYZ = {  # categoria do kit Wyzowl -> pasta
    'keyboard': '01_digitacao', 'writing-and-drawing': '01_digitacao',
    'money': '02_dinheiro',
    'whooshes': '03_transicao', 'swishes-and-zips': '03_transicao', 'swipes': '03_transicao', 'reverse-whooshes': '03_transicao',
    'bounce-spin-zoom': '04_zoom_movimento', 'shape-changes': '04_zoom_movimento',
    'digital': '05_glitch',
    'interface': '06_interface', 'notifications': '06_interface', 'tones': '06_interface', 'pops': '06_interface',
    'data': '06_interface', 'phone': '06_interface',
    'impacts': '07_impacto', 'cinematic-hits': '07_impacto', 'booms-and-bass': '07_impacto', 'risers-and-fallers': '07_impacto',
    'appear-and-vanish': '08_criativo', 'shimmers': '08_criativo', 'logo-stings': '08_criativo', 'celebration': '08_criativo',
    'time': '08_criativo', 'mechanical': '08_criativo', 'foley': '08_criativo', 'everyday-props': '08_criativo',
}
# Sonic Pi: arquivo -> (pasta, id novo, descrição)
SONICPI = {
    'perc_till': ('02_dinheiro', 'till-caixa-registradora', 'Caixa registradora mecânica abrindo (ka-ching).'),
    'glitch_perc1': ('05_glitch', 'glitch-perc-1', 'Percussão digital quebrada, curta.'),
    'glitch_perc2': ('05_glitch', 'glitch-perc-2', 'Percussão digital quebrada, curta.'),
    'glitch_perc3': ('05_glitch', 'glitch-perc-3', 'Percussão digital quebrada, curta.'),
    'glitch_perc4': ('05_glitch', 'glitch-perc-4', 'Percussão digital quebrada, curta.'),
    'glitch_perc5': ('05_glitch', 'glitch-perc-5', 'Percussão digital quebrada, curta.'),
    'glitch_bass_g': ('05_glitch', 'glitch-bass', 'Grave digital picotado.'),
    'glitch_robot1': ('05_glitch', 'robo-glitch-1', 'Voz de robô digital falhando.'),
    'glitch_robot2': ('05_glitch', 'robo-glitch-2', 'Voz de robô digital falhando.'),
    'mehackit_robot1': ('05_glitch', 'robo-1', 'Bip/fala de robô.'), 'mehackit_robot2': ('05_glitch', 'robo-2', 'Bip/fala de robô.'),
    'mehackit_robot3': ('05_glitch', 'robo-3', 'Bip/fala de robô.'), 'mehackit_robot4': ('05_glitch', 'robo-4', 'Bip/fala de robô.'),
    'mehackit_robot5': ('05_glitch', 'robo-5', 'Bip/fala de robô.'), 'mehackit_robot6': ('05_glitch', 'robo-6', 'Bip/fala de robô.'),
    'mehackit_robot7': ('05_glitch', 'robo-7', 'Bip/fala de robô.'),
    'misc_cineboom': ('07_impacto', 'cineboom', 'Boom cinematográfico grande com cauda longa.'),
    'bass_drop_c': ('07_impacto', 'bass-drop', 'Drop de grave sintetizado.'),
    'bass_hit_c': ('07_impacto', 'bass-hit', 'Hit de grave sintetizado, curto.'),
    'perc_impact1': ('07_impacto', 'impacto-perc-1', 'Impacto percussivo seco.'),
    'perc_impact2': ('07_impacto', 'impacto-perc-2', 'Impacto percussivo seco.'),
    'bd_boom': ('07_impacto', 'bumbo-boom', 'Bumbo grave com boom.'),
    'vinyl_scratch': ('08_criativo', 'vinil-scratch', 'Scratch de disco de vinil (DJ).'),
    'vinyl_rewind': ('08_criativo', 'vinil-rewind', 'Disco voltando (rewind) — bom para "volta tudo".'),
    'vinyl_backspin': ('08_criativo', 'vinil-backspin', 'Disco girando para trás e parando — freada de música.'),
    'perc_swash': ('03_transicao', 'swash-metalico', 'Swoosh metálico rápido.'),
    'perc_swoosh': ('03_transicao', 'swoosh-perc', 'Swoosh percussivo curto.'),
    'ambi_swoosh': ('03_transicao', 'swoosh-ambiente', 'Swoosh longo e aéreo.'),
    'ambi_dark_woosh': ('03_transicao', 'woosh-escuro', 'Woosh grave e escuro, cinematográfico.'),
    'mehackit_phone1': ('06_interface', 'telefone-bip-1', 'Bip de telefone/teclado de discagem.'),
    'mehackit_phone2': ('06_interface', 'telefone-bip-2', 'Bip de telefone.'),
    'mehackit_phone3': ('06_interface', 'telefone-bip-3', 'Bip de telefone.'),
    'mehackit_phone4': ('06_interface', 'telefone-bip-4', 'Bip de telefone.'),
    'elec_blip': ('06_interface', 'blip-1', 'Blip eletrônico curto.'), 'elec_blip2': ('06_interface', 'blip-2', 'Blip eletrônico curto.'),
    'elec_ping': ('06_interface', 'ping', 'Ping eletrônico limpo.'), 'elec_plip': ('06_interface', 'plip', 'Plip eletrônico.'),
    'elec_twip': ('06_interface', 'twip', 'Twip eletrônico subindo.'), 'elec_beep': ('06_interface', 'beep', 'Beep eletrônico.'),
    'elec_tick': ('06_interface', 'tick-eletronico', 'Tick eletrônico seco.'),
    'perc_bell': ('08_criativo', 'sino', 'Sino de mão, brilhante.'), 'perc_bell2': ('08_criativo', 'sino-2', 'Sino tibetano.'),
    'perc_snap': ('08_criativo', 'estalo-dedo', 'Estalo de dedos.'), 'perc_snap2': ('08_criativo', 'estalo-dedo-2', 'Estalo de dedos.'),
    'ambi_lunar_land': ('08_criativo', 'pouso-lunar', 'Textura espacial/sci-fi longa.'),
    'ambi_glass_rub': ('08_criativo', 'vidro-friccao', 'Vidro friccionado, textura etérea.'),
    # 09_ritmo: peças de bateria e timbres gravados, para montar trilhas com samples reais
    'bd_haus': ('09_ritmo', 'bumbo-house', 'Bumbo house, seco e forte.'), 'bd_tek': ('09_ritmo', 'bumbo-tek', 'Bumbo techno curto.'),
    'bd_808': ('09_ritmo', 'bumbo-808', 'Bumbo 808 com sub longo.'), 'bd_klub': ('09_ritmo', 'bumbo-klub', 'Bumbo de clube, encorpado.'),
    'bd_fat': ('09_ritmo', 'bumbo-gordo', 'Bumbo gordo.'), 'bd_zum': ('09_ritmo', 'bumbo-zum', 'Bumbo eletrônico com pitch.'),
    'sn_dolf': ('09_ritmo', 'caixa-dolf', 'Caixa seca.'), 'sn_dub': ('09_ritmo', 'caixa-dub', 'Caixa dub com corpo.'),
    'sn_zome': ('09_ritmo', 'caixa-zome', 'Caixa eletrônica.'), 'sn_generic': ('09_ritmo', 'caixa-generica', 'Caixa acústica.'),
    'elec_hi_snare': ('09_ritmo', 'caixa-eletronica-aguda', 'Caixa eletrônica aguda, estalada.'),
    'elec_snare': ('09_ritmo', 'caixa-eletronica', 'Caixa eletrônica.'), 'elec_filt_snare': ('09_ritmo', 'caixa-filtrada', 'Caixa filtrada.'),
    'drum_cymbal_closed': ('09_ritmo', 'chimbal-fechado', 'Chimbal fechado.'), 'drum_cymbal_pedal': ('09_ritmo', 'chimbal-pedal', 'Chimbal de pedal.'),
    'drum_cymbal_open': ('09_ritmo', 'chimbal-aberto', 'Chimbal aberto.'), 'elec_cymbal': ('09_ritmo', 'prato-eletronico', 'Prato eletrônico.'),
    'drum_splash_soft': ('09_ritmo', 'prato-splash', 'Prato splash suave.'), 'drum_cymbal_hard': ('09_ritmo', 'prato-ataque', 'Prato de ataque (crash).'),
    'drum_roll': ('09_ritmo', 'rufar', 'Rufar de caixa (virada).'), 'drum_tom_lo_hard': ('09_ritmo', 'tom-grave', 'Tom grave.'),
    'drum_tom_mid_hard': ('09_ritmo', 'tom-medio', 'Tom médio.'), 'drum_tom_hi_hard': ('09_ritmo', 'tom-agudo', 'Tom agudo.'),
    'bass_thick_c': ('09_ritmo', 'baixo-grosso-do', 'Baixo sintetizado grosso, nota Dó.'), 'bass_hard_c': ('09_ritmo', 'baixo-duro-do', 'Baixo sintetizado duro, nota Dó.'),
    'bass_trance_c': ('09_ritmo', 'baixo-trance-do', 'Baixo trance, nota Dó.'), 'bass_voxy_c': ('09_ritmo', 'baixo-voxy-do', 'Baixo com formante vocal, nota Dó.'),
    'ambi_piano': ('09_ritmo', 'pad-piano', 'Acorde de piano ambiente.'), 'ambi_glass_hum': ('09_ritmo', 'pad-vidro', 'Pad de vidro, contínuo.'),
    'ambi_drone': ('09_ritmo', 'drone', 'Drone grave contínuo.'), 'ambi_soft_buzz': ('09_ritmo', 'zumbido-suave', 'Zumbido suave.'),
}
UISFX_PACKS = ['scifi', 'glass']


def ff_load(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(path), '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).copy()


def ff_save(x, path):
    path.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-',
                    '-c:a', 'flac', '-sample_fmt', 's16', str(path)], input=x.astype(np.float32).tobytes(), check=True)


def analyse(x):
    """pico (dBFS), 'loudness' de curto prazo (RMS da janela de 100 ms mais forte, ~LUFS) e o instante do ataque"""
    m = x.mean(1); n = max(1, int(0.1 * SR))
    e = np.sqrt(np.convolve(m ** 2, np.ones(n) / n, mode='same') + 1e-12)
    peak = 20 * np.log10(np.max(np.abs(x)) + 1e-9)
    loud = 20 * np.log10(e.max()) + 4.7   # calibrado: fica na mesma escala dos LUFS do kit Wyzowl (±2 dB)
    # ataque: primeiro ponto em que o envelope de 5 ms passa de 50% do máximo
    k = int(0.005 * SR); e5 = np.sqrt(np.convolve(m ** 2, np.ones(k) / k, mode='same') + 1e-12)
    at = int(np.argmax(e5 >= 0.5 * e5.max())) / SR
    return round(float(peak), 1), round(float(loud), 1), round(at, 3)


def trim_norm(x, peak_db=-1.0):
    a = np.abs(x).max(1); thr = a.max() * 10 ** (-60 / 20)
    idx = np.where(a > thr)[0]
    if len(idx): x = x[max(0, idx[0] - int(0.002 * SR)): idx[-1] + int(0.02 * SR)]
    return x / (np.abs(x).max() + 1e-9) * 10 ** (peak_db / 20)


def main(wyz, sonic, ui):
    wyz, sonic, ui = Path(wyz), Path(sonic), Path(ui)
    cat = []
    meta = json.load(open(wyz / 'sounds.json'))
    for s in meta['sounds']:
        pasta = WYZ[s['category']]
        dst = LIB / pasta / s['category'] / (s['id'] + '.flac')
        dst.parent.mkdir(parents=True, exist_ok=True)
        dst.write_bytes((wyz / s['file']).read_bytes())
        cat.append({'id': s['id'], 'arquivo': str(dst.relative_to(LIB)), 'pasta': pasta, 'grupo': s['category'],
                    'fonte': 'SFX Kit by Wyzowl', 'licenca': 'CC0-1.0', 'duracao': s['duration'],
                    'descricao': s['description'], 'usar_para': s.get('useFor', []), 'evitar': s.get('avoidFor', []),
                    'tags': s.get('tags', []), 'sync': s['sync']['at'], 'sync_tipo': s['sync'].get('meets'),
                    'lufs': s['level']['lufs'], 'forca': s['level'].get('tier'), 'rate': s.get('rate', [1, 1])})
    sp = next(sonic.rglob('samples'))
    for f, (pasta, nid, desc) in SONICPI.items():
        x = trim_norm(ff_load(sp / (f + '.flac')))
        grupo = 'sonic-pi'
        dst = LIB / pasta / grupo / (nid + '.flac'); ff_save(x, dst)
        pk, ld, at = analyse(x)
        cat.append({'id': nid, 'arquivo': str(dst.relative_to(LIB)), 'pasta': pasta, 'grupo': grupo,
                    'fonte': f'Sonic Pi samples (:{f}, freesound.org)', 'licenca': 'CC0-1.0', 'duracao': round(len(x) / SR, 3),
                    'descricao': desc, 'usar_para': [], 'evitar': [], 'tags': [], 'sync': at, 'sync_tipo': 'attack',
                    'lufs': ld, 'forca': None, 'rate': [0.9, 1.1]})
    um = json.load(open(ui / 'manifest.json'))
    cues = {c['name']: c for c in um['cues']}
    for a in um['assets']:
        if a['pack'] not in UISFX_PACKS: continue
        x = trim_norm(ff_load(ui / a['files']['ogg']['path']), -3)
        nid = f"ui-{a['pack']}-{a['cue']}"
        dst = LIB / '06_interface' / f"uisfx-{a['pack']}" / (nid + '.flac'); ff_save(x, dst)
        pk, ld, at = analyse(x)
        c = cues.get(a['cue'], {})
        cat.append({'id': nid, 'arquivo': str(dst.relative_to(LIB)), 'pasta': '06_interface', 'grupo': f"uisfx-{a['pack']}",
                    'fonte': 'UI SFX (uisfx 0.4.0)', 'licenca': 'CC0-1.0', 'duracao': round(len(x) / SR, 3),
                    'descricao': f"{c.get('label', a['cue'])}: {c.get('description', '')}", 'usar_para': [], 'evitar': [],
                    'tags': [a['category']], 'sync': at, 'sync_tipo': 'attack', 'lufs': ld, 'forca': None, 'rate': [0.95, 1.05]})
    cat.sort(key=lambda c: (c['pasta'], c['grupo'], c['id']))
    ids = [c['id'] for c in cat]; assert len(ids) == len(set(ids)), 'ids repetidos'
    json.dump({'pastas': PASTAS, 'sons': cat}, open(LIB / 'catalogo.json', 'w'), ensure_ascii=False, indent=1)
    print(len(cat), 'sons')


if __name__ == '__main__':
    main(*sys.argv[1:4])
