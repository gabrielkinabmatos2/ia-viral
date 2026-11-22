// Copia o site (index.html, fontes e ícones) da raiz do repositório para www/, que vai dentro do app.
const fs = require('fs'), path = require('path');
const raiz = path.resolve(__dirname, '..'), www = path.join(__dirname, 'www');
fs.rmSync(www, { recursive: true, force: true });
fs.mkdirSync(www, { recursive: true });
fs.copyFileSync(path.join(raiz, 'index.html'), path.join(www, 'index.html'));
for (const pasta of ['fonts', 'icons']) fs.cpSync(path.join(raiz, pasta), path.join(www, pasta), { recursive: true });
console.log('www/ pronto:', fs.readdirSync(www).join(', '));
