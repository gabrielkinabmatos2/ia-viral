# IA VIRAL

Site de prompts e ferramentas de IA do Gabriel KM.

**Acesse:** https://gabrielkinabmatos2.github.io/ia-viral/

## App para Android
- **Instalar pelo Chrome (recomendado):** abra o link acima no Chrome do Android e toque em **Instalar app** (ou no menu ⋮ → **Instalar app**). O app vai para a tela inicial, abre em tela cheia, funciona sem internet e se atualiza sozinho quando o site muda.
- **Arquivo APK:** baixe em https://gabrielkinabmatos2.github.io/ia-viral/app/IA-VIRAL.apk e abra no celular. O Android vai pedir para permitir a instalação desse arquivo.

## O que tem aqui
- `index.html`: o site completo, em um único arquivo.
- `fonts/`: fontes Unbounded, Manrope e JetBrains Mono, para o site abrir igual em qualquer lugar.
- `manifest.webmanifest`, `sw.js`, `icons/` e `screenshots/`: o que torna o site instalável e funcionando sem internet.
- `android-app/`: o projeto do app Android (Capacitor), com o site embutido.
- `app/IA-VIRAL.apk`: o app Android pronto para instalar.
- `api/generate.js` e `vercel.json`: o servidor de IA, preparado e ainda desligado.

## Como funciona a IA do site
- **No site, no app ou no computador:** roda no **Modo biblioteca**, com todos os geradores locais funcionando, sem limite e sem internet.
- **Dentro do Claude:** usa a IA do próprio Claude (**IA conectada**).
- **Servidor de IA (opcional):** quando ligado na Vercel com a chave da API da Anthropic, o link público também passa a ter IA conectada. A chave fica só na Vercel, na variável `ANTHROPIC_API_KEY`, e nunca aparece no site. Modelo padrão: Claude Haiku 5.5 (`claude-haiku-5-5`).

## Como atualizar
- **Site:** envie um `index.html` novo em **Add file → Upload files**. O site e o app instalado pelo Chrome se atualizam sozinhos em cerca de 1 minuto.
- **APK:** precisa ser gerado de novo a partir de `android-app/` (`npm install`, `npm run sync` e `./gradlew assembleRelease` na pasta `android`). A chave de assinatura do app não fica no GitHub: sem ela, uma versão nova não instala por cima da antiga.
