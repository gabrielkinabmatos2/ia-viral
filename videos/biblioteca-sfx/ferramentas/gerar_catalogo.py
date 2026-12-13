"""Gera CATALOGO.md (lista legível) e ouvir.html (página para escutar cada som) a partir de catalogo.json."""
import json, html
from pathlib import Path
LIB = Path(__file__).resolve().parent.parent
cat = json.load(open(LIB / 'catalogo.json'))
sons = cat['sons']
md = ['# Catálogo de efeitos sonoros', '',
      f'{len(sons)} efeitos, todos **CC0 1.0** (domínio público: uso comercial liberado, sem crédito obrigatório). '
      'Fontes e licenças em `LICENCAS.md`. Para escutar, abra `ouvir.html` no navegador.', '',
      'Colunas: **id** (o nome usado no código) · duração · **sync** = instante do "acerto" do som (pico do whoosh, batida do impacto) · '
      '**LUFS** = volume do arquivo (a `sfx.py` iguala todos) · descrição.', '']
page = ['<!DOCTYPE html><html lang="pt-BR"><meta charset="utf-8"><title>Biblioteca SFX</title><style>',
        'body{font:15px system-ui;background:#0b0d1a;color:#e8ebff;margin:0;padding:24px}h2{margin:34px 0 6px;color:#9fc0ff}h3{margin:18px 0 6px;color:#B48CFF;font-size:14px;letter-spacing:1px;text-transform:uppercase}',
        '.s{display:inline-flex;align-items:center;gap:8px;background:#161a33;border:1px solid #2a3060;border-radius:10px;padding:6px 10px;margin:3px;cursor:pointer}',
        '.s:hover{background:#24306a}.s b{font:600 13px ui-monospace,monospace}.s i{font-style:normal;color:#8a93c6;font-size:12px}',
        '#q{position:sticky;top:0;width:100%;padding:12px;font-size:16px;border-radius:10px;border:0;margin-bottom:10px}</style>',
        '<h1>Biblioteca SFX — clique para ouvir</h1><input id="q" placeholder="filtrar (ex.: whoosh, coin, glitch, typing)">']
for pasta, desc in cat['pastas'].items():
    ps = [s for s in sons if s['pasta'] == pasta]
    md += [f'## {pasta} — {desc} ({len(ps)})', '']
    page.append(f'<h2>{pasta} — {html.escape(desc)}</h2>')
    for g in dict.fromkeys(s['grupo'] for s in ps):
        gs = [s for s in ps if s['grupo'] == g]
        md += [f'### {g}', '', '| id | dur. | sync | LUFS | descrição |', '|---|---|---|---|---|']
        page.append(f'<h3>{html.escape(g)}</h3>')
        for s in gs:
            d = s['descricao'].replace('|', '/')
            if s['usar_para']: d += ' *Usar em:* ' + '; '.join(s['usar_para'][:3]) + '.'
            md.append(f"| `{s['id']}` | {s['duracao']:.2f}s | {s['sync']:.2f}s | {s['lufs']:.0f} | {d} |")
            page.append(f'<span class="s" data-k="{html.escape((s["id"] + " " + s["descricao"] + " " + " ".join(s["tags"])).lower())}" '
                        f'onclick="p(\'{s["arquivo"]}\')" title="{html.escape(s["descricao"])}"><b>{s["id"]}</b><i>{s["duracao"]:.1f}s</i></span>')
        md.append('')
page.append('<script>const a=new Audio();function p(f){a.src=f;a.currentTime=0;a.play()}'
            'q.oninput=()=>{const v=q.value.toLowerCase();document.querySelectorAll(".s").forEach(e=>e.style.display=e.dataset.k.includes(v)?"":"none")}</script>')
(LIB / 'CATALOGO.md').write_text('\n'.join(md) + '\n')
(LIB / 'ouvir.html').write_text('\n'.join(page))
print('ok')
