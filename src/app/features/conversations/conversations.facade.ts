import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import {
  AssistantMode,
  ConversationSummaryResponse,
  GenerationSummaryResponse,
  MessageResponse,
  RoutingPreference,
  ProjectResponse,
} from '../../core/api/api-v1.models';
import { NotificationService } from '../../core/errors/notification.service';
import { normalizeApiError } from '../../core/errors/problem-detail';
import { MemoriesApiService } from '../memories/memories-api.service';
import { ProjectsApiService } from '../projects/projects-api.service';
import { ConversationsApiService } from './conversations-api.service';
import { formatModelProvider, isRoutingPreference } from './routing-preference';

const ROUTING_PREFERENCE_STORAGE_KEY = 'creatingj.routingPreference';

function storedRoutingPreference(): RoutingPreference {
  try {
    // chave antiga lida só para não perder a preferência salva
    const value = localStorage.getItem(ROUTING_PREFERENCE_STORAGE_KEY)
      ?? localStorage.getItem('creatingj.modelPreference');
    return isRoutingPreference(value) ? value : 'AUTO';
  } catch {
    return 'AUTO';
  }
}

export type GenerationUiState =
  | 'idle'
  | 'sending'
  | 'streaming'
  | 'completed'
  | 'cancelled'
  | 'failed';

export interface LearnableChip {
  readonly kind: 'PROJECT_RULE' | 'USER_MEMORY';
  readonly label: string;
  readonly title: string;
  readonly content: string;
}

export function detectLearnableChip(userText: string): LearnableChip | null {
  const trimmed = userText.trim();
  if (trimmed.length < 18) {
    return null;
  }
  const norm = trimmed
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  const isRule = [
    'regra de negocio:',
    'regra do projeto:',
    'invariante:',
    'aqui nunca podemos',
    'nunca permita ',
    'padrao do projeto:',
    'toda api deve',
    'decisao arquitetural:',
    'adr:',
  ].some((tok) => norm.includes(tok));
  const isPref = [
    'sempre use ',
    'nunca use ',
    'aqui nos usamos ',
    'prefiro que voce ',
    'lembre que ',
    'a partir de agora ',
    'estou aprendendo ',
    'sou estagiario',
  ].some((tok) => norm.includes(tok));

  if (!isRule && !isPref) {
    return null;
  }
  const single = trimmed.replace(/\s+/g, ' ');
  const title = single.length > 72 ? `${single.slice(0, 69)}...` : single;
  if (isRule) {
    return {
      kind: 'PROJECT_RULE',
      label: `Salvar como Regra do Projeto: "${title}"`,
      title,
      content: single,
    };
  }
  return {
    kind: 'USER_MEMORY',
    label: `Salvar na Memória Portátil: "${title}"`,
    title,
    content: single,
  };
}

@Injectable()
export class ConversationsFacade {
  private readonly api = inject(ConversationsApiService);
  private readonly projectsApi = inject(ProjectsApiService);
  private readonly memoriesApi = inject(MemoriesApiService);
  private readonly notifications = inject(NotificationService);

  private readonly conversationsSignal = signal<readonly ConversationSummaryResponse[]>([]);
  private readonly projectsSignal = signal<readonly ProjectResponse[]>([]);
  private readonly activeConversationSignal = signal<ConversationSummaryResponse | null>(null);
  private readonly selectedProjectIdSignal = signal<string | null>(null);
  private readonly assistantModeSignal = signal<AssistantMode>('DEFAULT');
  private readonly routingPreferenceSignal = signal<RoutingPreference>(storedRoutingPreference());
  private readonly lastModelLineSignal = signal<string | null>(null);
  private readonly messagesSignal = signal<readonly MessageResponse[]>([]);
  private readonly stateSignal = signal<GenerationUiState>('idle');
  private readonly streamingTextSignal = signal('');
  private readonly activeGenerationIdSignal = signal<string | null>(null);
  private readonly loadingListSignal = signal(false);
  private readonly loadingHistorySignal = signal(false);
  private readonly savingChipSignal = signal(false);
  private readonly learnableChipSignal = signal<LearnableChip | null>(null);
  private readonly errorSignal = signal<string | null>(null);

  private abortController: AbortController | null = null;

  readonly conversations = this.conversationsSignal.asReadonly();
  readonly projects = this.projectsSignal.asReadonly();
  readonly activeConversation = this.activeConversationSignal.asReadonly();
  readonly selectedProjectId = this.selectedProjectIdSignal.asReadonly();
  readonly assistantMode = this.assistantModeSignal.asReadonly();
  readonly routingPreference = this.routingPreferenceSignal.asReadonly();
  /** Linha "modelo: X · provedor" da última geração, só se o servidor informou. */
  readonly lastModelLine = this.lastModelLineSignal.asReadonly();
  readonly messages = this.messagesSignal.asReadonly();
  readonly state = this.stateSignal.asReadonly();
  readonly streamingText = this.streamingTextSignal.asReadonly();
  readonly activeGenerationId = this.activeGenerationIdSignal.asReadonly();
  readonly loadingList = this.loadingListSignal.asReadonly();
  readonly loadingHistory = this.loadingHistorySignal.asReadonly();
  readonly savingChip = this.savingChipSignal.asReadonly();
  readonly learnableChip = this.learnableChipSignal.asReadonly();
  readonly error = this.errorSignal.asReadonly();

  loadConversations(): void {
    this.loadingListSignal.set(true);
    this.api.listConversations(0, 30).subscribe({
      next: (page) => {
        this.conversationsSignal.set(page.items);
        this.loadingListSignal.set(false);
      },
      error: (err: unknown) => {
        this.loadingListSignal.set(false);
        this.errorSignal.set(normalizeApiError(err).message);
      },
    });
    this.projectsApi.listProjects(0, 50).subscribe({
      next: (page) => this.projectsSignal.set(page.items),
      error: () => {
        // non-blocking
      },
    });
  }

  setSelectedProjectId(projectId: string | null): void {
    this.selectedProjectIdSignal.set(projectId && projectId.trim() ? projectId : null);
  }

  setAssistantMode(mode: AssistantMode): void {
    this.assistantModeSignal.set(mode);
  }

  setRoutingPreference(preference: RoutingPreference): void {
    this.routingPreferenceSignal.set(preference);
    try {
      localStorage.setItem(ROUTING_PREFERENCE_STORAGE_KEY, preference);
    } catch {
      // preferência vale para a sessão mesmo sem persistir
    }
  }

  private noteModelLine(modelId?: string | null, providerId?: string | null): void {
    const line = formatModelProvider(modelId, providerId);
    if (line) {
      this.lastModelLineSignal.set(line);
    }
  }

  private noteModelLineFromHistory(generations?: readonly GenerationSummaryResponse[]): void {
    const last = [...(generations ?? [])]
      .reverse()
      .find((generation) => formatModelProvider(generation.modelId, generation.providerId));
    if (last) {
      this.noteModelLine(last.modelId, last.providerId);
    }
  }

  dismissLearnableChip(): void {
    this.learnableChipSignal.set(null);
  }

  async saveLearnableChip(): Promise<void> {
    const chip = this.learnableChipSignal();
    if (!chip || this.savingChipSignal()) {
      return;
    }
    this.savingChipSignal.set(true);
    try {
      const projectId = this.selectedProjectIdSignal();
      if (chip.kind === 'PROJECT_RULE' && projectId) {
        await firstValueFrom(
          this.projectsApi.createRule(projectId, {
            category: 'BUSINESS_INVARIANT',
            title: chip.title,
            content: chip.content,
            priority: 20,
          }),
        );
        this.notifications.success('Regra salva na Constituição do Projeto!');
      } else {
        await firstValueFrom(
          this.memoriesApi.create({
            category: chip.kind === 'PROJECT_RULE' ? 'PROJECT_FACT' : 'PREFERENCE',
            title: chip.title,
            content: chip.content,
            enabled: true,
          }),
        );
        this.notifications.success('Salvo na sua Memória Portátil sincronizada!');
      }
      this.learnableChipSignal.set(null);
    } catch (err: unknown) {
      this.notifications.error(normalizeApiError(err).message);
    } finally {
      this.savingChipSignal.set(false);
    }
  }

  selectConversation(conversationId: string): void {
    this.stopGeneration(false);
    this.loadingHistorySignal.set(true);
    this.errorSignal.set(null);
    this.streamingTextSignal.set('');
    this.learnableChipSignal.set(null);
    this.lastModelLineSignal.set(null);
    this.stateSignal.set('idle');

    this.api.getHistory(conversationId).subscribe({
      next: (history) => {
        this.activeConversationSignal.set(history.conversation);
        this.messagesSignal.set(history.messages);
        this.noteModelLineFromHistory(history.generations);
        this.loadingHistorySignal.set(false);
      },
      error: (err: unknown) => {
        this.loadingHistorySignal.set(false);
        this.errorSignal.set(normalizeApiError(err).message);
      },
    });
  }

  startNewConversation(): void {
    this.stopGeneration(false);
    this.activeConversationSignal.set(null);
    this.messagesSignal.set([]);
    this.streamingTextSignal.set('');
    this.learnableChipSignal.set(null);
    this.lastModelLineSignal.set(null);
    this.errorSignal.set(null);
    this.stateSignal.set('idle');
  }

  async sendMessage(rawContent: string): Promise<void> {
    const content = rawContent.trim();
    if (!content || this.stateSignal() === 'sending' || this.stateSignal() === 'streaming') {
      return;
    }

    this.errorSignal.set(null);
    this.stateSignal.set('sending');
    this.streamingTextSignal.set('');
    this.activeGenerationIdSignal.set(null);
    this.learnableChipSignal.set(detectLearnableChip(content));

    try {
      let conversation = this.activeConversationSignal();
      if (!conversation) {
        const title = content.length > 60 ? `${content.slice(0, 57)}...` : content;
        conversation = await firstValueFrom(this.api.createConversation({ title }));
        this.activeConversationSignal.set(conversation);
        this.conversationsSignal.update((list) => [conversation!, ...list]);
      }

      const optimisticUserMessage: MessageResponse = {
        id: `local-${Date.now()}`,
        role: 'USER',
        content,
        sequenceNum: this.messagesSignal().length + 1,
        createdAt: new Date().toISOString(),
      };
      this.messagesSignal.update((list) => [...list, optimisticUserMessage]);

      this.abortController = new AbortController();
      this.stateSignal.set('streaming');

      await this.api.streamMessage(
        conversation.id,
        content,
        (payload) => {
          this.noteModelLine(payload.modelId, payload.providerId);
          if (payload.generationId) {
            this.activeGenerationIdSignal.set(payload.generationId);
          }
          if (payload.status === 'DELTA' && payload.delta) {
            this.streamingTextSignal.update((prev) => prev + payload.delta);
          } else if (payload.status === 'COMPLETED') {
            this.stateSignal.set('completed');
          } else if (payload.status === 'CANCELLED') {
            this.stateSignal.set('cancelled');
          } else if (payload.status === 'FAILED') {
            this.stateSignal.set('failed');
            this.errorSignal.set(
              payload.errorCode
                ? `Falha na geração (${payload.errorCode}).`
                : 'A geração falhou no servidor.',
            );
          }
        },
        this.abortController.signal,
        {
          projectId: this.selectedProjectIdSignal(),
          assistantMode: this.assistantModeSignal(),
          routingPreference: this.routingPreferenceSignal(),
        },
      );

      this.abortController = null;
      await this.reconcileHistory(conversation.id);
    } catch (err: unknown) {
      this.abortController = null;
      if (err instanceof DOMException && err.name === 'AbortError') {
        this.stateSignal.set('cancelled');
        const active = this.activeConversationSignal();
        if (active) {
          await this.reconcileHistory(active.id);
        }
        return;
      }
      this.stateSignal.set('failed');
      const message = err instanceof Error ? err.message : normalizeApiError(err).message;
      this.errorSignal.set(message);
    }
  }

  stopGeneration(notifyServer = true): void {
    const conv = this.activeConversationSignal();
    const genId = this.activeGenerationIdSignal();

    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }

    if (notifyServer && conv && genId) {
      this.api.cancelGeneration(conv.id, genId).subscribe({
        next: () => this.notifications.info('Geração interrompida.'),
        error: () => {
          // stream may have already completed
        },
      });
    }
  }

  private async reconcileHistory(conversationId: string): Promise<void> {
    try {
      const history = await firstValueFrom(this.api.getHistory(conversationId));
      this.activeConversationSignal.set(history.conversation);
      this.messagesSignal.set(history.messages);
      this.noteModelLineFromHistory(history.generations);
      this.streamingTextSignal.set('');
      this.activeGenerationIdSignal.set(null);
      if (this.stateSignal() === 'streaming' || this.stateSignal() === 'sending') {
        this.stateSignal.set('completed');
      }
    } catch {
      // keep current messages on temporary network hiccup
    }
  }
}
