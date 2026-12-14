export interface AdrExportInput {
  readonly conversationTitle: string;
  readonly projectName: string;
  readonly userQuestion?: string;
  readonly assistantAnswer: string;
  readonly status?: string;
  readonly dateIso?: string;
}

export interface PdfDocumentInput {
  readonly badge: string;
  readonly title: string;
  readonly metaLine: string;
  readonly markdownBody: string;
}

type PdfLine =
  | { kind: 'h1' | 'h2' | 'h3' | 'p' | 'bullet' | 'code'; text: string }
  | { kind: 'rule' | 'spacer' };

export function inferAdrTitle(input: AdrExportInput): string {
  for (const rawLine of input.assistantAnswer.split(/\r?\n/).slice(0, 6)) {
    const t = rawLine.trim();
    const heading = t.startsWith('# ') ? t.slice(2) : t.startsWith('## ') ? t.slice(3) : null;
    if (heading) {
      const clean = heading.replace(/[*`]/g, '').trim();
      if (clean.length >= 6 && clean.length <= 96) {
        return clean;
      }
    }
  }
  const base =
    input.conversationTitle.trim() && input.conversationTitle.trim() !== 'Nova conversa'
      ? input.conversationTitle.trim()
      : (input.userQuestion?.trim() || 'Decisão Arquitetural');
  const compact = base.replace(/\s+/g, ' ').slice(0, 84);
  return compact || 'Decisão Arquitetural';
}

export function buildAdrMarkdown(input: AdrExportInput): {
  readonly title: string;
  readonly filenameSlug: string;
  readonly markdown: string;
} {
  const title = inferAdrTitle(input);
  const date = (input.dateIso || new Date().toISOString()).slice(0, 10);
  const status = input.status || 'Proposto';
  const project = input.projectName.trim() || 'CreatingJ';
  const context =
    input.userQuestion?.trim().slice(0, 600) ||
    `Decisão arquitetural registrada a partir da conversa "${input.conversationTitle}".`;
  const answer = input.assistantAnswer.trim();
  const hasSections = answer.includes('## ') || answer.includes('### ');

  const lines = [
    `# ADR: ${title}`,
    '',
    `- **Status:** ${status}`,
    `- **Data:** ${date}`,
    `- **Projeto:** ${project}`,
    '',
    '## Contexto e Motivação',
    '',
    context,
    '',
    hasSections ? '## Decisão Arquitetural e Análise' : '## Decisão Arquitetural',
    '',
    answer,
  ];
  if (!hasSections) {
    lines.push(
      '',
      '## Consequências',
      '',
      '- Validar trade-offs, riscos e critérios de aceite junto ao time.'
    );
  }

  return {
    title,
    filenameSlug: slugifyFilename(`ADR-${date}-${title}`),
    markdown: `${lines.join('\n')}\n`,
  };
}

export function slugifyFilename(raw: string): string {
  const cleaned = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9_-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 64);
  return cleaned || 'creatingj-doc';
}

/**
 * Generates a self-contained, multi-page PDF 1.4 document with zero external dependencies,
 * supporting Markdown headings, lists, fenced code blocks, and Portuguese WinAnsi accents.
 */
export function buildNativePdf14Bytes(doc: PdfDocumentInput): Uint8Array {
  const blocks = parseMarkdownToPdfLines(doc.markdownBody);
  const pages: string[] = [];
  let stream: string[] = [];

  const firstTitle = wrapWords(doc.title, 58)[0] || doc.title;

  // Page 1 header banner
  stream.push(pdfFillRect(0, 756, 595, 86, [0.09, 0.12, 0.18]));
  stream.push(pdfText('F2', 8.5, 40, 822, [0.58, 0.72, 0.96], doc.badge));
  stream.push(pdfText('F2', 16, 40, 798, [1, 1, 1], firstTitle));
  stream.push(pdfText('F1', 8.5, 40, 772, [0.76, 0.8, 0.88], doc.metaLine));

  let y = 732;
  const marginX = 40;
  const minY = 54;

  const startNextPage = () => {
    pages.push(stream.join('\n'));
    stream = [
      pdfFillRect(0, 816, 595, 26, [0.95, 0.96, 0.98]),
      pdfText('F2', 8.5, 40, 825, [0.28, 0.33, 0.42], `${doc.badge} — ${firstTitle.slice(0, 62)}`),
    ];
    y = 790;
  };

  for (const item of blocks) {
    const needed =
      item.kind === 'h1'
        ? 26
        : item.kind === 'h2'
          ? 22
          : item.kind === 'h3'
            ? 18
            : item.kind === 'code'
              ? 12.5
              : item.kind === 'spacer'
                ? 8
                : 14;
    if (y - needed < minY) {
      startNextPage();
    }
    switch (item.kind) {
      case 'h1':
        y -= 6;
        stream.push(pdfText('F2', 14, marginX, y, [0.09, 0.12, 0.18], item.text));
        y -= 6;
        stream.push(pdfFillRect(marginX, y, 515, 1, [0.82, 0.85, 0.9]));
        y -= 14;
        break;
      case 'h2':
        y -= 5;
        stream.push(pdfText('F2', 11.5, marginX, y, [0.14, 0.25, 0.46], item.text));
        y -= 17;
        break;
      case 'h3':
        y -= 3;
        stream.push(pdfText('F2', 10.2, marginX, y, [0.2, 0.24, 0.32], item.text));
        y -= 15;
        break;
      case 'p':
        stream.push(pdfText('F1', 9.6, marginX, y, [0.18, 0.21, 0.27], item.text));
        y -= 13.8;
        break;
      case 'bullet':
        stream.push(pdfText('F1', 9.5, marginX + 8, y, [0.18, 0.21, 0.27], item.text));
        y -= 13.6;
        break;
      case 'code':
        stream.push(pdfFillRect(marginX, y - 3, 515, 12.5, [0.95, 0.96, 0.98]));
        stream.push(pdfText('F3', 8.2, marginX + 6, y, [0.16, 0.2, 0.28], item.text));
        y -= 12.5;
        break;
      case 'rule':
        stream.push(pdfFillRect(marginX, y, 515, 0.8, [0.84, 0.87, 0.91]));
        y -= 12;
        break;
      case 'spacer':
        y -= 6.5;
        break;
    }
  }
  pages.push(stream.join('\n'));

  const totalPages = pages.length;
  const stampedPages = pages.map((p, idx) => {
    const footer = [
      pdfFillRect(40, 36, 515, 0.6, [0.86, 0.89, 0.93]),
      pdfText(
        'F1',
        8.2,
        40,
        23,
        [0.46, 0.5, 0.57],
        `Gerado nativamente pelo CreatingJ — Página ${idx + 1} de ${totalPages}`
      ),
    ].join('\n');
    return `${p}\n${footer}`;
  });

  return assemblePdf14(stampedPages);
}

export function downloadTextFile(filename: string, content: string, mimeType = 'text/markdown;charset=utf-8'): void {
  const blob = new Blob([content], { type: mimeType });
  triggerBlobDownload(filename, blob);
}

export function downloadBinaryFile(filename: string, bytes: Uint8Array, mimeType = 'application/pdf'): void {
  const copy = new Uint8Array(bytes.length);
  copy.set(bytes);
  const blob = new Blob([copy], { type: mimeType });
  triggerBlobDownload(filename, blob);
}

function triggerBlobDownload(filename: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function parseMarkdownToPdfLines(md: string): PdfLine[] {
  const out: PdfLine[] = [];
  let inCode = false;
  for (const raw of md.split(/\r?\n/)) {
    const trimmed = raw.trim();
    if (trimmed.startsWith('```')) {
      inCode = !inCode;
      out.push({ kind: 'spacer' });
      continue;
    }
    if (inCode) {
      for (const w of wrapFixed(raw, 86)) {
        out.push({ kind: 'code', text: w });
      }
      continue;
    }
    if (!trimmed) {
      out.push({ kind: 'spacer' });
      continue;
    }
    if (trimmed === '---' || trimmed === '***' || trimmed === '___') {
      out.push({ kind: 'rule' });
      continue;
    }
    if (trimmed.startsWith('### ')) {
      for (const w of wrapWords(stripInline(trimmed.slice(4)), 78)) {
        out.push({ kind: 'h3', text: w });
      }
    } else if (trimmed.startsWith('## ')) {
      for (const w of wrapWords(stripInline(trimmed.slice(3)), 72)) {
        out.push({ kind: 'h2', text: w });
      }
    } else if (trimmed.startsWith('# ')) {
      for (const w of wrapWords(stripInline(trimmed.slice(2)), 62)) {
        out.push({ kind: 'h1', text: w });
      }
    } else if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      const wrapped = wrapWords(stripInline(trimmed.slice(2)), 84);
      wrapped.forEach((w, idx) =>
        out.push({ kind: 'bullet', text: idx === 0 ? `• ${w}` : `  ${w}` })
      );
    } else {
      for (const w of wrapWords(stripInline(trimmed), 90)) {
        out.push({ kind: 'p', text: w });
      }
    }
  }
  return out;
}

function stripInline(text: string): string {
  return text.replace(/\*\*/g, '').replace(/__/g, '').replace(/`/g, '');
}

function wrapWords(input: string, maxChars: number): string[] {
  const lines: string[] = [];
  let cur = '';
  for (const word of input.split(/\s+/).filter(Boolean)) {
    if (!cur) {
      cur = word;
    } else if (cur.length + 1 + word.length <= maxChars) {
      cur = `${cur} ${word}`;
    } else {
      lines.push(cur);
      cur = word;
    }
  }
  if (cur) {
    lines.push(cur);
  }
  return lines.length > 0 ? lines : [''];
}

function wrapFixed(input: string, maxChars: number): string[] {
  const expanded = input.replace(/\t/g, '  ');
  if (!expanded) {
    return [''];
  }
  const out: string[] = [];
  for (let i = 0; i < expanded.length; i += maxChars) {
    out.push(expanded.slice(i, i + maxChars));
  }
  return out;
}

function pdfFillRect(
  x: number,
  y: number,
  w: number,
  h: number,
  rgb: readonly [number, number, number]
): string {
  return `q ${rgb[0].toFixed(3)} ${rgb[1].toFixed(3)} ${rgb[2].toFixed(3)} rg ${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f Q`;
}

function pdfText(
  font: 'F1' | 'F2' | 'F3',
  size: number,
  x: number,
  y: number,
  rgb: readonly [number, number, number],
  text: string
): string {
  return `q BT /${font} ${size.toFixed(1)} Tf ${rgb[0].toFixed(3)} ${rgb[1].toFixed(3)} ${rgb[2].toFixed(3)} rg 1 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)} Tm (${escapeWinAnsi(text)}) Tj ET Q`;
}

function escapeWinAnsi(text: string): string {
  let out = '';
  for (const ch of text) {
    let code: number;
    if (ch === '—' || ch === '–') {
      code = 0x96;
    } else if (ch === '•' || ch === '·') {
      code = 0x95;
    } else if (ch === '“' || ch === '”') {
      code = 0x22;
    } else if (ch === '‘' || ch === '’') {
      code = 0x27;
    } else if (ch === '→') {
      code = 0x3e;
    } else {
      const cp = ch.charCodeAt(0);
      code = cp >= 32 && cp <= 255 ? cp : 0x20;
    }
    if (code === 0x28 || code === 0x29 || code === 0x5c) {
      out += '\\';
    }
    out += String.fromCharCode(code);
  }
  return out;
}

function assemblePdf14(pageStreams: readonly string[]): Uint8Array {
  const objects: string[] = [];
  const addObj = (body: string): number => {
    objects.push(body);
    return objects.length;
  };

  const catalogId = addObj('');
  const pagesId = addObj('');
  const f1 = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  const f2 = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
  const f3 = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>');

  const pageIds: number[] = [];
  for (const s of pageStreams) {
    const contentId = addObj(`<< /Length ${s.length} >>\nstream\n${s}\nendstream`);
    const pageId = addObj(
      `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 ${f1} 0 R /F2 ${f2} 0 R /F3 ${f3} 0 R >> >> /Contents ${contentId} 0 R >>`
    );
    pageIds.push(pageId);
  }

  objects[catalogId - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
  objects[pagesId - 1] = `<< /Type /Pages /Kids [ ${pageIds.map((id) => `${id} 0 R`).join(' ')} ] /Count ${pageIds.length} >>`;

  const chunks: string[] = ['%PDF-1.4\n'];
  let offset = chunks[0].length;
  const offsets: number[] = [0];

  objects.forEach((body, idx) => {
    offsets.push(offset);
    const block = `${idx + 1} 0 obj\n${body}\nendobj\n`;
    chunks.push(block);
    offset += block.length;
  });

  const xrefPos = offset;
  let trailer = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i++) {
    trailer += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  trailer += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;
  chunks.push(trailer);

  const full = chunks.join('');
  const bytes = new Uint8Array(full.length);
  for (let i = 0; i < full.length; i++) {
    bytes[i] = full.charCodeAt(i) & 0xff;
  }
  return bytes;
}
