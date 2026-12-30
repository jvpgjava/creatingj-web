import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AssistantMode } from '../../core/api/api-v1.models';
import { IconComponent } from '../../shared/ui/icon.component';
import { StatusBadgeComponent } from '../../shared/ui/status-badge.component';
import {
  buildAdrMarkdown,
  buildNativePdf14Bytes,
  downloadBinaryFile,
  downloadTextFile,
  slugifyFilename,
} from './adr-exporter';
import { ConversationsFacade } from './conversations.facade';
import { ROUTING_PREFERENCES } from './routing-preference';
import { SafeMarkdownComponent } from './safe-markdown.component';

@Component({
  selector: 'app-chat',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [ConversationsFacade],
  imports: [FormsModule, SafeMarkdownComponent, StatusBadgeComponent, IconComponent],
  template: `
    <div class="chat-shell">
      <aside class="history-pane" [class.mobile-open]="mobileListOpen()">
        <div class="history-head">
          <span class="history-title">Conversas</span>
          <button type="button" class="cj-btn cj-btn-primary btn-xs" (click)="newChat()">
            <app-icon name="plus" [size]="12" />
            <span>Nova</span>
          </button>
        </div>

        <div class="history-list">
          @if (facade.loadingList()) {
            <p class="cj-muted pad">Sincronizando...</p>
          } @else if (facade.conversations().length === 0) {
            <p class="cj-muted pad">Suas conversas sincronizam automaticamente entre Web, Studio e Mobile.</p>
          } @else {
            @for (conv of facade.conversations(); track conv.id) {
              <button
                type="button"
                class="history-item"
                [class.active]="facade.activeConversation()?.id === conv.id"
                (click)="openConversation(conv.id)"
              >
                <span class="history-item-title">{{ conv.title }}</span>
              </button>
            }
          }
        </div>
      </aside>

      <section class="conversation-stage">
        <header class="stage-bar">
          <button
            type="button"
            class="cj-btn btn-xs mobile-toggle"
            (click)="mobileListOpen.set(!mobileListOpen())"
          >
            <app-icon name="menu" [size]="13" />
            <span>Histórico</span>
          </button>

          <div class="stage-heading">
            {{ facade.activeConversation()?.title || 'Nova conversa' }}
          </div>

          <div class="stage-controls">
            <select
              class="cj-select project-picker"
              aria-label="Projeto ativo para RAG e Regras"
              [ngModel]="facade.selectedProjectId() || ''"
              (ngModelChange)="facade.setSelectedProjectId($event)"
            >
              <option value="">Sem projeto (geral)</option>
              @for (p of facade.projects(); track p.id) {
                <option [value]="p.id">{{ p.name }}</option>
              }
            </select>

            @if (facade.state() === 'streaming' || facade.state() === 'sending') {
              <span class="cj-text-shimmer stream-pill">Pensando...</span>
            } @else if (facade.state() === 'cancelled') {
              <app-status-badge label="Cancelado" tone="warning" />
            } @else if (facade.state() === 'failed') {
              <app-status-badge label="Erro" tone="danger" />
            }
          </div>
        </header>

        <div class="thread-scroll">
          <div class="thread-column">
            @if (facade.loadingHistory()) {
              <div class="cj-muted center-note">Carregando histórico sincronizado...</div>
            } @else if (facade.messages().length === 0 && !facade.streamingText()) {
              <div class="welcome-block">
                <div class="welcome-mark">
                  <img src="assets/creatingj-mascot.png" alt="CreatingJ" width="34" height="34" />
                </div>
                <h1>Como posso ajudar hoje?</h1>
                <p class="cj-muted">
                  Conectado às suas Memórias Portáteis, Constituição do Projeto e Documentações Oficiais.
                </p>
                <div class="suggestion-grid">
                  @for (prompt of quickPrompts; track prompt) {
                    <button type="button" class="suggestion-chip" (click)="usePrompt(prompt)">
                      {{ prompt }}
                    </button>
                  }
                </div>
              </div>
            } @else {
              @for (msg of facade.messages(); track msg.id; let idx = $index) {
                <article class="turn" [class.turn-user]="msg.role === 'USER'">
                  @if (msg.role === 'USER') {
                    <div class="user-bubble">{{ msg.content }}</div>
                  } @else {
                    <div class="assistant-turn">
                      <div class="turn-meta-row">
                        <span class="turn-meta">CreatingJ</span>
                        <div class="turn-actions">
                          <button type="button" class="turn-btn" (click)="copyText(msg.content)">
                            Copiar
                          </button>
                          <button
                            type="button"
                            class="turn-btn"
                            [class.accent]="facade.assistantMode() === 'ARCHITECT'"
                            (click)="exportAdr(idx, 'md')"
                          >
                            ADR .md
                          </button>
                          <button
                            type="button"
                            class="turn-btn"
                            [class.accent]="facade.assistantMode() === 'ARCHITECT'"
                            (click)="exportAdr(idx, 'pdf')"
                          >
                            ADR .pdf
                          </button>
                          @if (facade.lastModelLine(); as modelLine) {
                <span class="model-line" title="Modelo e provedor da última resposta">{{ modelLine }}</span>
              }
              @if (facade.assistantMode() === 'EDU') {
                            <button type="button" class="turn-btn accent" (click)="exportOnboarding(msg.content, 'md')">
                              Guia .md
                            </button>
                            <button type="button" class="turn-btn accent" (click)="exportOnboarding(msg.content, 'pdf')">
                              Guia .pdf
                            </button>
                          }
                        </div>
                      </div>
                      <app-safe-markdown [content]="msg.content" />
                    </div>
                  }
                </article>
              }

              @if (facade.streamingText()) {
                <article class="turn">
                  <div class="assistant-turn">
                    <div class="turn-meta cj-text-shimmer">
                      CreatingJ · respondendo...
                      @if (facade.lastModelLine(); as modelLine) {
                        <span class="model-line">· {{ modelLine }}</span>
                      }
                    </div>
                    <app-safe-markdown [content]="facade.streamingText()" />
                  </div>
                </article>
              }

              @if (facade.learnableChip(); as chip) {
                <div class="learn-bar">
                  <button
                    type="button"
                    class="learn-chip"
                    [disabled]="facade.savingChip()"
                    (click)="facade.saveLearnableChip()"
                  >
                    + {{ chip.label }}
                  </button>
                  <button
                    type="button"
                    class="learn-dismiss"
                    aria-label="Dispensar sugestão"
                    (click)="facade.dismissLearnableChip()"
                  >
                    ✕
                  </button>
                </div>
              }
            }

            @if (facade.error(); as error) {
              <div class="chat-error" role="alert">{{ error }}</div>
            }
          </div>
        </div>

        <div class="composer-wrap">
          <form class="composer-box" (ngSubmit)="send()">
            <div class="mode-row">
              <div class="mode-group">
                @for (m of modes; track m.value) {
                  <button
                    type="button"
                    class="mode-pill"
                    [class.active]="facade.assistantMode() === m.value"
                    (click)="facade.setAssistantMode(m.value)"
                  >
                    {{ m.label }}
                  </button>
                }
              </div>
              <div class="mode-group" role="group" aria-label="Preferência de roteamento">
                <span class="model-label" aria-hidden="true">Roteamento</span>
                @for (option of routingPreferences; track option.value) {
                  <button
                    type="button"
                    class="mode-pill"
                    [class.active]="facade.routingPreference() === option.value"
                    [attr.aria-pressed]="facade.routingPreference() === option.value"
                    [title]="option.hint"
                    (click)="facade.setRoutingPreference(option.value)"
                  >
                    {{ option.label }}
                  </button>
                }
              </div>
              @if (facade.assistantMode() === 'EDU') {
                <button
                  type="button"
                  class="mode-pill onboarding-trigger"
                  [disabled]="facade.state() === 'sending' || facade.state() === 'streaming'"
                  (click)="generateEduOnboardingGuide()"
                >
                  Gerar Guia de Onboarding
                </button>
              }
            </div>

            <div class="input-row">
              <label for="chat-input" class="cj-sr-only">Mensagem para o CreatingJ</label>
              <textarea
                id="chat-input"
                class="composer-textarea"
                rows="2"
                name="draft"
                [(ngModel)]="draft"
                (keydown)="onKeydown($event)"
                [placeholder]="composerPlaceholder()"
                [disabled]="facade.state() === 'sending' || facade.state() === 'streaming'"
              ></textarea>

              @if (facade.state() === 'sending' || facade.state() === 'streaming') {
                <button
                  type="button"
                  class="send-circle stop"
                  aria-label="Parar resposta"
                  (click)="facade.stopGeneration(true)"
                >
                  <app-icon name="stop" [size]="13" />
                </button>
              } @else {
                <button
                  type="submit"
                  class="send-circle"
                  aria-label="Enviar mensagem"
                  [disabled]="!draft.trim()"
                >
                  <app-icon name="send" [size]="14" />
                </button>
              }
            </div>
          </form>
        </div>
      </section>
    </div>
  `,
  styles: `
    .chat-shell {
      display: grid;
      grid-template-columns: 224px minmax(0, 1fr);
      height: 100dvh;
      background: var(--cj-bg);
    }

    .history-pane {
      display: flex;
      flex-direction: column;
      border-right: 1px solid var(--cj-border);
      background: var(--cj-bg);
      min-height: 0;
    }

    .history-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      height: 50px;
      padding: 0 0.75rem;
      border-bottom: 1px solid var(--cj-border);
    }

    .history-title {
      font-size: 0.72rem;
      font-weight: 600;
      color: var(--cj-text-muted);
      text-transform: uppercase;
      letter-spacing: 0.06em;
    }

    .btn-xs {
      min-height: 26px;
      padding: 0.18rem 0.55rem;
      font-size: 0.75rem;
    }

    .history-list {
      flex: 1;
      overflow-y: auto;
      padding: 0.45rem;
      display: flex;
      flex-direction: column;
      gap: 0.12rem;
    }

    .pad {
      padding: 0.65rem;
      font-size: 0.8rem;
      margin: 0;
    }

    .history-item {
      text-align: left;
      border: none;
      background: transparent;
      color: var(--cj-text-muted);
      padding: 0.42rem 0.55rem;
      border-radius: 6px;
      cursor: pointer;
      font: inherit;
      font-size: 0.81rem;
      transition: background 0.12s ease, color 0.12s ease;
    }

    .history-item:hover {
      background: var(--cj-surface);
      color: var(--cj-text);
    }

    .history-item.active {
      background: var(--cj-surface-elevated);
      color: var(--cj-text);
      font-weight: 500;
    }

    .history-item-title {
      display: block;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .conversation-stage {
      display: flex;
      flex-direction: column;
      min-width: 0;
      min-height: 0;
      background: var(--cj-bg);
    }

    .stage-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
      height: 50px;
      padding: 0 1.25rem;
      border-bottom: 1px solid var(--cj-border);
      flex-shrink: 0;
    }

    .stage-heading {
      font-size: 0.86rem;
      font-weight: 600;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      flex: 1;
    }

    .stage-controls {
      display: flex;
      align-items: center;
      gap: 0.6rem;
      flex-shrink: 0;
    }

    .project-picker {
      width: auto;
      max-width: 210px;
      min-height: 28px;
      padding: 0.2rem 0.6rem;
      font-size: 0.78rem;
      background: var(--cj-surface);
    }

    .stream-pill {
      font-size: 0.78rem;
      font-weight: 500;
    }

    .mobile-toggle {
      display: none;
    }

    .thread-scroll {
      flex: 1;
      overflow-y: auto;
      padding: 1.75rem 1.25rem 1.25rem;
    }

    .thread-column {
      max-width: 740px;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      gap: 1.35rem;
    }

    .welcome-block {
      margin: 4.5rem auto 1rem;
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.6rem;
      max-width: 560px;
    }

    .welcome-mark {
      width: 52px;
      height: 52px;
      border-radius: 12px;
      display: grid;
      place-items: center;
      background: var(--cj-surface);
      border: 1px solid var(--cj-border-strong);
      margin-bottom: 0.25rem;
    }

    .welcome-block h1 {
      margin: 0;
      font-size: 1.45rem;
      font-weight: 600;
      letter-spacing: -0.03em;
    }

    .welcome-block p {
      margin: 0;
      font-size: 0.88rem;
    }

    .suggestion-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
      gap: 0.5rem;
      width: 100%;
      margin-top: 0.9rem;
    }

    .suggestion-chip {
      text-align: left;
      padding: 0.68rem 0.85rem;
      border-radius: 8px;
      border: 1px solid var(--cj-border);
      background: var(--cj-surface);
      color: var(--cj-text-secondary);
      font: inherit;
      font-size: 0.81rem;
      line-height: 1.4;
      cursor: pointer;
      transition: background 0.12s ease, border-color 0.12s ease, color 0.12s ease;
    }

    .suggestion-chip:hover {
      background: var(--cj-surface-elevated);
      border-color: var(--cj-border-strong);
      color: var(--cj-text);
    }

    .turn {
      display: flex;
      flex-direction: column;
    }

    .turn-user {
      align-items: flex-end;
    }

    .user-bubble {
      max-width: 82%;
      padding: 0.68rem 0.95rem;
      border-radius: 12px 12px 4px 12px;
      background: var(--cj-surface-elevated);
      border: 1px solid var(--cj-border);
      white-space: pre-wrap;
      font-size: 0.88rem;
      line-height: 1.52;
    }

    .assistant-turn {
      width: 100%;
    }

    .turn-meta-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem;
      margin-bottom: 0.35rem;
      flex-wrap: wrap;
    }

    .turn-meta {
      font-size: 0.7rem;
      font-weight: 600;
      color: var(--cj-text-muted);
      text-transform: uppercase;
      letter-spacing: 0.06em;
    }

    .model-line {
      font-size: 0.7rem;
      color: var(--cj-text-muted);
      font-family: 'JetBrains Mono', 'Cascadia Code', Consolas, monospace;
      overflow-wrap: anywhere;
    }

    .model-label {
      align-self: center;
      padding: 0 0.35rem 0 0.5rem;
      font-size: 0.68rem;
      font-weight: 600;
      color: var(--cj-text-muted);
      text-transform: uppercase;
      letter-spacing: 0.06em;
    }

    .turn-actions {
      margin-left: auto;
      display: flex;
      align-items: center;
      gap: 0.25rem;
      opacity: 0.75;
      transition: opacity 0.12s ease;
    }

    .assistant-turn:hover .turn-actions {
      opacity: 1;
    }

    .turn-btn {
      border: 1px solid var(--cj-border);
      background: transparent;
      color: var(--cj-text-muted);
      border-radius: 5px;
      padding: 0.12rem 0.42rem;
      font-family: inherit;
      font-size: 0.7rem;
      font-weight: 500;
      cursor: pointer;
      transition: background 0.12s ease, color 0.12s ease;
    }

    .turn-btn:hover {
      background: var(--cj-surface-elevated);
      color: var(--cj-text);
    }

    .turn-btn.accent {
      color: var(--cj-primary);
      border-color: var(--cj-primary-border);
      background: var(--cj-primary-soft);
    }

    .learn-bar {
      display: flex;
      align-items: center;
      gap: 0.35rem;
    }

    .learn-chip {
      border: 1px solid var(--cj-primary-border);
      background: var(--cj-primary-soft);
      color: var(--cj-primary);
      border-radius: 999px;
      padding: 0.3rem 0.8rem;
      font: inherit;
      font-size: 0.78rem;
      font-weight: 500;
      cursor: pointer;
    }

    .learn-dismiss {
      border: none;
      background: transparent;
      color: var(--cj-text-muted);
      cursor: pointer;
      padding: 0.2rem 0.35rem;
    }

    .chat-error {
      padding: 0.7rem 0.85rem;
      border-radius: var(--cj-radius-sm);
      border: 1px solid var(--cj-danger-border);
      background: var(--cj-danger-soft);
      color: var(--cj-danger);
      font-size: 0.84rem;
    }

    .composer-wrap {
      padding: 0.65rem 1.25rem 1rem;
      background: var(--cj-bg);
    }

    .composer-box {
      max-width: 740px;
      margin: 0 auto;
      border: 1px solid var(--cj-border-strong);
      border-radius: 12px;
      background: var(--cj-surface);
      box-shadow: var(--cj-specular), var(--cj-shadow-sm);
      padding: 0.55rem 0.7rem;
      display: flex;
      flex-direction: column;
      gap: 0.45rem;
      transition: border-color 0.14s ease, box-shadow 0.14s ease;
    }

    .composer-box:focus-within {
      border-color: var(--cj-primary);
      box-shadow: 0 0 0 3px var(--cj-primary-soft);
    }

    .mode-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.4rem;
      flex-wrap: wrap;
    }

    .mode-group {
      display: inline-flex;
      padding: 2px;
      border-radius: 7px;
      background: var(--cj-bg);
      border: 1px solid var(--cj-border);
      gap: 2px;
    }

    .mode-pill {
      border: none;
      background: transparent;
      color: var(--cj-text-muted);
      border-radius: 5px;
      padding: 0.2rem 0.6rem;
      font: inherit;
      font-size: 0.74rem;
      font-weight: 500;
      cursor: pointer;
      transition: background 0.12s ease, color 0.12s ease;
    }

    .mode-pill:hover {
      color: var(--cj-text);
    }

    .mode-pill.active {
      background: var(--cj-surface-elevated);
      color: var(--cj-text);
    }

    .onboarding-trigger {
      border: 1px solid var(--cj-primary-border);
      background: var(--cj-primary-soft);
      color: var(--cj-primary);
    }

    .input-row {
      display: flex;
      align-items: flex-end;
      gap: 0.5rem;
    }

    .composer-textarea {
      flex: 1;
      resize: none;
      border: none;
      background: transparent;
      color: var(--cj-text);
      font: inherit;
      font-size: 0.88rem;
      line-height: 1.5;
      padding: 0.2rem;
      outline: none;
      max-height: 160px;
    }

    .send-circle {
      width: 32px;
      height: 32px;
      border-radius: 8px;
      border: none;
      display: grid;
      place-items: center;
      cursor: pointer;
      flex-shrink: 0;
      background: var(--cj-btn-primary-bg);
      color: var(--cj-btn-primary-fg);
    }

    .send-circle:disabled {
      opacity: 0.3;
      cursor: not-allowed;
    }

    .send-circle.stop {
      background: var(--cj-danger);
      color: #ffffff;
    }

    .center-note {
      text-align: center;
      padding: 2rem;
      font-size: 0.85rem;
    }

    @media (max-width: 900px) {
      .chat-shell {
        grid-template-columns: minmax(0, 1fr);
        height: calc(100dvh - 50px);
        position: relative;
      }

      .history-pane {
        display: none;
        position: absolute;
        inset: 0 auto 0 0;
        width: 248px;
        z-index: 20;
        box-shadow: var(--cj-shadow);
      }

      .history-pane.mobile-open {
        display: flex;
      }

      .mobile-toggle {
        display: inline-flex;
      }
    }
  `,
})
export class ChatComponent implements OnInit, OnDestroy {
  protected readonly facade = inject(ConversationsFacade);
  protected readonly mobileListOpen = signal(false);
  protected draft = '';

  protected readonly modes: readonly { readonly value: AssistantMode; readonly label: string }[] = [
    { value: 'DEFAULT', label: 'Padrão' },
    { value: 'EDU', label: 'Modo EDU' },
    { value: 'ARCHITECT', label: 'Arquiteto' },
  ];

  protected readonly routingPreferences = ROUTING_PREFERENCES;

  protected readonly quickPrompts = [
    'Explique didaticamente como o produto funciona (Modo EDU)',
    'Sugira a melhor arquitetura e Design Patterns para este módulo',
    'Revise meu código aplicando Clean Code e OWASP',
    'Crie testes unitários cobrindo casos de borda e invariantes',
  ];

  ngOnInit(): void {
    this.facade.loadConversations();
  }

  ngOnDestroy(): void {
    this.facade.stopGeneration(false);
  }

  composerPlaceholder(): string {
    const mode = this.facade.assistantMode();
    if (mode === 'EDU') {
      return 'Modo EDU: pergunte sobre o produto, fluxo ou stack... (Enter envia)';
    }
    if (mode === 'ARCHITECT') {
      return 'Modo Arquiteto: peça arquitetura, Design Patterns ou Design System...';
    }
    return 'Pergunte sobre código, regras de negócio, debug ou testes... (Enter envia)';
  }

  newChat(): void {
    this.facade.startNewConversation();
    this.mobileListOpen.set(false);
  }

  openConversation(id: string): void {
    this.facade.selectConversation(id);
    this.mobileListOpen.set(false);
  }

  usePrompt(prompt: string): void {
    this.draft = prompt;
    void this.send();
  }

  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      void this.send();
    }
  }

  async send(): Promise<void> {
    const text = this.draft.trim();
    if (!text) {
      return;
    }
    this.draft = '';
    await this.facade.sendMessage(text);
  }

  copyText(content: string): void {
    void navigator.clipboard?.writeText(content);
  }

  exportAdr(messageIndex: number, format: 'md' | 'pdf'): void {
    const messages = this.facade.messages();
    const target = messages[messageIndex];
    if (!target) {
      return;
    }
    let userQuestion: string | undefined;
    for (let i = messageIndex - 1; i >= 0; i--) {
      if (messages[i].role === 'USER') {
        userQuestion = messages[i].content;
        break;
      }
    }
    const projectName = this.activeProjectName();
    const convTitle = this.facade.activeConversation()?.title || 'Decisão Arquitetural';
    const adr = buildAdrMarkdown({
      conversationTitle: convTitle,
      projectName,
      userQuestion,
      assistantAnswer: target.content,
    });
    if (format === 'md') {
      downloadTextFile(`${adr.filenameSlug}.md`, adr.markdown);
    } else {
      const date = new Date().toISOString().slice(0, 10);
      const pdfBytes = buildNativePdf14Bytes({
        badge: 'ARCHITECTURE DECISION RECORD',
        title: `ADR: ${adr.title}`,
        metaLine: `Projeto: ${projectName}  |  Status: Proposto  |  Data: ${date}`,
        markdownBody: adr.markdown,
      });
      downloadBinaryFile(`${adr.filenameSlug}.pdf`, pdfBytes);
    }
  }

  exportOnboarding(markdownContent: string, format: 'md' | 'pdf'): void {
    const projectName = this.activeProjectName();
    const slug = slugifyFilename(`ONBOARDING-${projectName}`);
    if (format === 'md') {
      downloadTextFile(`${slug}.md`, markdownContent);
    } else {
      const date = new Date().toISOString().slice(0, 10);
      const pdfBytes = buildNativePdf14Bytes({
        badge: 'GUIA DE ONBOARDING — MODO EDU',
        title: `Onboarding Técnico: ${projectName}`,
        metaLine: `Projeto: ${projectName}  |  Modo EDU CreatingJ  |  Data: ${date}`,
        markdownBody: markdownContent,
      });
      downloadBinaryFile(`${slug}.pdf`, pdfBytes);
    }
  }

  generateEduOnboardingGuide(): void {
    const projectName = this.activeProjectName();
    const prompt = [
      `Atue no MODO EDU (mentor didático para onboarding de estagiários, novos devs e time de produto) para o projeto "${projectName}".`,
      'Usando o RAG e a Constituição/Regras do Projeto ativas, gere um Guia Interativo de Onboarding contendo:',
      '1. Visão Geral & Propósito do Produto',
      '2. Arquitetura, Stack e Organização Principal',
      '3. Por Onde Começar (trilha de leitura guiada passo a passo)',
      '4. Fluxos Principais e Endpoints/Integrações Críticas',
      '5. Regras de Negócio Invioláveis (Constituição do Projeto)',
      '6. Pontos de Atenção, Armadilhas Comuns e Checklist do Primeiro Dia (+ 3 perguntas rápidas de fixação).',
    ].join('\n');
    this.facade.setAssistantMode('EDU');
    void this.facade.sendMessage(prompt);
  }

  private activeProjectName(): string {
    const pid = this.facade.selectedProjectId();
    if (!pid) {
      return 'CreatingJ';
    }
    return this.facade.projects().find((p) => p.id === pid)?.name || 'CreatingJ';
  }
}
