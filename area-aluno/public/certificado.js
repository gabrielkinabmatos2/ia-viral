const $ = s => document.querySelector(s);
async function ver(c) {
  const r = $('#r'); r.replaceChildren(); const el = (t, x, cl) => { const e = document.createElement(t); e.textContent = x; if (cl) e.className = cl; r.append(e); };
  try { const q = await fetch('/api/verificar?codigo=' + encodeURIComponent(c)), d = await q.json();
    if (!q.ok) return el('p', 'Não existe certificado com este código. Confira se digitou igual ao que está na imagem.', 'erro');
    el('h2', 'Certificado verdadeiro'); el('p', `${d.nome} concluiu o curso ${d.curso} em ${new Date(d.emitido).toLocaleDateString('pt-BR')}.`);
  } catch { el('p', 'Sem internet agora. Tente de novo.', 'erro'); }
}
$('#f').onsubmit = e => { e.preventDefault(); ver($('#codigo').value.trim()); };
const h = decodeURIComponent(location.hash.slice(1)); if (h) { $('#codigo').value = h; ver(h); }
