import { describe, expect, it } from 'vitest';
import { buildAdrMarkdown, buildNativePdf14Bytes, slugifyFilename } from './adr-exporter';

describe('adr-exporter', () => {
  it('formats standard MADR markdown and slug from an Architect response', () => {
    const res = buildAdrMarkdown({
      conversationTitle: 'Arquitetura de Pagamentos',
      projectName: 'CreatingJ',
      userQuestion: 'Devemos usar Outbox Pattern para eventos de cobrança?',
      assistantAnswer: '## Adotar Transactional Outbox\n\nGarante entrega pelo menos uma vez.',
      dateIso: '2026-12-14T18:00:00Z',
    });

    expect(res.title).toBe('Adotar Transactional Outbox');
    expect(res.filenameSlug).toBe('ADR-2026-12-14-Adotar-Transactional-Outbox');
    expect(res.markdown).toContain('# ADR: Adotar Transactional Outbox');
    expect(res.markdown).toContain('- **Projeto:** CreatingJ');
    expect(res.markdown).toContain('Outbox Pattern');
  });

  it('generates a valid multi-page native PDF 1.4 binary with Portuguese characters', () => {
    const longBody = Array.from(
      { length: 50 },
      (_, i) => `- Decisão #${i + 1}: Manter regras de negócio isoladas e testáveis na aplicação.`
    ).join('\n');

    const bytes = buildNativePdf14Bytes({
      badge: 'ARCHITECTURE DECISION RECORD',
      title: 'ADR: Arquitetura Hexagonal',
      metaLine: 'Projeto: CreatingJ | Data: 2026-12-14',
      markdownBody: `## Contexto\n\n${longBody}\n\n\`\`\`ts\nexport const ok = true;\n\`\`\``,
    });

    const decoded = Array.from(bytes, (b) => String.fromCharCode(b)).join('');
    expect(decoded.startsWith('%PDF-1.4')).toBe(true);
    expect(decoded).toContain('/Count 2');
    expect(decoded).toContain('%%EOF');
  });

  it('normalizes filenames safely', () => {
    expect(slugifyFilename('Decisão Arquitetural: Auth & RBAC!')).toBe('Decisao-Arquitetural-Auth-RBAC');
  });
});
