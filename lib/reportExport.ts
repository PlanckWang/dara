import HtmlToDocx from '@turbodocx/html-to-docx';
import rehypeStringify from 'rehype-stringify';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import remarkGfm from 'remark-gfm';
import { unified } from 'unified';

export type ReportExportFormat = 'pdf' | 'docx';

const REPORT_TITLE = 'Dara Evaluation Report';
const PDF_MARGIN = {
  top: '20mm',
  right: '16mm',
  bottom: '20mm',
  left: '16mm',
} as const;

const DOCX_MARGIN = {
  top: 1134,
  right: 907,
  bottom: 1134,
  left: 907,
} as const;

const EXPORT_STYLES = `
  :root {
    color-scheme: light;
    --color-text: #1a1a1a;
    --color-text-secondary: #4b5563;
    --color-border: #e5e7eb;
    --color-surface: #f5f5f7;
    --color-surface-muted: #f9fafb;
    --color-accent: #2f00ff;
    --color-accent-muted: #2400cc;
  }

  * {
    box-sizing: border-box;
  }

  html {
    font-size: 16px;
  }

  body {
    margin: 0;
    color: var(--color-text);
    background: #ffffff;
    font-family: "Noto Sans", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Segoe UI", Arial, sans-serif;
    line-height: 1.7;
    -webkit-font-smoothing: antialiased;
  }

  main {
    max-width: 760px;
    margin: 0 auto;
  }

  h1,
  h2,
  h3,
  h4,
  h5,
  h6 {
    margin: 1.5em 0 0.65em;
    font-weight: 700;
    line-height: 1.25;
    letter-spacing: -0.02em;
    page-break-after: avoid;
  }

  h1 {
    margin-top: 0;
    font-size: 2rem;
  }

  h2 {
    font-size: 1.55rem;
  }

  h3 {
    font-size: 1.25rem;
  }

  h4,
  h5,
  h6 {
    font-size: 1rem;
  }

  p,
  ul,
  ol,
  pre,
  blockquote,
  table,
  hr {
    margin: 0 0 1rem;
  }

  ul,
  ol {
    padding-left: 1.5rem;
  }

  li + li {
    margin-top: 0.35rem;
  }

  blockquote {
    margin-left: 0;
    padding-left: 1rem;
    border-left: 4px solid var(--color-accent);
    color: var(--color-text-secondary);
    font-style: italic;
  }

  code,
  pre {
    font-family: "SFMono-Regular", Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
  }

  code {
    padding: 0.15em 0.4em;
    border-radius: 6px;
    background: var(--color-surface);
    font-size: 0.92em;
    word-break: break-word;
  }

  pre {
    overflow-x: auto;
    padding: 1rem 1.1rem;
    border: 1px solid var(--color-border);
    border-radius: 12px;
    background: var(--color-surface);
    white-space: pre-wrap;
    word-break: break-word;
  }

  pre code {
    padding: 0;
    background: transparent;
    word-break: inherit;
  }

  a {
    color: var(--color-accent-muted);
    text-decoration: underline;
  }

  strong {
    font-weight: 700;
  }

  hr {
    border: 0;
    border-top: 1px solid var(--color-border);
  }

  table {
    width: 100%;
    border-collapse: collapse;
    table-layout: fixed;
  }

  thead {
    display: table-header-group;
  }

  tr {
    break-inside: avoid;
  }

  th,
  td {
    padding: 0.7rem 0.8rem;
    border: 1px solid var(--color-border);
    text-align: left;
    vertical-align: top;
    word-break: break-word;
  }

  th {
    background: var(--color-surface-muted);
    font-weight: 700;
  }

  tbody tr:nth-child(even) td {
    background: #fcfcfd;
  }

  img {
    max-width: 100%;
    height: auto;
  }
`;

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

async function toBuffer(data: ArrayBuffer | Blob | Buffer | Uint8Array): Promise<Buffer> {
  if (Buffer.isBuffer(data)) {
    return data;
  }

  if (data instanceof Uint8Array) {
    return Buffer.from(data);
  }

  if (data instanceof ArrayBuffer) {
    return Buffer.from(new Uint8Array(data));
  }

  return Buffer.from(new Uint8Array(await data.arrayBuffer()));
}

export function parseReportExportFormat(value: string | null): ReportExportFormat | null {
  if (value === 'pdf') {
    return 'pdf';
  }

  if (value === 'docx' || value === 'word') {
    return 'docx';
  }

  return null;
}

export function getReportExportFileName(format: ReportExportFormat): string {
  return `dara-evaluation-report.${format}`;
}

export function getReportExportContentType(format: ReportExportFormat): string {
  if (format === 'pdf') {
    return 'application/pdf';
  }

  return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
}

export async function renderReportMarkdownToHtml(markdown: string): Promise<string> {
  const file = await unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkRehype)
    .use(rehypeStringify)
    .process(markdown);

  return String(file);
}

export async function buildReportHtmlDocument(markdown: string): Promise<string> {
  const reportHtml = await renderReportMarkdownToHtml(markdown);

  return [
    '<!DOCTYPE html>',
    '<html lang="en">',
    '<head>',
    '  <meta charset="utf-8" />',
    '  <meta name="viewport" content="width=device-width, initial-scale=1" />',
    `  <title>${escapeHtml(REPORT_TITLE)}</title>`,
    `  <style>${EXPORT_STYLES}</style>`,
    '</head>',
    '<body>',
    `  <main>${reportHtml}</main>`,
    '</body>',
    '</html>',
  ].join('\n');
}

export async function generateReportPdf(markdown: string): Promise<Buffer> {
  const htmlDocument = await buildReportHtmlDocument(markdown);
  const { chromium } = await import('playwright');
  const browser = await chromium.launch({ headless: true });

  try {
    const page = await browser.newPage();
    await page.setContent(htmlDocument, { waitUntil: 'domcontentloaded' });

    return await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: PDF_MARGIN,
    });
  } finally {
    await browser.close();
  }
}

export async function generateReportDocx(markdown: string): Promise<Buffer> {
  const htmlDocument = await buildReportHtmlDocument(markdown);
  const docxBuffer = await HtmlToDocx(htmlDocument, null, {
    title: REPORT_TITLE,
    creator: 'Dara',
    description: 'Dara generated evaluation report',
    margins: DOCX_MARGIN,
    font: 'Arial',
    fontSize: 22,
    decodeUnicode: true,
    table: {
      row: {
        cantSplit: true,
      },
      borderOptions: {
        size: 4,
        color: 'E5E7EB',
      },
    },
  });

  return toBuffer(docxBuffer);
}
