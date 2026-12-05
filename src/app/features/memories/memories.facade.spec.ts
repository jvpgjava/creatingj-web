import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { MemoriesFacade, PORTABLE_MEMORY_MIGRATION_PROMPT } from './memories.facade';

describe('MemoriesFacade', () => {
  let facade: MemoriesFacade;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [MemoriesFacade, provideHttpClient(), provideHttpClientTesting()],
    });
    facade = TestBed.inject(MemoriesFacade);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('loads, imports portable memories, toggles active state, and deletes', () => {
    expect(PORTABLE_MEMORY_MIGRATION_PROMPT).toContain('## Stack');

    facade.load();
    httpMock.expectOne('/api/v1/memories').flush({
      items: [],
      enabledCount: 0,
      maxAllowed: 200,
    });
    expect(facade.items().length).toBe(0);

    facade.importRaw('IMPORTED_CHATGPT', 'STACK', '- Java 25 e Angular 21');
    const importReq = httpMock.expectOne('/api/v1/memories/import');
    expect(importReq.request.method).toBe('POST');
    expect(importReq.request.body.source).toBe('IMPORTED_CHATGPT');
    importReq.flush({
      importedCount: 1,
      skippedDuplicateCount: 1,
      skippedUnsafeCount: 0,
      skippedLimitCount: 0,
      imported: [
        {
          id: 'm1',
          category: 'STACK',
          title: 'Java 25 e Angular 21',
          content: 'Java 25 e Angular 21',
          source: 'IMPORTED_CHATGPT',
          enabled: true,
          createdAt: '2026-12-05T00:00:00Z',
          updatedAt: '2026-12-05T00:00:00Z',
        },
      ],
    });

    expect(facade.items().length).toBe(1);
    expect(facade.enabledCount()).toBe(1);
    expect(facade.importSummary()).toContain('1 importada(s)');

    facade.toggleEnabled(facade.items()[0]);
    const patchReq = httpMock.expectOne('/api/v1/memories/m1');
    expect(patchReq.request.method).toBe('PATCH');
    expect(patchReq.request.body).toEqual({ enabled: false });
    patchReq.flush({
      ...facade.items()[0],
      enabled: false,
    });
    expect(facade.enabledCount()).toBe(0);

    facade.delete('m1');
    const delReq = httpMock.expectOne('/api/v1/memories/m1');
    expect(delReq.request.method).toBe('DELETE');
    delReq.flush(null);
    expect(facade.items().length).toBe(0);
  });

  it('exports memories in json and markdown formats', () => {
    let exportedCount = 0;
    facade.exportMemories('markdown', (res) => {
      exportedCount = res.count;
    });

    const req = httpMock.expectOne('/api/v1/memories/export?format=markdown');
    expect(req.request.method).toBe('GET');
    req.flush({
      format: 'markdown',
      exportedAt: '2026-12-05T00:00:00Z',
      count: 2,
      markdown: '# Memorias Portaveis',
      memories: [],
    });

    expect(exportedCount).toBe(2);
  });
});
