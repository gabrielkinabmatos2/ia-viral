# Biblioteca de efeitos sonoros (SFX) — reutilizável

553 efeitos sonoros de alta qualidade, **todos CC0** (livres para vídeos comerciais, sem crédito), organizados por tipo.

| Pasta | O que tem | Qtd. |
|---|---|---|
| `01_digitacao` | teclas soltas, digitação rápida/constante, enter, espaço; caneta, marcador, giz, borracha | 31 |
| `02_dinheiro` | moeda caindo, girando, empilhando, chuva de moedas, notas, caixa registradora (2 tipos), cartão | 8 |
| `03_transicao` | whoosh (9), swish/zip (9), swipe (6), whoosh reverso (6), swooshes gravados | 34 |
| `04_zoom_movimento` | zoom in/out, mola, giro, quique, crescer, encolher, esticar, morph | 13 |
| `05_glitch` | glitch, corrupção, estática, interferência, scan, decrypt, hacker, power up/down, robôs | 35 |
| `06_interface` | 36 cliques/toggles, 28 notificações (sucesso/erro), pops, tons em escada, contadores e gráficos, telefone, 156 UI sci-fi e vidro | 265 |
| `07_impacto` | impactos (12), hits cinematográficos (8), booms, sub drops, 808, risers e fallers | 53 |
| `08_criativo` | brilhos, logo stings, aplausos/confete/fogos, relógio e cronômetro, mecanismos, foley, scratch e backspin de vinil, sinos, estalos | 83 |
| `09_ritmo` | bumbos, caixas, chimbais, pratos, viradas, toms, baixos em Dó e pads gravados — para montar trilhas | 31 |

- **Ouvir:** abra `ouvir.html` no navegador (clique em cada som; tem filtro de busca).
- **Procurar:** `CATALOGO.md` (tabela com duração, ponto de sincronia, volume e descrição) ou `catalogo.json`.
- **Usar no código:** `sfx.py` (carrega, iguala o volume, alinha o "acerto" do som com o tempo pedido, varia o tom).
- **Licenças:** `LICENCAS.md`. **Refazer a biblioteca:** `ferramentas/montar_biblioteca.py`.

## Regras de uso (das edições virais analisadas)
- Whoosh: o **pico** cai no corte (a `sfx.py` faz isso sozinha com o `sync`). Use um mais suave quando tiver fala por cima.
- Impacto/boom: no quadro exato em que o elemento aparece. O boom é o som mais forte do vídeo e vale para a revelação principal.
- Não repetir o mesmo arquivo em sequência: varie o arquivo e use `rate` (0,9–1,1) para mudar o tom.
- Digitação: `keyboard-letter-*` para cada letra (variando rate), `keyboard-return-*` no envio.
- Contador: `data-countup-*` durante e `data-number-land` no número final.
- Glitch: 3–6 quadros, junto do efeito visual.
