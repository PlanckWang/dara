# DARA

Langues : [English](./README.md) | [简体中文](./README.zh-CN.md) | [繁體中文](./README.zh-TW.md) | [Español](./README.es.md) | [Français](./README.fr.md) | [Deutsch](./README.de.md) | [Português](./README.pt.md) | [Русский](./README.ru.md) | [العربية](./README.ar.md) | [日本語](./README.ja.md) | [한국어](./README.ko.md) | [Gàidhlig](./README.gd.md)

DARA est une application de documentation de jeux de données, orientée recherche et open source, construite avec Next.js. Elle guide les créateurs de jeux de données au moyen d'un entretien conversationnel, organise la discussion autour des sept sections de *Datasheets for Datasets* et génère un rapport d'évaluation révisable exportable en PDF ou Word.

![Page d'accueil de DARA](./screenshots/landing-current.png)

## Présentation

Au lieu de traiter la documentation des jeux de données comme un formulaire statique, DARA utilise un flux d'entretien assisté par LLM pour aider à expliciter :

- pourquoi un jeu de données a été créé
- ce qu'il contient
- comment les données ont été collectées et traitées
- les usages appropriés et inappropriés
- la manière dont le jeu de données est distribué et maintenu

L'implémentation actuelle combine :

- une interface d'entretien mêlant réponses structurées et texte libre
- la persistance des sessions dans SQLite en local
- un second passage d'évaluation qui transforme la transcription en rapport écrit
- l'export en PDF et `.docx`
- des liens limités pour sauvegarder et reprendre des sessions inachevées

## Positionnement Méthodologique

DARA s'inspire explicitement de *Datasheets for Datasets* de Timnit Gebru et de ses collègues. L'objectif n'est pas d'automatiser le jugement humain, mais de soutenir un travail de documentation réflexif au moyen d'une interface plus légère et conversationnelle.

Dans cette perspective, DARA doit être compris comme une aide à la documentation, et non comme un substitut à :

- une revue éthique
- une revue juridique
- des tests de biais et de robustesse
- une consultation interdisciplinaire
- une gouvernance continue du jeu de données

Ce point est important. Une datasheet bien rédigée, ou un rapport bien produit par DARA, ne garantit pas à elle seule qu'un jeu de données soit sûr, équitable ou approprié pour le déploiement.

## Ce Que Fait L'application

### 1. Lance un entretien guidé

Chaque session commence par une question initiale, puis se poursuit sous la forme d'un entretien IA mêlant :

- des questions structurées à choix
- des réponses libres personnalisées
- des relances étape par étape sur le cycle de vie du jeu de données

### 2. Stocke la session localement

Par défaut, DARA utilise `better-sqlite3` et écrit dans `./data/dara.db`. Les tables principales sont :

- `sessions`
- `messages`
- `reports`

### 3. Permet de sauvegarder et de reprendre

Les sessions d'entretien peuvent être sauvegardées et reprises via des liens tokenisés. La configuration par défaut autorise :

- `2` sauvegardes par session
- `6` heures de validité pour un lien de reprise

Ces deux valeurs sont configurables via des variables d'environnement.

### 4. Génère un rapport d'évaluation

Une fois l'entretien terminé, DARA construit une transcription lisible et l'envoie à un second prompt afin d'évaluer la qualité et la complétude de la documentation. Le rapport est diffusé en continu dans l'interface, puis stocké.

### 5. Exporte les rapports

Les rapports générés peuvent être téléchargés au format :

- `PDF` via Playwright + rendu Chromium
- `DOCX` via `@turbodocx/html-to-docx`

## Stack

- Next.js 16
- React 19
- TypeScript
- Tailwind CSS 4
- `better-sqlite3`
- Anthropic SDK
- prise en charge des Chat Completions compatibles OpenAI
- Playwright pour la génération de PDF

## Démarrage Rapide

### Prérequis

- Node.js `20.x`
- Une clé API Anthropic ou un endpoint compatible OpenAI

### Installation locale

```bash
npm install
cp .env.example .env.local
npm run dev
```

Ouvrez [http://localhost:3000](http://localhost:3000) dans votre navigateur.

## Configuration De L'environnement

### Anthropic

```bash
AI_PROVIDER=anthropic
ANTHROPIC_API_KEY=...
ANTHROPIC_MODEL=claude-opus-4-6
ANTHROPIC_EVALUATION_MODEL=claude-opus-4-6
```

Optionnel :

- `ANTHROPIC_BASE_URL` pour les passerelles compatibles

### OpenAI-compatible

```bash
AI_PROVIDER=openai-compatible
OPENAI_COMPATIBLE_API_KEY=...
OPENAI_COMPATIBLE_BASE_URL=https://api.openai.com/v1
OPENAI_COMPATIBLE_MODEL=gpt-5.4
OPENAI_COMPATIBLE_EVALUATION_MODEL=gpt-5.4
```

`OPENAI_COMPATIBLE_BASE_URL` accepte :

- une URL de base d'API comme `https://api.openai.com/v1`
- un endpoint complet se terminant par `/chat/completions`

### Réglages de l'application et des sessions

Variables principales hors modèle :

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

## Dépendances D'export De Rapport

Si les navigateurs Playwright n'ont pas été téléchargés lors de l'installation, installez Chromium manuellement :

```bash
npx playwright install chromium
```

## Structure Du Projet

```text
app/         Routes applicatives et API Next.js
components/  Composants d'interface pour l'entretien et le rapport
lib/         Base de données, prompts, transcription, export et utilitaires IA
prompts/     Prompts système pour l'entretien et l'évaluation
data/        Emplacement par défaut de la base SQLite
screenshots/ Ressources visuelles de la documentation
```

## Notes Sur La Qualité Des Résultats

DARA peut aider à produire une documentation de jeu de données plus complète, mais les artefacts générés nécessitent toujours une relecture humaine. En pratique :

- la qualité de l'entretien dépend du modèle configuré
- la fiabilité du rapport dépend de la transcription et de la conception des prompts
- les jeux de données sensibles, réglementés ou à haut risque exigent toujours des experts du domaine

Pour les jeux de données centrés sur des personnes, DARA doit être considéré comme une couche dans un workflow plus large de gestion responsable des données.

## Références

Le socle méthodologique principal du projet est :

- T. Gebru et al., “Datasheets for Datasets,” Dec. 01, 2021, arXiv: arXiv:1803.09010. doi: 10.48550/arXiv.1803.09010. Disponible sur [arXiv](https://arxiv.org/abs/1803.09010) et [DOI](https://doi.org/10.48550/arXiv.1803.09010).

BibTeX suggéré :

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

Si vous utilisez DARA en recherche ou en enseignement, il est pertinent de citer à la fois ce dépôt et l'article fondateur *Datasheets for Datasets*.

## Licence

Ce projet est distribué sous [MIT License](./LICENSE).
