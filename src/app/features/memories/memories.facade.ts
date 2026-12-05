import { Injectable, computed, inject, signal } from '@angular/core';
import {
  CreateUserMemoryRequest,
  ExportUserMemoriesResponse,
  MemoryCategory,
  MemorySource,
  UpdateUserMemoryRequest,
  UserMemoryResponse,
} from '../../core/api/api-v1.models';
import { NotificationService } from '../../core/errors/notification.service';
import { normalizeApiError } from '../../core/errors/problem-detail';
import { MemoriesApiService } from './memories-api.service';

export const MEMORY_CATEGORY_LABELS: Record<MemoryCategory, string> = {
  PROFILE: 'Perfil',
  PREFERENCE: 'Preferências',
  STACK: 'Stack',
  PROJECT_FACT: 'Projetos',
  WORKFLOW: 'Fluxo de trabalho',
  GENERAL: 'Geral',
};

export const MEMORY_SOURCE_LABELS: Record<MemorySource, string> = {
  MANUAL: 'Manual',
  IMPORTED_CHATGPT: 'ChatGPT',
  IMPORTED_CLAUDE: 'Claude',
  IMPORTED_GEMINI: 'Gemini',
  IMPORTED_MARKDOWN: 'Markdown',
  IMPORTED_JSON: 'JSON',
  IMPORTED_TEXT: 'Texto',
};

export const PORTABLE_MEMORY_MIGRATION_PROMPT = [
  'Liste todas as memórias, preferências, perfil técnico, stack e projetos que você sabe sobre mim em Markdown limpo, sem incluir senhas ou chaves de API, organizado exatamente nestas seções:',
  '',
  '## Perfil',
  '- ...',
  '',
  '## Preferencias',
  '- ...',
  '',
  '## Stack',
  '- ...',
  '',
  '## Projetos',
  '- ...',
  '',
  '## Fluxo de Trabalho',
  '- ...',
].join('\n');

@Injectable()
export class MemoriesFacade {
  private readonly api = inject(MemoriesApiService);
  private readonly notifications = inject(NotificationService);

  private readonly itemsSignal = signal<readonly UserMemoryResponse[]>([]);
  private readonly maxAllowedSignal = signal(200);
  private readonly loadingSignal = signal(false);
  private readonly busySignal = signal(false);
  private readonly errorSignal = signal<string | null>(null);
  private readonly importSummarySignal = signal<string | null>(null);
  private readonly categoryFilterSignal = signal<MemoryCategory | 'ALL'>('ALL');
  private readonly searchQuerySignal = signal('');

  readonly items = this.itemsSignal.asReadonly();
  readonly maxAllowed = this.maxAllowedSignal.asReadonly();
  readonly loading = this.loadingSignal.asReadonly();
  readonly busy = this.busySignal.asReadonly();
  readonly error = this.errorSignal.asReadonly();
  readonly importSummary = this.importSummarySignal.asReadonly();
  readonly categoryFilter = this.categoryFilterSignal.asReadonly();
  readonly searchQuery = this.searchQuerySignal.asReadonly();

  readonly enabledCount = computed(
    () => this.itemsSignal().filter((m) => m.enabled).length,
  );

  readonly filteredItems = computed(() => {
    const filter = this.categoryFilterSignal();
    const query = this.searchQuerySignal().trim().toLowerCase();
    return this.itemsSignal().filter((item) => {
      if (filter !== 'ALL' && item.category !== filter) {
        return false;
      }
      if (query.length > 0) {
        const hay = `${item.title} ${item.content}`.toLowerCase();
        return hay.includes(query);
      }
      return true;
    });
  });

  setCategoryFilter(filter: MemoryCategory | 'ALL'): void {
    this.categoryFilterSignal.set(filter);
  }

  setSearchQuery(query: string): void {
    this.searchQuerySignal.set(query);
  }

  load(): void {
    this.loadingSignal.set(true);
    this.errorSignal.set(null);
    this.api.list().subscribe({
      next: (res) => {
        this.itemsSignal.set(res.items);
        this.maxAllowedSignal.set(res.maxAllowed);
        this.loadingSignal.set(false);
      },
      error: (err) => {
        this.loadingSignal.set(false);
        this.errorSignal.set(normalizeApiError(err).message);
      },
    });
  }

  create(request: CreateUserMemoryRequest, onSuccess?: () => void): void {
    const trimmedContent = request.content.trim();
    if (!trimmedContent) {
      this.errorSignal.set('Informe o conteúdo da memória.');
      return;
    }
    this.busySignal.set(true);
    this.errorSignal.set(null);
    this.api
      .create({
        category: request.category ?? 'GENERAL',
        title: request.title?.trim() || undefined,
        content: trimmedContent,
        enabled: request.enabled ?? true,
      })
      .subscribe({
        next: (created) => {
          this.itemsSignal.update((list) => [created, ...list]);
          this.busySignal.set(false);
          this.notifications.success('Memória salva e ativada no contexto da IA.');
          onSuccess?.();
        },
        error: (err) => {
          this.busySignal.set(false);
          this.errorSignal.set(normalizeApiError(err).message);
        },
      });
  }

  toggleEnabled(memory: UserMemoryResponse): void {
    this.update(memory.id, { enabled: !memory.enabled });
  }

  update(memoryId: string, request: UpdateUserMemoryRequest, onSuccess?: () => void): void {
    this.busySignal.set(true);
    this.errorSignal.set(null);
    this.api.update(memoryId, request).subscribe({
      next: (updated) => {
        this.itemsSignal.update((list) =>
          list.map((item) => (item.id === updated.id ? updated : item)),
        );
        this.busySignal.set(false);
        onSuccess?.();
      },
      error: (err) => {
        this.busySignal.set(false);
        this.errorSignal.set(normalizeApiError(err).message);
      },
    });
  }

  delete(memoryId: string): void {
    this.busySignal.set(true);
    this.errorSignal.set(null);
    this.api.delete(memoryId).subscribe({
      next: () => {
        this.itemsSignal.update((list) => list.filter((item) => item.id !== memoryId));
        this.busySignal.set(false);
        this.notifications.info('Memória removida da conta.');
      },
      error: (err) => {
        this.busySignal.set(false);
        this.errorSignal.set(normalizeApiError(err).message);
      },
    });
  }

  importRaw(
    source: MemorySource,
    defaultCategory: MemoryCategory,
    rawText: string,
    onSuccess?: () => void,
  ): void {
    const clean = rawText.trim();
    if (!clean) {
      this.errorSignal.set('Cole suas memórias ou selecione um arquivo .json, .md ou .txt.');
      return;
    }
    this.busySignal.set(true);
    this.errorSignal.set(null);
    this.importSummarySignal.set(null);

    this.api
      .importMemories({
        source,
        defaultCategory,
        rawText: clean,
      })
      .subscribe({
        next: (res) => {
          if (res.imported.length > 0) {
            this.itemsSignal.update((list) => [...res.imported, ...list]);
          }
          const parts = [`${res.importedCount} importada(s)`];
          if (res.skippedDuplicateCount > 0) {
            parts.push(`${res.skippedDuplicateCount} duplicada(s) ignorada(s)`);
          }
          if (res.skippedUnsafeCount > 0) {
            parts.push(`${res.skippedUnsafeCount} bloqueada(s) por segurança`);
          }
          if (res.skippedLimitCount > 0) {
            parts.push(`${res.skippedLimitCount} acima do limite da conta`);
          }
          const summary = parts.join(' · ');
          this.importSummarySignal.set(summary);
          this.busySignal.set(false);
          this.notifications.success(`Importação concluída: ${summary}.`);
          onSuccess?.();
        },
        error: (err) => {
          this.busySignal.set(false);
          this.errorSignal.set(normalizeApiError(err).message);
        },
      });
  }

  exportMemories(
    format: 'json' | 'markdown',
    onReady: (res: ExportUserMemoriesResponse) => void,
  ): void {
    this.busySignal.set(true);
    this.errorSignal.set(null);
    this.api.exportMemories(format).subscribe({
      next: (res) => {
        this.busySignal.set(false);
        onReady(res);
      },
      error: (err) => {
        this.busySignal.set(false);
        this.errorSignal.set(normalizeApiError(err).message);
      },
    });
  }
}
