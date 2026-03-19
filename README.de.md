# DARA

Sprachen: [English](./README.md) | [简体中文](./README.zh-CN.md) | [繁體中文](./README.zh-TW.md) | [Español](./README.es.md) | [Français](./README.fr.md) | [Deutsch](./README.de.md) | [Português](./README.pt.md) | [Русский](./README.ru.md) | [العربية](./README.ar.md) | [日本語](./README.ja.md) | [한국어](./README.ko.md) | [Gàidhlig](./README.gd.md)

DARA ist eine forschungsorientierte Anwendung zur Dokumentation von Datensätzen, die mit Next.js entwickelt wurde. Sie führt Datensatz-Ersteller:innen durch ein dialogisches Interview, ordnet die Inhalte entlang der sieben Abschnitte von *Datasheets for Datasets* und erzeugt einen überprüfbaren Evaluationsbericht, der sich als PDF oder Word exportieren lässt.

![DARA Startseite](./screenshots/landing-current.png)

## Überblick

Anstatt Datensatzdokumentation als statisches Formular zu behandeln, nutzt DARA einen LLM-gestützten Interviewablauf, um dabei zu helfen, folgende Punkte zu erläutern:

- warum ein Datensatz erstellt wurde
- was der Datensatz enthält
- wie die Daten erhoben und verarbeitet wurden
- wofür der Datensatz verwendet werden sollte und wofür nicht
- wie der Datensatz verteilt und gepflegt wird

Die aktuelle Implementierung kombiniert:

- eine Interview-Oberfläche mit strukturierten und freien Antworten
- lokale Sitzungs-Persistenz in SQLite
- einen zweiten Evaluationsdurchlauf, der das Transkript in einen schriftlichen Bericht überführt
- Export als PDF und `.docx`
- begrenzte Speicher- und Fortsetzungslinks für unvollständige Sitzungen

## Methodische Einordnung

DARA orientiert sich ausdrücklich an *Datasheets for Datasets* von Timnit Gebru und Kolleg:innen. Ziel ist nicht, menschliches Urteilsvermögen zu automatisieren, sondern reflexive Dokumentationsarbeit mit einer leichteren und gesprächsorientierten Oberfläche zu unterstützen.

In diesem Sinne sollte DARA als Dokumentationshilfe verstanden werden und nicht als Ersatz für:

- Ethikprüfung
- rechtliche Prüfung
- Bias- und Robustheitstests
- interdisziplinäre Beratung
- fortlaufende Datensatz-Governance

Diese Unterscheidung ist wichtig. Ein gut geschriebenes Datasheet oder ein gut formulierter DARA-Bericht garantiert für sich genommen nicht, dass ein Datensatz sicher, fair oder für den Einsatz geeignet ist.

## Was Die Anwendung Macht

### 1. Ein geführtes Interview starten

Jede Sitzung beginnt mit einer vorbereiteten Eingangsfrage und setzt sich dann als KI-gestütztes Interview fort, das Folgendes kombiniert:

- strukturierte Auswahlfragen
- freie Texteingaben
- schrittweise Nachfragen entlang des Datensatz-Lebenszyklus

### 2. Die Sitzung lokal speichern

Standardmäßig verwendet DARA `better-sqlite3` und schreibt nach `./data/dara.db`. Gespeichert werden:

- `sessions`
- `messages`
- `reports`

### 3. Speichern und Fortsetzen unterstützen

Interview-Sitzungen können über tokenisierte Links gespeichert und wieder aufgenommen werden. Die Standardkonfiguration erlaubt:

- `2` Speicherungen pro Sitzung
- `6` Stunden Gültigkeit für den Fortsetzungslink

Beide Werte lassen sich über Umgebungsvariablen konfigurieren.

### 4. Einen Evaluationsbericht erzeugen

Nach Abschluss des Interviews erstellt DARA ein lesbares Transkript und übergibt es an einen zweiten Modell-Prompt zur Qualitäts- und Vollständigkeitsbewertung. Der Bericht wird in die Oberfläche gestreamt und anschließend gespeichert.

### 5. Berichte exportieren

Erzeugte Berichte können heruntergeladen werden als:

- `PDF` über Playwright + Chromium-Rendering
- `DOCX` über `@turbodocx/html-to-docx`

## Stack

- Next.js 16
- React 19
- TypeScript
- Tailwind CSS 4
- `better-sqlite3`
- Anthropic SDK
- Unterstützung für OpenAI-kompatible Chat Completions
- Playwright für PDF-Erzeugung

## Schnellstart

### Voraussetzungen

- Node.js `20.x`
- Ein API-Schlüssel für Anthropic oder einen OpenAI-kompatiblen Endpoint

### Lokales Setup

```bash
npm install
cp .env.example .env.local
npm run dev
```

Öffne anschließend [http://localhost:3000](http://localhost:3000) im Browser.

## Umgebungsvariablen

### Anthropic

```bash
AI_PROVIDER=anthropic
ANTHROPIC_API_KEY=...
ANTHROPIC_MODEL=claude-opus-4-6
ANTHROPIC_EVALUATION_MODEL=claude-opus-4-6
```

Optional:

- `ANTHROPIC_BASE_URL` für kompatible Gateways

### OpenAI-compatible

```bash
AI_PROVIDER=openai-compatible
OPENAI_COMPATIBLE_API_KEY=...
OPENAI_COMPATIBLE_BASE_URL=https://api.openai.com/v1
OPENAI_COMPATIBLE_MODEL=gpt-5.4
OPENAI_COMPATIBLE_EVALUATION_MODEL=gpt-5.4
```

`OPENAI_COMPATIBLE_BASE_URL` akzeptiert entweder:

- eine API-Basis-URL wie `https://api.openai.com/v1`
- einen vollständigen Endpoint, der mit `/chat/completions` endet

### Anwendungs- und Sitzungseinstellungen

Wichtige nicht-modellbezogene Variablen:

- `DATABASE_PATH=./data/dara.db`
- `SESSION_EXPIRY_HOURS=6`
- `MAX_SAVES_PER_SESSION=2`
- `NEXT_PUBLIC_BASE_URL=http://localhost:3000`

## Skripte

```bash
npm run dev
npm run build
npm run start
npm run lint
```

## Abhängigkeiten Für Den Berichtsexport

Falls Playwright-Browser während der Installation nicht heruntergeladen wurden, installiere Chromium manuell:

```bash
npx playwright install chromium
```

## Projektstruktur

```text
app/         Next.js-App-Routen und API-Endpunkte
components/  UI-Komponenten für Interview und Bericht
lib/         Datenbank-, Prompt-, Transkript-, Export- und KI-Hilfsfunktionen
prompts/     System-Prompts für Interview und Evaluation
data/        Standardpfad für die SQLite-Datenbank
screenshots/ Bildmaterial für die Dokumentation
```

## Hinweise Zur Ergebnisqualität

DARA kann Teams dabei helfen, vollständigere Datensatzdokumentation zu erstellen, aber die erzeugten Artefakte müssen weiterhin menschlich überprüft werden. In der Praxis gilt:

- die Interviewqualität hängt vom konfigurierten Modell ab
- die Zuverlässigkeit des Berichts hängt vom Transkript und vom Prompt-Design ab
- sensible, regulierte oder risikoreiche Datensätze benötigen weiterhin Fachexpertise

Insbesondere bei personenbezogenen Datensätzen sollte DARA als ein Baustein in einem umfassenderen verantwortungsvollen Daten-Workflow verstanden werden.

## Referenzen

Die methodische Grundlage dieses Projekts ist insbesondere:

- T. Gebru et al., “Datasheets for Datasets,” Dec. 01, 2021, arXiv: arXiv:1803.09010. doi: 10.48550/arXiv.1803.09010. Verfügbar über [arXiv](https://arxiv.org/abs/1803.09010) und [DOI](https://doi.org/10.48550/arXiv.1803.09010).

Empfohlenes BibTeX:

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

Wenn du DARA in Forschung oder Lehre verwendest, ist es sinnvoll, sowohl dieses Repository als auch den grundlegenden Aufsatz *Datasheets for Datasets* zu zitieren.

## Lizenz

Dieses Projekt wird unter der [MIT License](./LICENSE) veröffentlicht.
