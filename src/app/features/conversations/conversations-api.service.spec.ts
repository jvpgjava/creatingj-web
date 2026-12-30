import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ConversationsApiService, SseGenerationEventPayload } from './conversations-api.service';

describe('ConversationsApiService routingPreference', () => {
  let api: ConversationsApiService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(ConversationsApiService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    vi.unstubAllGlobals();
  });

  it('envia routingPreference no send síncrono e lê modelId/providerId', () => {
    let modelId: string | null | undefined;
    api.sendMessageSync('conv-1', 'oi', null, 'DEFAULT', 'PRIVATE').subscribe((res) => {
      modelId = res.generation.modelId;
    });
    const req = httpMock.expectOne((r) => r.url.endsWith('/conversations/conv-1/messages'));
    expect(req.request.body).toEqual({
      content: 'oi',
      assistantMode: 'DEFAULT',
      routingPreference: 'PRIVATE',
    });
    req.flush({
      userMessage: { id: 'u1', role: 'USER', content: 'oi', sequenceNum: 1, createdAt: '' },
      assistantMessage: {
        id: 'a1',
        role: 'ASSISTANT',
        content: 'olá',
        sequenceNum: 2,
        createdAt: '',
      },
      generation: { id: 'g1', status: 'COMPLETED', createdAt: '', modelId: 'modelo-x', providerId: 'provedor-y' },
    });
    expect(modelId).toBe('modelo-x');
  });

  it('sem preferência o campo não vai (compatível com backend antigo)', () => {
    api.sendMessageSync('conv-1', 'oi').subscribe();
    const req = httpMock.expectOne((r) => r.url.endsWith('/conversations/conv-1/messages'));
    expect(req.request.body).toEqual({ content: 'oi' });
    req.flush({});
  });

  it('envia routingPreference no stream e repassa modelId do evento', async () => {
    const fetchMock = vi.fn(async (_url: string, _init?: RequestInit) =>
      new Response(
        'data: {"generationId":"g1","status":"COMPLETED","modelId":"modelo-x","providerId":"provedor-y"}\n\n',
        { status: 200, headers: { 'Content-Type': 'text/event-stream' } },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    const events: SseGenerationEventPayload[] = [];
    await api.streamMessage(
      'conv-1',
      'oi',
      (payload) => events.push(payload),
      new AbortController().signal,
      { assistantMode: 'EDU', routingPreference: 'FAST' },
    );

    const body = JSON.parse(String(fetchMock.mock.calls[0][1]?.body)) as Record<string, unknown>;
    expect(body).toEqual({ content: 'oi', assistantMode: 'EDU', routingPreference: 'FAST' });
    expect(events).toHaveLength(1);
    expect(events[0].modelId).toBe('modelo-x');
    expect(events[0].providerId).toBe('provedor-y');
  });

  it('stream sem modelId no evento não quebra', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response('data: {"generationId":"g1","status":"DELTA","delta":"oi"}\n\n', {
          status: 200,
          headers: { 'Content-Type': 'text/event-stream' },
        }),
      ),
    );
    const events: SseGenerationEventPayload[] = [];
    await api.streamMessage('conv-1', 'oi', (payload) => events.push(payload),
      new AbortController().signal, { routingPreference: 'AUTO' });
    expect(events[0].delta).toBe('oi');
    expect(events[0].modelId).toBeUndefined();
  });
});
