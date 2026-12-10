# Manual da Marca Plugse (v1.4, 10/12/2026)

Links vivos (sempre a versão mais atual):
- Design system Plugse: https://claude.ai/artifact/Mn6BSA7gYxsexbZT3sGYj8
- Canvas de marca (posicionamento, direções exploradas e logo final): https://claude.ai/artifact/S4LAPzS4AtdEm3PZQKMXkg

Arquivos nesta pasta: pacote de logos (SVG com texto em curvas + PNG 1024 px), tokens.json (cores, tipografia, espaçamento e cantos para o código).

## Cores (hex)
| Token | Claro | Escuro | Uso |
| --- | --- | --- | --- |
| surface | #FFFFFF | #0B1F3A | Fundo de páginas e cartões da interface. |
| surface-soft | #F8FAFC | #12294A | Fundo das páginas do app e de seções de destaque (cinza-gelo neutro). |
| ink | #0B1F3A | #F8FAFC | Texto principal e o wordmark sobre surface e surface-soft. |
| ink-muted | #475569 | #CBD5E1 | Texto secundário, legendas e rótulos sobre surface e surface-soft. |
| border | #E2E8F0 | #1E3354 | Divisórias e bordas de cartões. Bordas de campos usam ink-muted. |
| surface-muted | #F1F5F9 | #162B4D | Fundo neutro de item ativo, hover e linha selecionada. Destaque sem cor. |
| accent-soft | #FFF7ED | #2B2320 | Fundo pêssego para avisos discretos e um destaque por tela (ex.: faixa de ambiente, cartão de alcance). |
| on-accent-soft | #9A3412 | #FDBA74 | Texto sobre accent-soft. |
| brand-navy | #0B1F3A | #0B1F3A | Azul-noite da marca: quem contrata. Parte azul do símbolo, fundos de destaque. |
| brand-deep | #0B1F3A | #1E3A66 | Blocos grandes de azul que precisam se destacar também no tema escuro. |
| brand-orange | #EA580C | #FB923C | Laranja da marca: quem procura. Primeira onda do símbolo, ícones e ilustração. Não usar para texto pequeno em fundo claro. |
| wave-2 | #F08A55 | #FDBA74 | Segunda onda do símbolo e gráficos. Apenas decorativo. |
| wave-3 | #F6B492 | #FED7AA | Terceira onda do símbolo, fundos suaves de destaque. Apenas decorativo. |
| accent | #C2410C | #FB923C | Botão primário, links e descritor do logo. Texto on-accent sobre ele: 5,2:1 (claro) e 7,9:1 (escuro). |
| on-accent | #FFFFFF | #0B1F3A | Texto e ícones sobre accent. |
| success | #15803D | #4ADE80 | Estados de sucesso: candidato aprovado, vaga publicada. |
| danger | #B91C1C | #F87171 | Erros e ações destrutivas. Sempre junto de texto, nunca só a cor. |


O Plugse é um ATS com IA para PMEs brasileiras e consultorias de RH. Sua marca existe para uma ideia só: **encurtar o caminho entre quem precisa de gente para trabalhar e quem procura trabalho**. Ela é ágil, fácil e simples, e é humana sem ser infantil.

## Essência e voz

- **Promessa:** o caminho mais curto entre a vaga certa e a pessoa certa.
- **Personalidade:** direto (não seco), ágil (não apressado), transparente (não técnico), brasileiro, acessível (não barato).
- **Tom de voz:** como um colega de RH experiente que resolve. Use frases curtas, português do dia a dia e sempre explique o porquê.
  - Diz: “3 candidatos combinam com a vaga. Veja por quê.”
  - Não diz: “Otimize seu talent acquisition com IA de ponta.”
- **Não destacar canais específicos** (como o WhatsApp) na marca. Eles são recursos, não a identidade.
- **Evitar:** “recrutamento com IA” como slogan, por ser genérico; jargão em inglês; e metáforas de conversa ou chat.

## Logo

O símbolo é uma pessoa que forma a letra “p”. A haste com a cabeça é a pessoa (azul-noite, quem contrata) e as ondas laranja que saem dela são a vaga se espalhando por milhares de lugares e pessoas. O wordmark é “plugse”, em minúsculas, na Plus Jakarta Sans ExtraBold, com o texto convertido em curvas nos arquivos.

São três versões aprovadas (veja **Logos**):

| Versão | Quando usar |
| --- | --- |
| Com descritor **Conectando talentos** | Principal: site, propostas, apresentações, e-mail |
| **Sem descritor** | Interface do produto, espaços pequenos |
| Com descritor **Gente certa, vaga certa** | Campanhas e materiais para quem procura emprego |

**Regras de uso**

- **Respiro:** deixe livre ao redor, no mínimo, o dobro da altura da cabeça do símbolo.
- **Tamanho mínimo:** a horizontal com 120 px ou 30 mm; com descritor, 160 px ou 40 mm; o símbolo com 16 px. Abaixo de 32 px, use o arquivo *favicon* (duas ondas mais grossas).
- **Fundos:** a versão colorida vai sobre `surface` ou `surface-soft`. Sobre `brand-navy`, use a versão em negativo. Sobre `brand-orange`, use o negativo branco chapado.
- **Não fazer:** esticar, girar, trocar cores, aplicar sombra ou degradê, ou reescrever o nome em outra fonte.

## Cores

O azul-noite (`brand-navy`) é quem contrata e o laranja (`brand-orange`) é quem procura. As ondas usam `brand-orange`, `wave-2` e `wave-3`, sempre nessa ordem, do centro para fora.

- O texto de interface é `ink` sobre `surface`. O texto secundário é `ink-muted`.
- A ação primária usa `accent` com `on-accent`. Não use `brand-orange` como fundo de texto pequeno: o contraste com o branco é de 3,6:1.
- `wave-2` e `wave-3` são decorativos e nunca carregam texto.
- `success` e `danger` são só para estados e sempre vêm acompanhados de texto ou ícone.

**Peso da cor nas telas do app (v1.4).** A interface é clara e neutra; a marca aparece no logo, na ação principal e em poucos destaques.

- Fundo das páginas em `surface-soft` (cinza-gelo) e cartões em `surface`. Nada de blocos grandes de azul-noite no tema claro: o menu lateral é claro e o azul fica para textos e títulos.
- Laranja (`accent`) só na ação principal de cada tela, em links e em um ou dois destaques. Botões secundários e "fantasma" são neutros.
- Destaque sem cor (item ativo, hover, linha selecionada) usa `surface-muted`. Aviso ou destaque discreto (faixa de ambiente, cartão de alcance) usa `accent-soft` com texto `on-accent-soft`.
- Barras de compatibilidade em `ink`, não em laranja.

## Tipografia

- **Plus Jakarta Sans** (`display`), 700–800, para títulos e números de destaque. Use espaçamento levemente negativo.
- **Inter** (`sans`) para todo o texto e a interface.
- **Rótulos e descritores** (`label`) vão em caixa alta, com tracking de 0,08em.
- As duas fontes são gratuitas, do Google Fonts.

## Espaço e forma

Use a escala `space-1`…`space-12` e cantos arredondados generosos (`radius-md` em botões, `radius-lg` em cartões). Não use sombras pesadas: separe os blocos com `border` ou com `surface-soft`.

## Iconografia e imagem

- **Ícones:** use contorno (stroke) de 2 px, com pontas arredondadas, em `ink` ou `accent`. Não use emoji.
- **Fotos:** mostre pessoas reais em contextos reais de trabalho, em PMEs, no comércio, na indústria e em escritórios, com diversidade. Nada de banco de imagem “corporativo” posado.
- **Grafismo:** as ondas do símbolo podem aparecer em fundos, como arcos concêntricos nas cores das ondas.

## Componentes

Os componentes são CSS puro, em `components/bundle.css`, com classes `pl-*` que leem os tokens. Eles funcionam em qualquer stack (Next.js + Tailwind/shadcn no produto) e respeitam os temas claro e escuro. O conjunto atual tem:

- **Botão** (`pl-btn`)
- **Campo** (`pl-field`)
- **Selo e tag** (`pl-badge`, `pl-tag`)
- **Avatar** (`pl-avatar`)
- **Compatibilidade** (`pl-match`)
- **Cartão de candidato** (`pl-cand`)
- **Kanban** (`pl-board`, `pl-col`)
- **Cartão de vaga** (`pl-job`)
- **Tabela** (`pl-table`)
- **Abas e seletor segmentado** (`pl-tabs`, `pl-seg`)
- **Modal** (`pl-modal`)
- **Aviso** (`pl-toast`)
- **Navegação lateral** (`pl-nav`)

A tela de referência **Vaga com candidatos** (componente `TelaVaga`) mostra o conjunto montado.

Coloque tudo dentro de um elemento `.pl` para herdar a fonte e a cor de texto.

## Pendências

- Registro do nome no INPI (classe 42), domínio e perfis em redes sociais.
- **Próximos componentes:** filtros, paginação, estado vazio, upload de currículo e página pública da vaga.
