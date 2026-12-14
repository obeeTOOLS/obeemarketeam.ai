import type { SeoContentOutput } from '../shared/marketingTypes';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeHref(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('#')
  ) {
    return trimmed.replace(/"/g, '%22');
  }
  return '';
}

function renderInlineMarkdown(raw: string): string {
  // First escape all HTML characters to prevent any raw HTML injection
  let html = escapeHtml(raw);

  // Inline code: `code`
  html = html.replace(/`([^`]+)`/g, '<code>$1</code>');

  // Markdown links: [label](url)
  html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_match, label: string, url: string) => {
    const safeUrl = sanitizeHref(url);
    if (!safeUrl) return label;
    const isExternal = safeUrl.startsWith('http://') || safeUrl.startsWith('https://');
    const relAttr = isExternal ? ' target="_blank" rel="noopener noreferrer"' : '';
    return `<a href="${safeUrl}"${relAttr}>${label}</a>`;
  });

  // Bold + Italic: ***text***
  html = html.replace(/\*\*\*([^*]+)\*\*\*/g, '<strong><em>$1</em></strong>');
  // Bold: **text** or __text__
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/__([^_]+)__/g, '<strong>$1</strong>');
  // Italic: *text* or _text_
  html = html.replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, '$1<em>$2</em>');
  html = html.replace(/(^|[^\w])_([^_\n]+)_(?!\w)/g, '$1<em>$2</em>');

  return html;
}

function isTableDividerLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes('|')) return false;
  const cells = trimmed
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim());
  return cells.length >= 2 && cells.every((c) => /^:?-{3,}:?$/.test(c));
}

function parseTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim());
}

/**
 * Converts SEO Markdown into clean semantic HTML ready to paste into WordPress,
 * Ghost, Blogger, Webflow, or any standard CMS HTML editor.
 */
export function convertMarkdownToSemanticHtml(markdown: string): string {
  const lines = (markdown || '').replace(/\r\n/g, '\n').split('\n');
  const blocks: string[] = [];

  let i = 0;
  while (i < lines.length) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push('<hr />');
      i += 1;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith('```')) {
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1;
      blocks.push(`<pre><code>${escapeHtml(codeLines.join('\n'))}</code></pre>`);
      continue;
    }

    // Headings (# to ####)
    const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const content = headingMatch[2].replace(/\s+#+\s*$/, '').trim();
      blocks.push(`<h${level}>${renderInlineMarkdown(content)}</h${level}>`);
      i += 1;
      continue;
    }

    // Markdown Table
    if (
      trimmed.includes('|') &&
      i + 1 < lines.length &&
      isTableDividerLine(lines[i + 1])
    ) {
      const headers = parseTableRow(trimmed);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().includes('|') && lines[i].trim().length > 0) {
        rows.push(parseTableRow(lines[i]));
        i += 1;
      }
      const thead = `<thead><tr>${headers
        .map((h) => `<th>${renderInlineMarkdown(h)}</th>`)
        .join('')}</tr></thead>`;
      const tbody =
        rows.length > 0
          ? `<tbody>${rows
              .map(
                (r) =>
                  `<tr>${r.map((cell) => `<td>${renderInlineMarkdown(cell)}</td>`).join('')}</tr>`
              )
              .join('')}</tbody>`
          : '';
      blocks.push(`<table>\n${thead}\n${tbody}\n</table>`);
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i += 1;
      }
      blocks.push(
        `<blockquote><p>${quoteLines.map((l) => renderInlineMarkdown(l)).join('<br />')}</p></blockquote>`
      );
      continue;
    }

    // Unordered list
    if (/^[-*•]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*•]\s+/, ''));
        i += 1;
      }
      blocks.push(
        `<ul>\n${items.map((item) => `  <li>${renderInlineMarkdown(item)}</li>`).join('\n')}\n</ul>`
      );
      continue;
    }

    // Ordered list
    if (/^\d+[.)]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+[.)]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+[.)]\s+/, ''));
        i += 1;
      }
      blocks.push(
        `<ol>\n${items.map((item) => `  <li>${renderInlineMarkdown(item)}</li>`).join('\n')}\n</ol>`
      );
      continue;
    }

    // Regular paragraph (consume contiguous plain text lines)
    const paraLines: string[] = [];
    while (i < lines.length) {
      const current = lines[i].trim();
      if (
        !current ||
        /^#{1,4}\s+/.test(current) ||
        /^[-*•]\s+/.test(current) ||
        /^\d+[.)]\s+/.test(current) ||
        current.startsWith('>') ||
        current.startsWith('```') ||
        /^(-{3,}|\*{3,}|_{3,})$/.test(current) ||
        (current.includes('|') && i + 1 < lines.length && isTableDividerLine(lines[i + 1]))
      ) {
        break;
      }
      paraLines.push(current);
      i += 1;
    }
    if (paraLines.length > 0) {
      blocks.push(`<p>${paraLines.map((l) => renderInlineMarkdown(l)).join(' ')}</p>`);
    }
  }

  return blocks.join('\n\n');
}

interface ExtractedFaqItem {
  question: string;
  answer: string;
}

function extractFaqItemsFromMarkdown(markdown: string): ExtractedFaqItem[] {
  const lines = (markdown || '').replace(/\r\n/g, '\n').split('\n');
  let inFaqSection = false;
  const items: ExtractedFaqItem[] = [];
  let currentQuestion = '';
  let answerLines: string[] = [];

  const flush = () => {
    const q = currentQuestion.replace(/\*\*|__/g, '').trim();
    const a = answerLines
      .join(' ')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/[*_`>#]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (q && a) {
      items.push({ question: q, answer: a });
    }
    currentQuestion = '';
    answerLines = [];
  };

  for (const raw of lines) {
    const trimmed = raw.trim();
    const h2 = trimmed.match(/^##\s+(.+)$/);
    if (h2) {
      if (inFaqSection) {
        flush();
        inFaqSection = false;
      }
      if (/faq|pertanyaan\s+(?:yang\s+)?sering|frequently\s+asked/i.test(h2[1])) {
        inFaqSection = true;
      }
      continue;
    }

    if (!inFaqSection) continue;

    const h3 = trimmed.match(/^###\s+(.+)$/);
    const boldQ = !h3 ? trimmed.match(/^\*\*(?:Q\d*[:.]?\s*)?(.+\?)\*\*$/) : null;
    if (h3 || boldQ) {
      flush();
      currentQuestion = (h3?.[1] || boldQ?.[1] || '').trim();
      continue;
    }

    if (currentQuestion && trimmed) {
      answerLines.push(trimmed.replace(/^(?:A|Jawab|Jawaban)[:.]\s*/i, ''));
    }
  }
  if (inFaqSection) flush();
  return items.slice(0, 12);
}

/**
 * Builds the clean CMS-ready HTML body snippet (without <html>/<head> wrapper)
 * so it can be pasted directly into WordPress HTML/Code editor, Ghost, Blogger, or Webflow.
 */
export function buildSeoArticleBodyHtml(result: SeoContentOutput): string {
  const rawMd = (result.fullArticleMarkdown || '').trim();
  const hasH1 = /^#\s+/m.test(rawMd);
  const titleLine = result.metaTags?.titleTag?.trim()
    ? `<h1>${escapeHtml(result.metaTags.titleTag.trim())}</h1>\n\n`
    : '';

  const articleHtml = convertMarkdownToSemanticHtml(rawMd);
  return `${hasH1 ? '' : titleLine}${articleHtml}`.trim();
}

function escapeJsonLd(obj: unknown): string {
  return JSON.stringify(obj, null, 2).replace(/</g, '\\u003c');
}

/**
 * Builds a complete standalone .html file with SEO <meta>, OpenGraph tags,
 * Article + FAQPage JSON-LD structured data, and clean readable editorial styling.
 */
export function buildSeoStandaloneHtmlDocument(params: {
  result: SeoContentOutput;
  brandName: string;
  language: 'id' | 'en';
  articleUrl?: string;
}): string {
  const { result, brandName, language, articleUrl } = params;
  const title = result.metaTags?.titleTag?.trim() || result.seedKeyword || brandName;
  const description = result.metaTags?.metaDescription?.trim() || '';
  const bodyHtml = buildSeoArticleBodyHtml(result);
  const safeCanonical = articleUrl ? sanitizeHref(articleUrl) : '';

  const articleSchema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: title,
    description,
    author: {
      '@type': 'Organization',
      name: brandName,
    },
    publisher: {
      '@type': 'Organization',
      name: brandName,
    },
    inLanguage: language === 'en' ? 'en' : 'id-ID',
    ...(safeCanonical ? { mainEntityOfPage: safeCanonical } : {}),
  };

  const faqItems = extractFaqItemsFromMarkdown(result.fullArticleMarkdown || '');
  const faqSchema =
    faqItems.length > 0
      ? {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: faqItems.map((item) => ({
            '@type': 'Question',
            name: item.question,
            acceptedAnswer: {
              '@type': 'Answer',
              text: item.answer,
            },
          })),
        }
      : null;

  return `<!DOCTYPE html>
<html lang="${language === 'en' ? 'en' : 'id'}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}" />
  <meta property="og:type" content="article" />
  <meta property="og:title" content="${escapeHtml(title)}" />
  <meta property="og:description" content="${escapeHtml(description)}" />
  ${safeCanonical ? `<link rel="canonical" href="${safeCanonical}" />` : ''}
  <script type="application/ld+json">
${escapeJsonLd(articleSchema)}
  </script>
  ${
    faqSchema
      ? `<script type="application/ld+json">
${escapeJsonLd(faqSchema)}
  </script>`
      : ''
  }
  <style>
    body { font-family: Georgia, 'Times New Roman', serif; color: #1f2937; background: #faf8f5; margin: 0; padding: 32px 16px; line-height: 1.75; }
    article { max-width: 760px; margin: 0 auto; background: #ffffff; padding: 40px 36px; border: 1px solid #e5dfd5; border-radius: 12px; }
    h1, h2, h3, h4 { font-family: system-ui, -apple-system, sans-serif; color: #162a47; line-height: 1.3; margin-top: 1.6em; }
    h1 { margin-top: 0; font-size: 2rem; }
    blockquote { margin: 1.4em 0; padding: 12px 18px; border-left: 4px solid #1a7a62; background: #f5f9f7; color: #334155; }
    table { width: 100%; border-collapse: collapse; margin: 1.4em 0; font-family: system-ui, sans-serif; font-size: 0.92rem; }
    th, td { border: 1px solid #d6d3cd; padding: 10px 12px; text-align: left; }
    th { background: #f3efe9; color: #162a47; }
    hr { border: none; border-top: 1px solid #e5dfd5; margin: 2em 0; }
    a { color: #1a7a62; }
  </style>
</head>
<body>
  <article>
${bodyHtml
  .split('\n')
  .map((line) => `    ${line}`)
  .join('\n')}
  </article>
</body>
</html>
`;
}

export function downloadSeoHtmlFile(params: {
  result: SeoContentOutput;
  brandName: string;
  language: 'id' | 'en';
  articleUrl?: string;
}): string {
  const htmlDoc = buildSeoStandaloneHtmlDocument(params);
  const rawSlug =
    params.result.metaTags?.slug ||
    params.result.metaTags?.titleTag ||
    params.result.seedKeyword ||
    'artikel-seo';
  const safeFileBase =
    rawSlug
      .toLowerCase()
      .replace(/^\/+/, '')
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/-{2,}/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 64) || 'artikel-seo';
  const filename = `${safeFileBase}.html`;

  const blob = new Blob([htmlDoc], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return filename;
}
