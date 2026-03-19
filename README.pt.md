# DARA

Idiomas: [English](./README.md) | [简体中文](./README.zh-CN.md) | [繁體中文](./README.zh-TW.md) | [Español](./README.es.md) | [Français](./README.fr.md) | [Deutsch](./README.de.md) | [Português](./README.pt.md) | [Русский](./README.ru.md) | [العربية](./README.ar.md) | [日本語](./README.ja.md) | [한국어](./README.ko.md) | [Gàidhlig](./README.gd.md)

DARA é uma aplicação de documentação de conjuntos de dados orientada à pesquisa e ao código aberto, construída com Next.js. Ela conduz criadores de datasets por uma entrevista conversacional, organiza a discussão em torno das sete seções de *Datasheets for Datasets* e gera um relatório de avaliação revisável, exportável em PDF ou Word.

![Página inicial do DARA](./screenshots/landing-current.png)

## Visão Geral

Em vez de tratar a documentação de datasets como um formulário estático, o DARA usa um fluxo de entrevista assistido por LLM para ajudar a explicar:

- por que um dataset foi criado
- o que o dataset contém
- como os dados foram coletados e processados
- para quais usos o dataset deve e não deve ser utilizado
- como o dataset é distribuído e mantido

A implementação atual combina:

- uma interface de entrevista com respostas estruturadas e em texto livre
- persistência local de sessões em SQLite
- uma segunda etapa de avaliação que transforma a transcrição em um relatório escrito
- exportação em PDF e `.docx`
- links limitados para salvar e retomar sessões incompletas

## Posicionamento Metodológico

DARA é explicitamente inspirado em *Datasheets for Datasets*, de Timnit Gebru e colegas. O objetivo não é automatizar o julgamento humano, mas apoiar um trabalho de documentação reflexivo por meio de uma interface mais leve e conversacional.

Nesse sentido, o DARA deve ser entendido como um auxílio à documentação, e não como substituto de:

- revisão ética
- revisão jurídica
- testes de viés e robustez
- consulta interdisciplinar
- governança contínua do dataset

Essa distinção importa. Uma datasheet bem escrita, ou um relatório bem elaborado pelo DARA, não garante por si só que um dataset seja seguro, justo ou apropriado para implantação.

## O Que A Aplicação Faz

### 1. Inicia uma entrevista guiada

Cada sessão começa com uma pergunta inicial pré-definida e depois continua com uma entrevista por IA que combina:

- perguntas estruturadas de seleção
- respostas personalizadas em texto livre
- perguntas de acompanhamento por etapas ao longo do ciclo de vida do dataset

### 2. Armazena a sessão localmente

Por padrão, o DARA usa `better-sqlite3` e grava em `./data/dara.db`. Ele armazena:

- `sessions`
- `messages`
- `reports`

### 3. Oferece salvar e retomar

As sessões de entrevista podem ser salvas e retomadas por links com token. A configuração padrão permite:

- `2` salvamentos por sessão
- `6` horas de validade para o link de retomada

Ambos os valores podem ser configurados por variáveis de ambiente.

### 4. Gera um relatório de avaliação

Quando a entrevista termina, o DARA monta uma transcrição legível e a envia para um segundo prompt de modelo, responsável por avaliar qualidade e completude. O relatório é transmitido na interface e depois armazenado.

### 5. Exporta relatórios

Os relatórios gerados podem ser baixados como:

- `PDF` por Playwright + renderização com Chromium
- `DOCX` por `@turbodocx/html-to-docx`

## Stack

- Next.js 16
- React 19
- TypeScript
- Tailwind CSS 4
- `better-sqlite3`
- Anthropic SDK
- suporte a Chat Completions compatíveis com OpenAI
- Playwright para geração de PDF

## Início Rápido

### Pré-requisitos

- Node.js `20.x`
- Uma API key da Anthropic ou de um endpoint compatível com OpenAI

### Configuração local

```bash
npm install
cp .env.example .env.local
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000) no navegador.

## Configuração De Ambiente

### Anthropic

```bash
AI_PROVIDER=anthropic
ANTHROPIC_API_KEY=...
ANTHROPIC_MODEL=claude-opus-4-6
ANTHROPIC_EVALUATION_MODEL=claude-opus-4-6
```

Opcional:

- `ANTHROPIC_BASE_URL` para gateways compatíveis

### OpenAI-compatible

```bash
AI_PROVIDER=openai-compatible
OPENAI_COMPATIBLE_API_KEY=...
OPENAI_COMPATIBLE_BASE_URL=https://api.openai.com/v1
OPENAI_COMPATIBLE_MODEL=gpt-5.4
OPENAI_COMPATIBLE_EVALUATION_MODEL=gpt-5.4
```

`OPENAI_COMPATIBLE_BASE_URL` aceita:

- uma URL-base de API como `https://api.openai.com/v1`
- um endpoint completo terminado em `/chat/completions`

### Configurações da aplicação e da sessão

Principais variáveis não ligadas ao modelo:

- `DATABASE_PATH=./data/dara.db`
- `SESSION_EXPIRY_HOURS=6`
- `MAX_SAVES_PER_SESSION=2`
- `NEXT_PUBLIC_BASE_URL=http://localhost:3000`

## Scripts

```bash
npm run dev
npm run build
npm run start
npm run lint
```

## Dependências Para Exportação De Relatórios

Se os navegadores do Playwright não tiverem sido baixados durante a instalação, instale o Chromium manualmente:

```bash
npx playwright install chromium
```

## Estrutura Do Projeto

```text
app/         Rotas da aplicação e endpoints de API do Next.js
components/  Componentes de UI para entrevista e relatório
lib/         Banco de dados, prompts, transcrição, exportação e utilitários de IA
prompts/     Prompts de sistema para entrevista e avaliação
data/        Local padrão do banco SQLite
screenshots/ Recursos visuais da documentação
```

## Observações Sobre A Qualidade Da Saída

DARA pode ajudar equipes a produzir documentação de datasets mais completa, mas os artefatos gerados ainda exigem revisão humana. Na prática:

- a qualidade da entrevista depende do modelo configurado
- a confiabilidade do relatório depende da transcrição e do desenho do prompt
- datasets sensíveis, regulados ou de alto risco continuam exigindo especialistas do domínio

Especialmente em datasets centrados em pessoas, o DARA deve ser tratado como uma camada dentro de um fluxo mais amplo de trabalho responsável com dados.

## Referências

A principal base metodológica deste projeto é:

- T. Gebru et al., “Datasheets for Datasets,” Dec. 01, 2021, arXiv: arXiv:1803.09010. doi: 10.48550/arXiv.1803.09010. Disponível em [arXiv](https://arxiv.org/abs/1803.09010) e [DOI](https://doi.org/10.48550/arXiv.1803.09010).

BibTeX sugerido:

```bibtex
@article{gebru2021datasheets,
  title = {Datasheets for Datasets},
  author = {
    Gebru, Timnit and Morgenstern, Jamie and Vecchione, Briana and
    Vaughan, Jennifer Wortman and Wallach, Hanna and Daume III, Hal and
    Crawford, Kate
  },
  year = {2021},
  journal = {arXiv preprint arXiv:1803.09010},
  doi = {10.48550/arXiv.1803.09010}
}
```

Se você usar o DARA em pesquisa ou ensino, vale a pena citar tanto este repositório quanto o artigo fundamental *Datasheets for Datasets*.

## Licença

Este projeto é distribuído sob a [MIT License](./LICENSE).
