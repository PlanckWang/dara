# DARA

Idiomas: [English](./README.md) | [简体中文](./README.zh-CN.md) | [繁體中文](./README.zh-TW.md) | [Español](./README.es.md) | [Français](./README.fr.md) | [Deutsch](./README.de.md) | [Português](./README.pt.md) | [Русский](./README.ru.md) | [العربية](./README.ar.md) | [日本語](./README.ja.md) | [한국어](./README.ko.md) | [Gàidhlig](./README.gd.md)

DARA es una aplicación de documentación de conjuntos de datos orientada a investigación y código abierto, construida con Next.js. Guía a quienes crean datasets mediante una entrevista conversacional, organiza la discusión según las siete secciones de *Datasheets for Datasets* y genera un informe de evaluación revisable que puede exportarse como PDF o Word.

![Página principal de DARA](./screenshots/landing-current.png)

## Resumen

En lugar de tratar la documentación de datasets como un formulario estático, DARA usa un flujo de entrevista asistido por LLM para ayudar a explicar:

- por qué se creó un dataset
- qué contiene el dataset
- cómo se recopilaron y procesaron los datos
- para qué usos debería y no debería emplearse
- cómo se distribuye y mantiene el dataset

La implementación actual combina:

- una interfaz de entrevista con respuestas estructuradas y de texto libre
- persistencia de sesiones en SQLite local
- una segunda pasada de evaluación que convierte la transcripción en un informe escrito
- exportación en PDF y `.docx`
- enlaces limitados para guardar y reanudar sesiones incompletas

## Posicionamiento Metodológico

DARA está inspirado explícitamente en *Datasheets for Datasets* de Timnit Gebru y colegas. El objetivo no es automatizar el juicio humano, sino apoyar un trabajo de documentación reflexivo mediante una interfaz más ligera y conversacional.

En ese sentido, DARA debe entenderse como una ayuda para documentar, no como un sustituto de:

- revisión ética
- revisión legal
- pruebas de sesgo y robustez
- consulta interdisciplinaria
- gobernanza continua del dataset

Esto importa. Una datasheet bien escrita, o un informe bien redactado por DARA, no garantiza por sí mismo que un dataset sea seguro, justo o adecuado para despliegue.

## Qué Hace La Aplicación

### 1. Inicia una entrevista guiada

Cada sesión comienza con una pregunta inicial y continúa con una entrevista de IA que mezcla:

- preguntas estructuradas de selección
- respuestas personalizadas en texto libre
- seguimientos por etapas a lo largo del ciclo de vida del dataset

### 2. Guarda la sesión localmente

Por defecto, DARA usa `better-sqlite3` y escribe en `./data/dara.db`. Almacena:

- `sessions`
- `messages`
- `reports`

### 3. Permite guardar y reanudar

Las sesiones pueden guardarse y reanudarse mediante enlaces tokenizados. La configuración por defecto permite:

- `2` guardados por sesión
- `6` horas de validez para el enlace de reanudación

Ambos valores son configurables mediante variables de entorno.

### 4. Genera un informe de evaluación

Cuando termina la entrevista, DARA construye una transcripción visible y la envía a un segundo prompt para evaluar calidad y completitud. El informe se transmite en la interfaz y luego se almacena para consultas posteriores.

### 5. Exporta informes

Los informes generados pueden descargarse como:

- `PDF` mediante Playwright + renderizado con Chromium
- `DOCX` mediante `@turbodocx/html-to-docx`

## Stack

- Next.js 16
- React 19
- TypeScript
- Tailwind CSS 4
- `better-sqlite3`
- Anthropic SDK
- soporte para Chat Completions compatibles con OpenAI
- Playwright para generación de PDF

## Inicio Rápido

### Requisitos previos

- Node.js `20.x`
- Una API key de Anthropic o de un endpoint compatible con OpenAI

### Configuración local

```bash
npm install
cp .env.example .env.local
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000) en tu navegador.

## Configuración De Entorno

### Anthropic

```bash
AI_PROVIDER=anthropic
ANTHROPIC_API_KEY=...
ANTHROPIC_MODEL=claude-opus-4-6
ANTHROPIC_EVALUATION_MODEL=claude-opus-4-6
```

Opcional:

- `ANTHROPIC_BASE_URL` para gateways compatibles

### OpenAI-compatible

```bash
AI_PROVIDER=openai-compatible
OPENAI_COMPATIBLE_API_KEY=...
OPENAI_COMPATIBLE_BASE_URL=https://api.openai.com/v1
OPENAI_COMPATIBLE_MODEL=gpt-5.4
OPENAI_COMPATIBLE_EVALUATION_MODEL=gpt-5.4
```

`OPENAI_COMPATIBLE_BASE_URL` acepta:

- una URL base de API como `https://api.openai.com/v1`
- un endpoint completo terminado en `/chat/completions`

### Ajustes de aplicación y sesión

Variables no relacionadas con el modelo:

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

## Dependencias Para Exportación De Informes

Si Playwright omitió la descarga de navegadores durante la instalación, instala Chromium manualmente:

```bash
npx playwright install chromium
```

## Estructura Del Proyecto

```text
app/         Rutas de la aplicación y API de Next.js
components/  Componentes de interfaz para entrevista e informes
lib/         Base de datos, prompts, transcripción, exportación y utilidades de IA
prompts/     Prompts del sistema para entrevista y evaluación
data/        Ubicación por defecto de la base de datos SQLite
screenshots/ Recursos visuales de la documentación
```

## Notas Sobre La Calidad Del Resultado

DARA puede ayudar a producir documentación de datasets más completa, pero los artefactos generados siguen requiriendo revisión humana. En la práctica:

- la calidad de la entrevista depende del modelo configurado
- la fiabilidad del informe depende de la transcripción y del diseño del prompt
- los datasets sensibles, regulados o de alto riesgo siguen requiriendo especialistas del dominio

Para datasets centrados en personas, DARA debe entenderse como una capa dentro de un flujo más amplio de trabajo responsable con datos.

## Referencias

La base metodológica principal de este proyecto es:

- T. Gebru et al., “Datasheets for Datasets,” Dec. 01, 2021, arXiv: arXiv:1803.09010. doi: 10.48550/arXiv.1803.09010. Disponible en [arXiv](https://arxiv.org/abs/1803.09010) y [DOI](https://doi.org/10.48550/arXiv.1803.09010).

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

Si usas DARA en investigación o docencia, conviene citar tanto este repositorio como el artículo fundacional *Datasheets for Datasets*.

## Licencia

Este proyecto se publica bajo la [MIT License](./LICENSE).
