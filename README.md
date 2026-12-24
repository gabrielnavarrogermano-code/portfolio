# Portfólio · Gabriel Navarro Germano

Portfólio pessoal com foco em **Análise de Dados**, **Business Intelligence** e **extração e tratamento de dados**, em português e em inglês.

Construído com [Astro](https://astro.build) e [Tailwind CSS](https://tailwindcss.com).

| Ambiente | Endereço |
| --- | --- |
| Produção (português) | https://gabrielnavarrogermano.vercel.app |
| Produção (inglês) | https://gabrielnavarrogermano.vercel.app/en/ |
| Local | http://localhost:4321 (`npm run dev`) |

Hospedado na [Vercel](https://vercel.com): todo push na branch `main` é publicado automaticamente em produção.

## Como o site funciona

- **Navegação:** o site desce de forma contínua, alternando partes escuras e claras. No computador, a capa (um grafite mais escuro) fica presa no topo e o resto do site sobe por cima dela. A barra de cima mostra as seções; em telas menores que 64rem (1024 px), elas ficam no menu em tela cheia.
- **Seções da página inicial:**
  1. **Capa:** o nome grande, a especialidade, os botões e os links à esquerda, sobre as colunas de um gráfico, e a foto do ensaio à direita, com o fundo em cinza e preto. O mouse destaca uma coluna. No celular, ficam só o nome, a especialidade, a foto e os botões.
  2. **Sobre mim:** três frases passam por uma pipeline de dados em tela inteira, que extrai, limpa, junta e forma um gráfico. A pessoa filtra o gráfico com o mouse ou o toque. Embaixo, a experiência e a formação.
  3. **Projetos:** o resumo, a animação das contas, os prints do painel (com um botão para cada página) e o link do estudo de caso.
  4. **Em andamento:** três passos em três frases: o que já uso no trabalho, o que estou estudando e o que vem depois.
  5. **Fale comigo:** o e-mail (clicar copia), o LinkedIn, o GitHub e o currículo.
- **A pipeline:** atravessa o site inteiro, e quem rola acompanha o dado. A peça é sempre a mesma, uma célula de planilha:
  - **Capa:** ao rolar, as células caem das colunas do fundo, quebradas (vazias, pela metade, partidas ou no formato errado).
  - **Sobre mim:** quatro correntes são limpas, juntam-se e se encaixam numa base única. As com erro são desviadas, em verde-água.
  - **Projeto:** 65 células viram as contas fictícias da simulação (`src/lib/notebooks.ts`). No "Antes", uma consulta acende uma por vez; no "Depois", elas se organizam por setor e licença. A desviada na limpeza é a que termina sem setor.
  - **Em andamento:** o que já uso e o que estudo são pontos do cano; o próximo passo é um ramal tracejado.
  - **Contato:** o cano termina no ponto do e-mail.
- **No celular:** nada fica preso à rolagem, para ela correr livre. A pipeline acontece num palco parado no alto da tela: cada frase que chega leva as mesmas células à próxima fase, pelo tempo (`src/lib/celular.ts`).
- **Bordas:** a troca entre uma parte escura e uma clara é feita de células que se encaixam conforme a pessoa rola (`src/lib/bordas.ts`).
- **Estudo de caso:** cada projeto tem a sua página. A do painel do Microsoft 365 traz uma simulação interativa do dashboard, com **dados fictícios**. A simulação fica em português nos dois idiomas.
- **Idiomas:** português em `/` e inglês em `/en/`. O seletor PT e EN, ao lado do Menu, leva para a mesma página no outro idioma.
- **Movimento reduzido:** quem pede menos animação no sistema vê o gráfico e as contas já prontos, sem as passagens.

### Paleta e fontes

Neutra e limpa: grafite e quase branco se alternam entre as partes do site, os dados são tons de cinza e há uma única cor, um verde-água fechado, usada só no que importa.

| Cor | Partes escuras | Partes claras | Papel |
|---|---|---|---|
| Fundo | `#17191B` (na capa, `#111315`) | `#F1F2F2` | fundo |
| Títulos e links | `#F2F3F3` | `#17191B` | títulos, links e botões |
| Texto corrido | `#C8CCCD` | `#454A4D` | texto |
| Texto de apoio | `#969DA0` | `#62696C` | legendas |
| Verde-água | `#8FC0B6` | `#2F716A` | destaque: os dados com erro, a coluna escolhida, os pontos do logo e do e-mail |
| Dados | `#D3D7D9` a `#646D71` | `#454C50` a `#ADB4B6` | um tom de cinza por fonte (`--dado-0` a `3`) |

Tudo fica em `src/styles/global.css`: a classe `.claro` troca as mesmas variáveis nas partes claras, e `.folha` marca cada parte que recebe a borda de células. Alguns nomes de variáveis vêm de paletas antigas: `navy` é o texto dos botões, `latao` é o verde-água e `sunset` é o branco dos títulos.

- **Títulos e textos grandes:** Sentient, da Fontshare. O nome na capa usa a Technor, também da Fontshare.
- **Texto:** Atkinson Hyperlegible Next. A versão mono (Atkinson Hyperlegible Mono) aparece só em números e fórmulas.

As fontes são baixadas no build e servidas pelo próprio site (configuradas em `astro.config.mjs`).

## Estrutura

```text
public/                          # Arquivos servidos como estão: currículo (PDF), favicon e as prévias do link (previa-pt.jpg e previa-en.jpg)
scripts/
├── estender-foto.cjs            # Gera uma versão larga da foto original (não está em uso)
├── fundo-cinza.py               # Deixa o fundo da foto em cinza e preto, com luz branca (usa mascara-gabriel.png)
└── gerar-previa.cjs             # Gera as prévias do link (rode depois do build se a capa, a letra ou a cor mudarem)
src/
├── assets/                      # Imagens otimizadas pelo Astro: a foto da capa e os prints dos projetos
├── components/
│   ├── Nav.astro                # Barra fixa no topo (seções, seletor PT/EN) e o menu em tela cheia
│   ├── Hero.astro               # A capa
│   ├── Secao.astro              # O molde de uma seção: largura, título e frase de apoio
│   ├── Presentation.astro       # "Sobre mim": as frases, a experiência e a formação
│   ├── Fluxo.astro              # Os dois <canvas> da pipeline: da capa ao projeto e do Em andamento ao e-mail
│   ├── Projects.astro           # Uma seção por projeto: resumo, antes e depois, prints e o link do estudo de caso
│   ├── Contas.astro             # A animação das contas, no projeto do Microsoft 365
│   ├── Estudos.astro            # "Em andamento": o que já uso, o que estudo e o que vem depois
│   ├── Contact.astro            # "Fale comigo": o e-mail (clicar copia) e os outros canais
│   ├── Footer.astro             # Rodapé
│   ├── EstudoDeCaso.astro       # A página de um estudo de caso, nos dois idiomas
│   └── NotebookSheet.astro      # Simulação interativa do dashboard, no estudo de caso
├── content/
│   ├── projetos/                # Estudos de caso em português (um arquivo .md = um projeto)
│   └── projetos-en/             # Os mesmos estudos de caso em inglês (mesmo nome de arquivo)
├── content.config.ts            # Campos aceitos no cabeçalho de cada projeto
├── data/site.ts                 # Nome, e-mail, links, nome do PDF e semestre da faculdade
├── i18n.ts                      # Os textos do site nos dois idiomas e os endereços de cada página
├── layouts/Layout.astro         # Estrutura base das páginas (fontes, idioma, prévia do link, analytics)
├── lib/
│   ├── bordas.ts                # As bordas de células entre as partes do site
│   ├── celular.ts               # A pipeline do celular, num palco parado
│   ├── cores.ts                 # As cores dos dados sobre as partes escuras e claras
│   ├── pontos.ts                # A pipeline, da capa até as contas do projeto
│   ├── entrega.ts               # O fim da pipeline: Em andamento e o ponto do e-mail
│   ├── contas.ts                # As contas do projeto: a consulta uma a uma e o gráfico
│   ├── reveal.ts                # Hover no toque e números que contam ao aparecer
│   ├── smooth-scroll.ts         # Links que deslizam até a seção
│   ├── notebooks.ts             # Dados fictícios e cálculos da simulação do dashboard
│   └── curriculo.ts             # Detecta se o PDF do currículo existe (o link só aparece se existir)
├── pages/
│   ├── index.astro              # Página inicial em português
│   ├── projetos/[id].astro      # Estudos de caso em português (/projetos/<id>/)
│   └── en/
│       ├── index.astro          # Página inicial em inglês (/en/)
│       └── projects/[id].astro  # Estudos de caso em inglês (/en/projects/<id>/)
└── styles/global.css            # Paleta, a base das seções, botões e o estilo dos estudos de caso
```

## Como rodar localmente

Requer [Node.js](https://nodejs.org) 22.23.4 ou mais recente.

```sh
npm install
npm run dev      # abre em http://localhost:4321
npm run build    # gera o site final em ./dist
npm run check    # verifica tipos e erros nos arquivos .astro e .ts (rode antes de publicar)
```

Para abrir no celular pela mesma rede Wi-Fi, rode `npx astro dev --host` e use o endereço "Network" que aparecer no terminal.

> **Windows:** se aparecer o erro *"a execução de scripts foi desabilitada neste sistema"*, rode uma vez no PowerShell (responda **S** se perguntar):
>
> ```powershell
> Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
> ```
>
> Alternativa sem mudar nada no sistema: use `npm.cmd` / `npx.cmd` no lugar de `npm` / `npx`.

## Mudar um texto

Os textos do site ficam em `src/i18n.ts`, com o português e o inglês lado a lado. Edite os dois idiomas juntos. Os dados pessoais (e-mail, links, semestre da faculdade) ficam em `src/data/site.ts`.

## Adicionar um projeto

1. Crie o arquivo em português em `src/content/projetos/`. O nome do arquivo vira o endereço (`controle-de-notebooks.md` → `/projetos/controle-de-notebooks/`).
2. Crie a versão em inglês com o **mesmo nome de arquivo** em `src/content/projetos-en/` (→ `/en/projects/controle-de-notebooks/`).

```md
---
title: Nome do projeto
summary: Uma frase sobre o problema resolvido.
before: Como era antes.
after: Como ficou depois.
kind: Extração e Tratamento
tools: [SQL, Excel, Power BI]
order: 2                  # posição na lista (menor aparece primeiro)
context: Estágio de TI · Empresa
cover: ../../assets/projetos/print-1.png        # print mostrado na página inicial
coverHover: ../../assets/projetos/print-2.png   # segundo print, aberto pelo botão (opcional)
# dashboard: https://...  (opcional: link para o dashboard publicado)
# repo: https://github.com/...  (opcional: link para o código)
---

## O problema

## O que eu entreguei

## Resultado
```

## Contato

[LinkedIn](https://www.linkedin.com/in/gabrielnavarrogermano/) · gabrielnavarrogermano@gmail.com
