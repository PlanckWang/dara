# DARA

Cànanan: [English](./README.md) | [简体中文](./README.zh-CN.md) | [繁體中文](./README.zh-TW.md) | [Español](./README.es.md) | [Français](./README.fr.md) | [Deutsch](./README.de.md) | [Português](./README.pt.md) | [Русский](./README.ru.md) | [العربية](./README.ar.md) | [日本語](./README.ja.md) | [한국어](./README.ko.md) | [Gàidhlig](./README.gd.md)

'S e aplacaid a th' ann an DARA airson sgrìobhainnean dàta-shreath a chruthachadh, air a togail le Next.js agus air a dhealbhadh airson rannsachadh agus pròiseactan fosgailte. Bidh i a' stiùireadh luchd-cruthachaidh datasets tro agallamh còmhraidh, a' cur an fhiosrachaidh air dòigh a rèir nan seachd earrannan ann an *Datasheets for Datasets*, agus a' cruthachadh aithisg mheasaidh a ghabhas ath-sgrùdadh agus às-mhalairt mar PDF no Word.

![Duilleag-tòiseachaidh DARA](./screenshots/landing-current.png)

## Geàrr-chunntas

An àite a bhith a' làimhseachadh sgrìobhainnean dataset mar fhoirm statach, tha DARA a' cleachdadh sruth-agallaimh le taic bho LLM gus cuideachadh le mìneachadh:

- carson a chaidh dataset a chruthachadh
- dè tha san dataset
- ciamar a chaidh an dàta a chruinneachadh agus a phròiseasadh
- dè na cleachdaidhean a tha freagarrach no neo-fhreagarrach
- ciamar a thèid an dataset a sgaoileadh agus a chumail suas

Tha an tionndadh làithreach a' cothlamadh:

- eadar-aghaidh agallaimh le freagairtean structaraichte agus teacsa saor
- gleidheadh sheiseanan gu h-ionadail ann an SQLite
- dàrna ìre measaidh a thionndaidheas an tar-sgrìobhadh gu aithisg sgrìobhte
- às-mhalairt mar PDF agus `.docx`
- ceanglaichean cuibhrichte airson seiseanan neo-choileanta a shàbhaladh agus ath-thòiseachadh

## Suidheachadh Dòigh-obrach

Tha DARA gu soilleir stèidhichte air *Datasheets for Datasets* le Timnit Gebru agus co-obraichean. Chan e an t-amas breithneachadh daonna a dhèanamh fèin-obrachail, ach taic a chur ri obair sgrìobhainneachd a tha meòrachail tro eadar-aghaidh nas aotroime agus nas còmhraidhe.

Mar sin, bu chòir DARA a thuigsinn mar chuideachadh airson sgrìobhainneachd, chan ann mar àite:

- lèirmheas beusanta
- lèirmheas laghail
- deuchainnean claon-bhreith agus neart
- co-chomhairle thar-chuspaireil
- riaghladh leantainneach air an dataset

Tha an diofar seo cudromach. Chan eil datasheet math no aithisg mhath a chruthaich DARA, leis fhèin, a' gealltainn gu bheil dataset sàbhailte, cothromach no freagarrach airson cleachdadh.

## Na Nì An Aplacaid

### 1. Tòiseachadh air agallamh stiùirichte

Bidh gach seisean a' tòiseachadh le ceist ullamh agus an uair sin a' leantainn mar agallamh AI a tha a' measgachadh:

- ceistean taghaidh structaraichte
- freagairtean teacsa saor
- ceistean leanmhainn tro cheumannan cearcall-beatha an dataset

### 2. A' stòradh an t-seisein gu h-ionadail

Gu bunaiteach, bidh DARA a' cleachdadh `better-sqlite3` agus a' sgrìobhadh gu `./data/dara.db`. Tha e a' stòradh:

- `sessions`
- `messages`
- `reports`

### 3. A' cur taic ri sàbhaladh agus ath-thòiseachadh

Faodar seiseanan agallaimh a shàbhaladh agus ath-thòiseachadh le ceanglaichean tokenichte. Leis an rèiteachadh bhunaiteach tha cead agad:

- `2` shàbhaladh gach seisean
- `6` uairean de dhligheachd airson ceangal ath-thòiseachaidh

Faodar an dà luach atharrachadh tro chaochladairean àrainneachd.

### 4. A' cruthachadh aithisg mheasaidh

Nuair a bhios an t-agallamh deiseil, bidh DARA a' togail tar-sgrìobhadh a ghabhas leughadh agus ga chur gu dàrna prompt modail airson càileachd agus iomlanachd a mheasadh. Thèid an aithisg a shruthladh dhan eadar-aghaidh agus an uair sin a stòradh.

### 5. A' às-mhalairt aithisgean

Faodar na h-aithisgean a chaidh a chruthachadh a luchdadh a-nuas mar:

- `PDF` le Playwright + renderadh Chromium
- `DOCX` le `@turbodocx/html-to-docx`

## Stac Teicnigeach

- Next.js 16
- React 19
- TypeScript
- Tailwind CSS 4
- `better-sqlite3`
- Anthropic SDK
- taic do OpenAI-compatible Chat Completions
- Playwright airson cruthachadh PDF

## Toiseach Luath

### Ro-riatanasan

- Node.js `20.x`
- iuchair API airson Anthropic no endpoint OpenAI-compatible

### Suidheachadh ionadail

```bash
npm install
cp .env.example .env.local
npm run dev
```

An uair sin fosgail [http://localhost:3000](http://localhost:3000) sa bhrobhsair agad.

## Rèiteachadh Àrainneachd

### Anthropic

```bash
AI_PROVIDER=anthropic
ANTHROPIC_API_KEY=...
ANTHROPIC_MODEL=claude-opus-4-6
ANTHROPIC_EVALUATION_MODEL=claude-opus-4-6
```

Roghainneil:

- `ANTHROPIC_BASE_URL` airson geataichean co-fhreagarrach

### OpenAI-compatible

```bash
AI_PROVIDER=openai-compatible
OPENAI_COMPATIBLE_API_KEY=...
OPENAI_COMPATIBLE_BASE_URL=https://api.openai.com/v1
OPENAI_COMPATIBLE_MODEL=gpt-5.4
OPENAI_COMPATIBLE_EVALUATION_MODEL=gpt-5.4
```

Gabhaidh `OPENAI_COMPATIBLE_BASE_URL` ri aon de na foirmean seo:

- URL bunasach API mar `https://api.openai.com/v1`
- endpoint slàn a' crìochnachadh le `/chat/completions`

### Roghainnean aplacaid agus seisein

Prìomh chaochladairean nach eil co-cheangailte ris a' mhodail:

- `DATABASE_PATH=./data/dara.db`
- `SESSION_EXPIRY_HOURS=6`
- `MAX_SAVES_PER_SESSION=2`
- `NEXT_PUBLIC_BASE_URL=http://localhost:3000`

## Sgriobtaichean

```bash
npm run dev
npm run build
npm run start
npm run lint
```

## Eisimeileachdan Airson Às-mhalairt Aithisgean

Ma chaidh luchdadh a-nuas nam brobhsairean Playwright a sheachnadh rè an stàlaidh, stàlaich Chromium le làimh:

```bash
npx playwright install chromium
```

## Structar A' Phròiseict

```text
app/         slighean app Next.js agus endpoints API
components/  co-phàirtean UI airson agallamh agus aithisg
lib/         stòr-dàta, prompts, tar-sgrìobhadh, às-mhalairt agus goireasan AI
prompts/     prompts siostaim airson agallamh agus measadh
data/        ionad bunaiteach na stòr-dàta SQLite
screenshots/ goireasan lèirsinneach airson na sgrìobhainneachd
```

## Nòtaichean Air Càileachd Na Toraidh

Faodaidh DARA cuideachadh le sgiobaidhean gus sgrìobhainnean dataset nas coileanta a chruthachadh, ach tha na toraidhean fhathast feumach air lèirmheas daonna. Anns a' chleachdadh:

- tha càileachd an agallaimh an crochadh air a' mhodail a chaidh a rèiteachadh
- tha earbsachd na h-aithisge an crochadh air an tar-sgrìobhadh agus dealbhadh a' prompt
- feumaidh datasets mothachail, riaghlaichte no àrd-chunnart fhathast eòlaichean fearainn

Gu h-àraidh airson datasets a tha mu dhaoine, bu chòir DARA a làimhseachadh mar aon fhilleadh ann an sruth-obrach nas fharsainge airson dàta cunntachail.

## Tùsan

Is e seo bunait mhodheòlais phrìomhach a' phròiseict:

- T. Gebru et al., “Datasheets for Datasets,” Dec. 01, 2021, arXiv: arXiv:1803.09010. doi: 10.48550/arXiv.1803.09010. Ri fhaighinn air [arXiv](https://arxiv.org/abs/1803.09010) agus [DOI](https://doi.org/10.48550/arXiv.1803.09010).

BibTeX a thathar a' moladh:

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

Ma chleachdas tu DARA ann an rannsachadh no teagasg, tha e ciallach iomradh a thoirt air an repo seo agus air a' phàipear bhunaiteach *Datasheets for Datasets*.

## Cead

Tha am pròiseact seo air fhoillseachadh fo [MIT License](./LICENSE).
