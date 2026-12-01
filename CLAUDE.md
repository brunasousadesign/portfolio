# Portfólio Bruna Sousa — notas do projeto

Site estático (HTML + CSS + JS, sem build). Publicado pelo GitHub Pages a partir da
branch `main`, raiz do repositório `brunasousadesign/portfolio`:
https://brunasousadesign.github.io/portfolio/
(antes: usuário `bsvazdesign-droid`, repositório `bruna-sousa-portfolio` — esses links antigos não funcionam mais.)

## Rodar localmente
`.claude/launch.json` (ignorado pelo git) sobe um servidor estático:
`npx -y http-server@14.1.1 -p 5173 -c-1` e abrir http://localhost:5173.
Para testar um projeto aberto direto: `http://localhost:5173/?projeto=amz` (ids: amz, agua, fra, ant).

## Estrutura
- `index.html` — as 4 seções, nesta ordem (não mudar a ordem):
  S1 hero (`#topo`) · S2 projetos (`#projetos`, carrossel + painel de detalhes) ·
  S3 sobre (`#sobre`) · S4 contato (`#contato`).
- `css/style.css` — tokens no `:root` no topo; tema escuro do painel em `html.is-dark`.
- `js/data.js` — conteúdo dos projetos (`PROJECTS`), colunas do mosaico (`MOSAIC`) e
  dimensões das imagens (`IMG`). Textos de origem: `../textos.md`.
- `js/main.js` — tudo o que se move: mosaico, carrossel, painel, alinhamento do scroll,
  cabeçalho, animações. Bibliotecas por CDN: GSAP 3.12.5 + ScrollTrigger, Lenis 1.1.13.
- `img/` — peças em `.webp`, nome `<projeto>-<peça>.webp`.

## Adicionar ou trocar uma peça
1. Exportar em `.webp` para `img/` com o prefixo do projeto (`amz-`, `agua-`, `fra-`, `ant-`).
2. Pôr a largura e a altura reais em `window.IMG` (evita a página pular ao carregar).
3. Incluir o id na `gallery` do projeto. A primeira da lista abre em destaque no painel.
4. No mosaico (`MOSAIC`, 3 colunas): cada peça aparece uma vez; peças do mesmo projeto
   nunca vizinhas, nem na emenda do loop (a última de uma coluna encosta na primeira).
   Cada coluna precisa ser mais alta que 920px no total, senão a mesma peça aparece duas vezes.

## Decisões de design (manter)
- Direção: séria, respeitosa, com calor de território. Roboto; pesos 400 e 500 (600 raro);
  rótulos em caixa de frase, sem caixa-alta espaçada; números com `tabular-nums`.
- Cor: neutros cinza; **azul `--azul` é o único acento de ação** (botões, setas, links);
  o verde fica só nos rótulos (`--eyebrow`). Chips neutros com linha fina.
- Fundo: gradientes bem sutis de azul e pêssego em `body::before` (pedido da Bruna,
  inspirado no Fullday da InstaLanding). Somem quando um projeto abre.
- Assinatura: ao abrir um projeto, a página assume a cor dele (`color` em `PROJECTS`).
  O painel fica um tom mais escuro (`--panel`) e as peças ficam sobre o cinza do site
  (`--piece-bg`), para logos e PNGs transparentes lerem em qualquer cor.
- Movimento: uma curva (`--ease`, power3), durações `--t-fast/.2s`, `--t/.6s`, `--t-slow/1s`.
  Títulos `[data-split]` sobem palavra por palavra; blocos `[data-stagger]` entram item a item;
  `[data-reveal]` sobe 16px. Sem hover que levanta ou dá zoom; sem blur animado.
- Tudo respeita `prefers-reduced-motion` (sem Lenis, sem animações, sem alinhamento).

## Comportamentos que já deram bug (cuidado ao mexer)
- **Alinhamento do scroll** (`doSnap` em `main.js`): ao parar de rolar, a página desliza
  até a seção. Trechos que cabem na tela seguem a direção do gesto; seções mais altas
  que a tela só alinham perto do começo ou do fim. Desliga com o painel aberto, durante
  o encolhimento e durante a rolagem automática (`autoScroll`).
- **S2 cabe na tela**: `.slide` tem altura `calc(100svh - 280px)`; 280 é tudo o que não é
  o card (respiro de 72 no topo, título, controles, 32 embaixo). Mudou algo na S2? Refazer a conta.
- **Respiro de 72px no topo das seções**: maior que o cabeçalho fixo (52px ao reaparecer).
- **Painel → S3**: descendo com os detalhes abertos, o painel encolhe e a S3 desliza até o
  topo (`closeDetails(sobreEl)`). O gatilho da S4 cede a vez se o painel estiver aberto.
  O fechamento automático ignora a rolagem automática até o painel (`autoScroll`).
- **S3 → S4**: o "Vamos conversar?" da S3 (`.contact-mini`, só desktop, `aria-hidden`) anima
  até a S4. No celular e com movimento reduzido a versão compacta não aparece.
- **Autoplay do carrossel**: 7s, só com mouse; para de vez quando a pessoa usa setas,
  indicadores, teclado ou arrasta.
- **Celular**: no painel, as peças vêm antes do texto (`display: contents` + `order`).

## Acessibilidade (já atendida — não regredir)
Áreas de toque de 44px (indicadores 24×24), contraste ≥ 4,5:1 nos 4 fundos de projeto,
link "Pular para o conteúdo", foco visível, botão de pausa do mosaico, `?projeto=` no endereço,
e-mail tocável com "Copiar".

## Pendências conhecidas
- As peças do Encontro Amazônico (capa, card de notícia, banner fechado) dizem
  "Perceria Acadêmica" em vez de "Parceria Acadêmica" — corrigir nos arquivos de origem.
- LinkedIn e Instagram: incluir no rodapé quando os perfis existirem.
- Domínio próprio: não usado (escolha: o endereço grátis do GitHub Pages).
  Se um dia comprar um domínio, criar o arquivo `CNAME` na raiz com ele e atualizar o endereço no topo.
