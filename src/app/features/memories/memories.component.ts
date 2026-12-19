import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  ExportUserMemoriesResponse,
  MemoryCategory,
  MemorySource,
  UserMemoryResponse,
} from '../../core/api/api-v1.models';
import { NotificationService } from '../../core/errors/notification.service';
import { IconComponent } from '../../shared/ui/icon.component';
import {
  MEMORY_CATEGORY_LABELS,
  MEMORY_SOURCE_LABELS,
  MemoriesFacade,
  PORTABLE_MEMORY_MIGRATION_PROMPT,
} from './memories.facade';

@Component({
  selector: 'app-memories',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [MemoriesFacade],
  imports: [FormsModule, IconComponent],
  template: `
    <div class="memories-page">
      <header class="page-header">
        <div>
          <h1>Memórias Portáveis</h1>
          <p class="cj-muted">
            Traga suas memórias do ChatGPT, Claude, Gemini, Markdown ou JSON. As memórias ativas
            entram automaticamente no contexto do Chat e do Agente em todos os seus clientes
            CreatingJ (Web, VS Code, JetBrains, Desktop, Mobile e CLI).
          </p>
        </div>

        <div class="header-actions">
          <button
            type="button"
            class="cj-btn"
            [disabled]="facade.busy()"
            (click)="exportAs('json')"
          >
            <app-icon name="download" [size]="15" />
            <span>Exportar JSON</span>
          </button>
          <button
            type="button"
            class="cj-btn"
            [disabled]="facade.busy()"
            (click)="exportAs('markdown')"
          >
            <app-icon name="download" [size]="15" />
            <span>Exportar Markdown</span>
          </button>
          <button
            type="button"
            class="cj-btn"
            [disabled]="facade.loading()"
            (click)="facade.load()"
          >
            <app-icon name="refresh" [size]="15" />
            <span>Atualizar</span>
          </button>
        </div>
      </header>

      <section class="stats-bar">
        <div class="stat-pill">
          <span class="stat-label">Ativas no contexto</span>
          <strong>{{ facade.enabledCount() }} / {{ facade.items().length }}</strong>
        </div>
        <div class="stat-pill">
          <span class="stat-label">Capacidade da conta</span>
          <strong>{{ facade.items().length }} / {{ facade.maxAllowed() }}</strong>
        </div>
        <div class="stat-pill">
          <app-icon name="shield" [size]="14" />
          <span class="stat-label">
            Segredos redigidos e filtro anti-prompt-injection aplicados automaticamente
          </span>
        </div>
      </section>

      @if (facade.error(); as errorMsg) {
        <div class="alert-error" role="alert">{{ errorMsg }}</div>
      }

      @if (facade.importSummary(); as summary) {
        <div class="alert-success" role="status">{{ summary }}</div>
      }

      <div class="forms-grid">
        <section class="cj-card panel">
          <div class="panel-head">
            <div>
              <h2>Portar memórias de outra IA</h2>
              <p class="cj-muted">
                Copie o prompt pronto na outra IA (ChatGPT, Claude ou Gemini) e cole a resposta
                abaixo, ou carregue um arquivo <code>.json</code>, <code>.md</code> ou
                <code>.txt</code>.
              </p>
            </div>
            <button type="button" class="cj-btn" (click)="copyMigrationPrompt()">
              <app-icon [name]="copiedPrompt() ? 'check' : 'copy'" [size]="15" />
              <span>{{ copiedPrompt() ? 'Prompt copiado' : 'Copiar prompt de migração' }}</span>
            </button>
          </div>

          <div class="field-row">
            <label class="field">
              <span>Origem</span>
              <select class="cj-input" [(ngModel)]="importSource" name="importSource">
                <option value="IMPORTED_CHATGPT">ChatGPT</option>
                <option value="IMPORTED_CLAUDE">Claude</option>
                <option value="IMPORTED_GEMINI">Gemini</option>
                <option value="IMPORTED_MARKDOWN">Markdown</option>
                <option value="IMPORTED_JSON">JSON</option>
                <option value="IMPORTED_TEXT">Texto livre</option>
              </select>
            </label>

            <label class="field">
              <span>Categoria padrão</span>
              <select class="cj-input" [(ngModel)]="importDefaultCategory" name="importDefaultCategory">
                @for (cat of categories; track cat) {
                  <option [value]="cat">{{ categoryLabel(cat) }}</option>
                }
              </select>
            </label>
          </div>

          <div class="upload-row">
            <label class="cj-btn upload-btn">
              <app-icon name="upload" [size]="15" />
              <span>Carregar arquivo (.json, .md, .txt)</span>
              <input
                type="file"
                accept=".json,.md,.txt,text/plain,text/markdown,application/json"
                class="sr-only"
                (change)="onFileSelected($event)"
              />
            </label>
            @if (selectedFileName()) {
              <span class="cj-muted file-name">{{ selectedFileName() }}</span>
            }
          </div>

          <label class="field">
            <span>Conteúdo das memórias (lista, Markdown ou JSON)</span>
            <textarea
              class="cj-input textarea-import"
              rows="7"
              [(ngModel)]="importText"
              name="importText"
              placeholder="## Stack&#10;- Uso Java 25, Spring Boot 4, Angular 21 e Rust&#10;## Preferencias&#10;- Respostas diretas em português do Brasil com foco em arquitetura limpa"
            ></textarea>
          </label>

          <div class="panel-actions">
            <button
              type="button"
              class="cj-btn cj-btn-primary"
              [disabled]="facade.busy() || !importText.trim()"
              (click)="submitImport()"
            >
              <app-icon name="upload" [size]="15" />
              <span>{{ facade.busy() ? 'Importando...' : 'Importar para contexto' }}</span>
            </button>
            @if (importText.trim()) {
              <button type="button" class="cj-btn" (click)="clearImport()">Limpar</button>
            }
          </div>
        </section>

        <section class="cj-card panel">
          <div class="panel-head">
            <div>
              <h2>Adicionar memória manual</h2>
              <p class="cj-muted">
                Salve uma preferência, convenção de código ou fato do seu dia a dia.
              </p>
            </div>
          </div>

          <label class="field">
            <span>Categoria</span>
            <select class="cj-input" [(ngModel)]="manualCategory" name="manualCategory">
              @for (cat of categories; track cat) {
                <option [value]="cat">{{ categoryLabel(cat) }}</option>
              }
            </select>
          </label>

          <label class="field">
            <span>Título curto (opcional)</span>
            <input
              type="text"
              class="cj-input"
              maxlength="140"
              [(ngModel)]="manualTitle"
              name="manualTitle"
              placeholder="Ex.: Padrão de arquitetura"
            />
          </label>

          <label class="field">
            <span>Conteúdo da memória</span>
            <textarea
              class="cj-input"
              rows="5"
              maxlength="1200"
              [(ngModel)]="manualContent"
              name="manualContent"
              placeholder="Ex.: Prefiro arquitetura hexagonal, testes automatizados com Vitest/JUnit e zero comentários desnecessários."
            ></textarea>
          </label>

          <div class="panel-actions">
            <button
              type="button"
              class="cj-btn cj-btn-primary"
              [disabled]="facade.busy() || !manualContent.trim()"
              (click)="submitManual()"
            >
              <app-icon name="plus" [size]="15" />
              <span>Salvar memória</span>
            </button>
          </div>
        </section>
      </div>

      <section class="cj-card list-panel">
        <div class="list-header">
          <h2>Minhas memórias ({{ facade.filteredItems().length }})</h2>
          <div class="list-controls">
            <div class="search-wrap">
              <app-icon name="search" [size]="15" />
              <input
                type="search"
                class="cj-input search-input"
                placeholder="Filtrar memórias..."
                [ngModel]="facade.searchQuery()"
                (ngModelChange)="facade.setSearchQuery($event)"
                name="searchQuery"
              />
            </div>
          </div>
        </div>

        <div class="filter-chips" role="tablist" aria-label="Filtrar por categoria">
          <button
            type="button"
            class="chip"
            [class.active]="facade.categoryFilter() === 'ALL'"
            (click)="facade.setCategoryFilter('ALL')"
          >
            Todas
          </button>
          @for (cat of categories; track cat) {
            <button
              type="button"
              class="chip"
              [class.active]="facade.categoryFilter() === cat"
              (click)="facade.setCategoryFilter(cat)"
            >
              {{ categoryLabel(cat) }}
            </button>
          }
        </div>

        @if (facade.loading() && facade.items().length === 0) {
          <p class="cj-muted empty-state">Carregando memórias...</p>
        } @else if (facade.filteredItems().length === 0) {
          <p class="cj-muted empty-state">
            Nenhuma memória encontrada. Importe do ChatGPT/Claude/Gemini ou adicione manualmente
            acima.
          </p>
        } @else {
          <div class="memory-list">
            @for (memory of facade.filteredItems(); track memory.id) {
              <article class="memory-item" [class.disabled]="!memory.enabled">
                @if (editingId() === memory.id) {
                  <div class="edit-box">
                    <div class="field-row">
                      <label class="field">
                        <span>Categoria</span>
                        <select class="cj-input" [(ngModel)]="editCategory" name="editCategory">
                          @for (cat of categories; track cat) {
                            <option [value]="cat">{{ categoryLabel(cat) }}</option>
                          }
                        </select>
                      </label>
                      <label class="field">
                        <span>Título</span>
                        <input type="text" class="cj-input" [(ngModel)]="editTitle" name="editTitle" />
                      </label>
                    </div>
                    <label class="field">
                      <span>Conteúdo</span>
                      <textarea class="cj-input" rows="3" [(ngModel)]="editContent" name="editContent"></textarea>
                    </label>
                    <div class="item-actions">
                      <button
                        type="button"
                        class="cj-btn cj-btn-primary btn-sm"
                        [disabled]="facade.busy()"
                        (click)="saveEdit(memory.id)"
                      >
                        Salvar
                      </button>
                      <button type="button" class="cj-btn btn-sm" (click)="cancelEdit()">
                        Cancelar
                      </button>
                    </div>
                  </div>
                } @else {
                  <div class="memory-top">
                    <div class="memory-badges">
                      <span class="badge-cat">{{ categoryLabel(memory.category) }}</span>
                      <span class="badge-src">{{ sourceLabel(memory.source) }}</span>
                      <span class="badge-state" [class.on]="memory.enabled">
                        {{ memory.enabled ? 'Ativa no contexto' : 'Pausada' }}
                      </span>
                    </div>
                    <div class="item-actions">
                      <button
                        type="button"
                        class="cj-btn btn-sm"
                        [disabled]="facade.busy()"
                        (click)="facade.toggleEnabled(memory)"
                      >
                        {{ memory.enabled ? 'Pausar' : 'Ativar' }}
                      </button>
                      <button
                        type="button"
                        class="cj-btn btn-sm"
                        [disabled]="facade.busy()"
                        (click)="startEdit(memory)"
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        class="cj-btn cj-btn-danger btn-sm"
                        [disabled]="facade.busy()"
                        (click)="facade.delete(memory.id)"
                        aria-label="Excluir memória"
                      >
                        <app-icon name="trash" [size]="14" />
                      </button>
                    </div>
                  </div>
                  <h3 class="memory-title">{{ memory.title }}</h3>
                  <p class="memory-content">{{ memory.content }}</p>
                }
              </article>
            }
          </div>
        }
      </section>
    </div>
  `,
  styles: `
    .memories-page {
      display: flex;
      flex-direction: column;
      gap: 1.25rem;
    }

    .page-header {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: flex-start;
      gap: 1rem;
    }

    .page-header h1 {
      margin: 0 0 0.35rem;
      font-size: 1.55rem;
    }

    .page-header p {
      margin: 0;
      max-width: 720px;
      font-size: 0.92rem;
    }

    .header-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
    }

    .stats-bar {
      display: flex;
      flex-wrap: wrap;
      gap: 0.75rem;
    }

    .stat-pill {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.55rem 0.9rem;
      border-radius: var(--cj-radius-sm);
      background: var(--cj-surface);
      border: 1px solid var(--cj-border);
      font-size: 0.84rem;
    }

    .stat-label {
      color: var(--cj-text-muted);
    }

    .alert-error {
      padding: 0.8rem 1rem;
      border-radius: var(--cj-radius-sm);
      background: rgba(239, 68, 68, 0.12);
      border: 1px solid rgba(239, 68, 68, 0.4);
      color: var(--cj-danger);
      font-size: 0.88rem;
    }

    .alert-success {
      padding: 0.8rem 1rem;
      border-radius: var(--cj-radius-sm);
      background: rgba(16, 185, 129, 0.12);
      border: 1px solid rgba(16, 185, 129, 0.4);
      color: var(--cj-success);
      font-size: 0.88rem;
      font-weight: 600;
    }

    .forms-grid {
      display: grid;
      grid-template-columns: 1.35fr 1fr;
      gap: 1.15rem;
    }

    .panel,
    .list-panel {
      display: flex;
      flex-direction: column;
      gap: 0.9rem;
      padding: 1.2rem;
    }

    .panel-head {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: flex-start;
      gap: 0.75rem;
    }

    .panel-head h2,
    .list-header h2 {
      margin: 0 0 0.25rem;
      font-size: 1.08rem;
    }

    .panel-head p {
      margin: 0;
      font-size: 0.84rem;
    }

    .field-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0.75rem;
    }

    .field {
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
      font-size: 0.83rem;
      font-weight: 600;
    }

    .textarea-import {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 0.83rem;
    }

    .upload-row {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 0.65rem;
    }

    .upload-btn {
      cursor: pointer;
    }

    .file-name {
      font-size: 0.82rem;
    }

    .sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip: rect(0 0 0 0);
      white-space: nowrap;
    }

    .panel-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.6rem;
    }

    .list-header {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 0.75rem;
    }

    .search-wrap {
      display: flex;
      align-items: center;
      gap: 0.45rem;
      padding: 0 0.65rem;
      border-radius: var(--cj-radius-sm);
      border: 1px solid var(--cj-border-strong);
      background: var(--cj-surface-elevated);
    }

    .search-input {
      border: none;
      background: transparent;
      min-width: 210px;
      padding: 0.45rem 0;
    }

    .search-input:focus {
      outline: none;
    }

    .filter-chips {
      display: flex;
      flex-wrap: wrap;
      gap: 0.45rem;
    }

    .chip {
      padding: 0.35rem 0.75rem;
      border-radius: 999px;
      border: 1px solid var(--cj-border);
      background: var(--cj-surface-elevated);
      color: var(--cj-text-muted);
      font-size: 0.8rem;
      font-weight: 600;
      cursor: pointer;
    }

    .chip.active {
      border-color: var(--cj-primary-border);
      background: var(--cj-primary-soft);
      color: var(--cj-primary);
    }

    .empty-state {
      margin: 1rem 0;
      text-align: center;
    }

    .memory-list {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }

    .memory-item {
      padding: 0.95rem 1rem;
      border-radius: var(--cj-radius-sm);
      border: 1px solid var(--cj-border);
      background: var(--cj-surface-elevated);
      display: flex;
      flex-direction: column;
      gap: 0.45rem;
    }

    .memory-item.disabled {
      opacity: 0.65;
    }

    .memory-top {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 0.5rem;
    }

    .memory-badges {
      display: flex;
      flex-wrap: wrap;
      gap: 0.4rem;
      align-items: center;
    }

    .badge-cat,
    .badge-src,
    .badge-state {
      font-size: 0.72rem;
      font-weight: 700;
      padding: 0.2rem 0.55rem;
      border-radius: 999px;
    }

    .badge-cat {
      background: var(--cj-primary-soft);
      border: 1px solid var(--cj-primary-border);
      color: var(--cj-primary);
    }

    .badge-src {
      background: var(--cj-surface);
      border: 1px solid var(--cj-border);
      color: var(--cj-text-muted);
    }

    .badge-state {
      background: rgba(148, 163, 184, 0.16);
      color: var(--cj-text-muted);
    }

    .badge-state.on {
      background: rgba(16, 185, 129, 0.15);
      color: var(--cj-success);
    }

    .memory-title {
      margin: 0;
      font-size: 0.96rem;
      font-weight: 700;
    }

    .memory-content {
      margin: 0;
      font-size: 0.88rem;
      line-height: 1.5;
      color: var(--cj-text-muted);
      white-space: pre-wrap;
      word-break: break-word;
    }

    .item-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.4rem;
    }

    .btn-sm {
      min-height: 30px;
      padding: 0.25rem 0.6rem;
      font-size: 0.78rem;
    }

    .edit-box {
      display: flex;
      flex-direction: column;
      gap: 0.65rem;
    }

    @media (max-width: 960px) {
      .forms-grid {
        grid-template-columns: 1fr;
      }

      .field-row {
        grid-template-columns: 1fr;
      }
    }
  `,
})
export class MemoriesComponent implements OnInit {
  protected readonly facade = inject(MemoriesFacade);
  private readonly notifications = inject(NotificationService);

  protected readonly categories: readonly MemoryCategory[] = [
    'PROFILE',
    'PREFERENCE',
    'STACK',
    'PROJECT_FACT',
    'WORKFLOW',
    'GENERAL',
  ];

  protected importSource: MemorySource = 'IMPORTED_CHATGPT';
  protected importDefaultCategory: MemoryCategory = 'GENERAL';
  protected importText = '';
  protected readonly selectedFileName = signal<string | null>(null);
  protected readonly copiedPrompt = signal(false);

  protected manualCategory: MemoryCategory = 'PREFERENCE';
  protected manualTitle = '';
  protected manualContent = '';

  protected readonly editingId = signal<string | null>(null);
  protected editCategory: MemoryCategory = 'GENERAL';
  protected editTitle = '';
  protected editContent = '';

  ngOnInit(): void {
    this.facade.load();
  }

  protected categoryLabel(category: MemoryCategory): string {
    return MEMORY_CATEGORY_LABELS[category] ?? category;
  }

  protected sourceLabel(source: MemorySource): string {
    return MEMORY_SOURCE_LABELS[source] ?? source;
  }

  protected async copyMigrationPrompt(): Promise<void> {
    try {
      await navigator.clipboard.writeText(PORTABLE_MEMORY_MIGRATION_PROMPT);
      this.copiedPrompt.set(true);
      this.notifications.success('Prompt de migração copiado! Cole no ChatGPT, Claude ou Gemini.');
      setTimeout(() => this.copiedPrompt.set(false), 3000);
    } catch {
      this.notifications.info('Não foi possível acessar a área de transferência automaticamente.');
    }
  }

  protected onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement | null;
    const file = input?.files?.[0];
    if (!file) {
      return;
    }
    this.selectedFileName.set(file.name);
    const lower = file.name.toLowerCase();
    if (lower.endsWith('.json')) {
      this.importSource = 'IMPORTED_JSON';
    } else if (lower.endsWith('.md')) {
      this.importSource = 'IMPORTED_MARKDOWN';
    }
    const reader = new FileReader();
    reader.onload = () => {
      this.importText = typeof reader.result === 'string' ? reader.result : '';
    };
    reader.readAsText(file, 'utf-8');
  }

  protected submitImport(): void {
    this.facade.importRaw(this.importSource, this.importDefaultCategory, this.importText, () => {
      this.importText = '';
      this.selectedFileName.set(null);
    });
  }

  protected clearImport(): void {
    this.importText = '';
    this.selectedFileName.set(null);
  }

  protected submitManual(): void {
    this.facade.create(
      {
        category: this.manualCategory,
        title: this.manualTitle,
        content: this.manualContent,
        enabled: true,
      },
      () => {
        this.manualTitle = '';
        this.manualContent = '';
      },
    );
  }

  protected startEdit(memory: UserMemoryResponse): void {
    this.editingId.set(memory.id);
    this.editCategory = memory.category;
    this.editTitle = memory.title;
    this.editContent = memory.content;
  }

  protected cancelEdit(): void {
    this.editingId.set(null);
  }

  protected saveEdit(memoryId: string): void {
    this.facade.update(
      memoryId,
      {
        category: this.editCategory,
        title: this.editTitle,
        content: this.editContent,
      },
      () => {
        this.editingId.set(null);
        this.notifications.success('Memória atualizada.');
      },
    );
  }

  protected exportAs(format: 'json' | 'markdown'): void {
    this.facade.exportMemories(format, (res) => this.triggerDownload(format, res));
  }

  private triggerDownload(format: 'json' | 'markdown', data: ExportUserMemoriesResponse): void {
    const isMd = format === 'markdown';
    const content = isMd
      ? data.markdown
      : JSON.stringify(
          {
            exportedAt: data.exportedAt,
            count: data.count,
            memories: data.memories.map((m) => ({
              category: m.category,
              title: m.title,
              content: m.content,
              enabled: m.enabled,
            })),
          },
          null,
          2,
        );
    const blob = new Blob([content], {
      type: isMd ? 'text/markdown;charset=utf-8' : 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = isMd ? 'creatingj-memories.md' : 'creatingj-memories.json';
    link.click();
    URL.revokeObjectURL(url);
    this.notifications.success(
      `Exportado ${data.count} memória(s) em ${isMd ? 'Markdown' : 'JSON'}.`,
    );
  }
}
