import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ThemeService } from '../../core/layout/theme.service';
import { IconComponent } from '../../shared/ui/icon.component';

interface StudioReleaseInfo {
  readonly version: string;
  readonly downloadUrl: string;
  readonly portableUrl?: string;
  readonly notes?: string;
}

interface FeatureCard {
  readonly badge: string;
  readonly title: string;
  readonly description: string;
}

@Component({
  selector: 'app-landing',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, IconComponent],
  template: `
    <div class="portal-page">
      <header class="portal-nav">
        <div class="nav-inner">
          <a routerLink="/download" class="brand">
            <span class="brand-tile">
              <img src="assets/creatingj-mascot.png" alt="CreatingJ" width="22" height="22" />
            </span>
            <strong>CreatingJ</strong>
            <span class="version-pill cj-mono">v{{ release().version }}</span>
          </a>

          <div class="nav-actions">
            <button
              type="button"
              class="cj-btn nav-btn"
              (click)="theme.toggle()"
              [attr.aria-label]="theme.mode() === 'dark' ? 'Tema claro' : 'Tema escuro'"
            >
              <app-icon [name]="theme.mode() === 'dark' ? 'sun' : 'moon'" [size]="14" />
            </button>
            <a routerLink="/login" class="cj-btn cj-btn-primary nav-btn">Entrar</a>
          </div>
        </div>
      </header>

      <main class="portal-main">
        <section class="hero">
          <div class="eyebrow-pill">
            <span class="pulse-dot" aria-hidden="true"></span>
            <span>IDE Nativa em Rust · 0% CPU em repouso · Sem Electron</span>
          </div>

          <h1>Engenharia de software sem peso, com IA que entende o seu projeto.</h1>

          <p class="subtitle">
            Editor nativo ultraleve, Revisor de Diff/PR com Constituição do Projeto, Git com
            linhagem de branch, API Client completo, Grafo de Arquitetura, E2E e Memórias
            Portáteis — sincronizado entre Studio Desktop, Web e Mobile.
          </p>

          <div class="cta-row">
            <a [href]="release().downloadUrl" class="cj-btn cj-btn-primary cta-main" download>
              <app-icon name="download" [size]="15" />
              <span>Baixar Studio Windows x64 (.exe)</span>
            </a>
            @if (release().portableUrl; as zipUrl) {
              <a [href]="zipUrl" class="cj-btn cta-sec" download>Portátil (.zip)</a>
            }
            <a routerLink="/login" class="cj-btn cta-sec">Abrir CreatingJ Web</a>
          </div>

          <div class="cli-pill cj-mono">
            <span class="cli-prompt">$</span> cj .
          </div>

          <!-- Minimal architectural IDE window preview -->
          <div class="ide-mockup" aria-hidden="true">
            <div class="mock-titlebar">
              <div class="mock-dots"><span></span><span></span><span></span></div>
              <span class="mock-workspace cj-mono">creatingj-backend</span>
              <span class="mock-branch cj-mono">feat/diff-review ← main</span>
              <span class="mock-stack cj-mono">Spring Boot</span>
            </div>
            <div class="mock-body">
              <div class="mock-tree cj-mono">
                <div class="mock-sec">EXPLORADOR</div>
                <div class="mock-row active">SendMessageInteractor.java</div>
                <div class="mock-row">GuardrailJudgePolicy.java</div>
                <div class="mock-row">ProjectRulesController.java</div>
                <div class="mock-sec" style="margin-top: 0.75rem">REVISOR DIFF IA</div>
                <div class="mock-finding crit">[CRÍTICO] auth.rs:42 · Fix</div>
                <div class="mock-finding warn">[AVISO] order.ts:88</div>
              </div>
              <div class="mock-editor cj-mono">
                <div><span class="ln">18</span> <span class="kw">public</span> GenerationResult <span class="fn">execute</span>(Command cmd) &#123;</div>
                <div><span class="ln">19</span>   <span class="kw">var</span> rules = projectRules.<span class="fn">activeFor</span>(cmd.projectId());</div>
                <div><span class="ln">20</span>   <span class="kw">var</span> grounded = docsGrounding.<span class="fn">fetchOfficial</span>(cmd.intent());</div>
                <div class="hl"><span class="ln">21</span>   <span class="kw">return</span> guardrailJudge.<span class="fn">verifyAndStream</span>(rules, grounded);</div>
                <div><span class="ln">22</span> &#125;</div>
              </div>
            </div>
          </div>
        </section>

        <section class="features-grid" aria-label="Recursos do CreatingJ Studio">
          @for (item of features; track item.title) {
            <article class="feature-card">
              <span class="feature-badge">{{ item.badge }}</span>
              <h2>{{ item.title }}</h2>
              <p>{{ item.description }}</p>
            </article>
          }
        </section>

        <section class="steps-section">
          <div class="steps-head">
            <h2>Do download ao código em 60 segundos</h2>
            <p class="cj-muted">Um único executável nativo e uma conta sincronizada em tudo.</p>
          </div>
          <ol class="steps-grid">
            <li>
              <span class="step-num cj-mono">01</span>
              <strong>Instale o CreatingJ Studio</strong>
              <p>Execute <code>CreatingJ-Studio-Setup.exe</code> com auto-updater nativo e integração ao Windows Explorer.</p>
            </li>
            <li>
              <span class="step-num cj-mono">02</span>
              <strong>Conecte sua conta via PKCE</strong>
              <p>Suas conversas, Memórias Portáteis e Constituição de Regras sincronizam instantaneamente.</p>
            </li>
            <li>
              <span class="step-num cj-mono">03</span>
              <strong>Unifique seu fluxo de trabalho</strong>
              <p>Editor, Git + Revisor de PR, API Client, Banco SQL, Docker, E2E, Evidências PDF e Modo EDU no mesmo lugar.</p>
            </li>
          </ol>
        </section>
      </main>

      <footer class="portal-footer">
        <span>CreatingJ Platform · Não existe limite para sua imaginação.</span>
        <a routerLink="/login">Acessar plataforma →</a>
      </footer>
    </div>
  `,
  styles: `
    .portal-page {
      min-height: 100dvh;
      display: flex;
      flex-direction: column;
      background: var(--cj-bg);
    }

    .portal-nav {
      position: sticky;
      top: 0;
      z-index: 30;
      background: var(--cj-surface-glass);
      backdrop-filter: blur(12px);
      border-bottom: 1px solid var(--cj-border);
    }

    .nav-inner {
      max-width: 1080px;
      margin: 0 auto;
      padding: 0.7rem 1.5rem;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
    }

    .brand {
      display: inline-flex;
      align-items: center;
      gap: 0.55rem;
      text-decoration: none;
      color: var(--cj-text);
    }

    .brand-tile {
      width: 30px;
      height: 30px;
      border-radius: 7px;
      display: grid;
      place-items: center;
      background: var(--cj-surface-elevated);
      border: 1px solid var(--cj-border-strong);
    }

    .brand strong {
      font-size: 0.96rem;
      font-weight: 600;
      letter-spacing: -0.02em;
    }

    .version-pill {
      font-size: 0.7rem;
      padding: 0.1rem 0.45rem;
      border-radius: 5px;
      background: var(--cj-surface-elevated);
      color: var(--cj-text-muted);
      border: 1px solid var(--cj-border);
    }

    .nav-actions {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
    }

    .nav-btn {
      min-height: 32px;
      padding: 0.3rem 0.75rem;
      font-size: 0.82rem;
    }

    .portal-main {
      width: 100%;
      max-width: 1080px;
      margin: 0 auto;
      padding: 3.5rem 1.5rem 4rem;
      display: flex;
      flex-direction: column;
      gap: 4rem;
      flex: 1;
    }

    .hero {
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 1.15rem;
    }

    .eyebrow-pill {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.28rem 0.75rem;
      border-radius: 999px;
      border: 1px solid var(--cj-border-strong);
      background: var(--cj-surface);
      font-size: 0.76rem;
      font-weight: 500;
      color: var(--cj-text-secondary);
    }

    .pulse-dot {
      width: 7px;
      height: 7px;
      border-radius: 999px;
      background: var(--cj-success);
    }

    .hero h1 {
      margin: 0;
      max-width: 760px;
      font-size: clamp(2rem, 4.4vw, 3.15rem);
      font-weight: 700;
      line-height: 1.08;
      letter-spacing: -0.04em;
    }

    .subtitle {
      margin: 0;
      max-width: 640px;
      color: var(--cj-text-muted);
      font-size: 1rem;
      line-height: 1.62;
    }

    .cta-row {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 0.6rem;
      margin-top: 0.35rem;
    }

    .cta-main,
    .cta-sec {
      min-height: 40px;
      padding: 0.55rem 1.15rem;
      font-size: 0.88rem;
      text-decoration: none;
    }

    .cli-pill {
      font-size: 0.78rem;
      padding: 0.28rem 0.8rem;
      border-radius: 6px;
      background: var(--cj-surface);
      border: 1px solid var(--cj-border);
      color: var(--cj-text-secondary);
    }

    .cli-prompt {
      color: var(--cj-primary);
      margin-right: 0.3rem;
    }

    /* Crisp Studio preview mockup */
    .ide-mockup {
      width: 100%;
      max-width: 860px;
      margin-top: 1.25rem;
      border-radius: 12px;
      border: 1px solid var(--cj-border-strong);
      background: #101217;
      color: #dfe3ec;
      text-align: left;
      overflow: hidden;
      box-shadow: var(--cj-shadow);
    }

    .mock-titlebar {
      display: flex;
      align-items: center;
      gap: 0.65rem;
      padding: 0.55rem 0.9rem;
      background: #151820;
      border-bottom: 1px solid rgba(255, 255, 255, 0.07);
      font-size: 0.74rem;
    }

    .mock-dots {
      display: inline-flex;
      gap: 5px;
      margin-right: 0.35rem;
    }

    .mock-dots span {
      width: 9px;
      height: 9px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.16);
    }

    .mock-workspace {
      font-weight: 600;
      color: #f3f4f6;
    }

    .mock-branch {
      color: #638cff;
      background: rgba(99, 140, 255, 0.12);
      padding: 0.1rem 0.45rem;
      border-radius: 4px;
    }

    .mock-stack {
      margin-left: auto;
      color: #7c8291;
    }

    .mock-body {
      display: grid;
      grid-template-columns: 220px minmax(0, 1fr);
      font-size: 0.76rem;
    }

    .mock-tree {
      padding: 0.85rem;
      background: #12141a;
      border-right: 1px solid rgba(255, 255, 255, 0.06);
      display: flex;
      flex-direction: column;
      gap: 0.3rem;
    }

    .mock-sec {
      font-size: 0.64rem;
      letter-spacing: 0.07em;
      color: #6e7485;
      font-weight: 600;
    }

    .mock-row {
      padding: 0.2rem 0.45rem;
      border-radius: 4px;
      color: #9ca3b5;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .mock-row.active {
      background: rgba(99, 140, 255, 0.14);
      color: #f3f4f6;
    }

    .mock-finding {
      font-size: 0.7rem;
      padding: 0.22rem 0.45rem;
      border-radius: 4px;
    }

    .mock-finding.crit {
      color: #f87171;
      background: rgba(248, 113, 113, 0.1);
    }

    .mock-finding.warn {
      color: #fbbf24;
      background: rgba(251, 191, 36, 0.1);
    }

    .mock-editor {
      padding: 0.95rem 1.1rem;
      line-height: 1.75;
      overflow-x: auto;
    }

    .mock-editor .ln {
      display: inline-block;
      width: 24px;
      color: #555b6b;
      user-select: none;
    }

    .mock-editor .kw {
      color: #c792ea;
    }

    .mock-editor .fn {
      color: #82aaff;
    }

    .mock-editor .hl {
      background: rgba(99, 140, 255, 0.1);
      margin: 0 -1.1rem;
      padding: 0 1.1rem;
      border-left: 2px solid #638cff;
    }

    .features-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
      gap: 0.9rem;
    }

    .feature-card {
      padding: 1.35rem;
      border-radius: var(--cj-radius);
      background: var(--cj-surface);
      border: 1px solid var(--cj-border);
      box-shadow: var(--cj-specular);
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      transition: border-color 0.15s ease;
    }

    .feature-card:hover {
      border-color: var(--cj-border-strong);
    }

    .feature-badge {
      align-self: flex-start;
      font-size: 0.68rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--cj-primary);
      background: var(--cj-primary-soft);
      border: 1px solid var(--cj-primary-border);
      padding: 0.14rem 0.5rem;
      border-radius: 5px;
    }

    .feature-card h2 {
      margin: 0.15rem 0 0;
      font-size: 0.98rem;
      font-weight: 600;
      letter-spacing: -0.015em;
    }

    .feature-card p {
      margin: 0;
      font-size: 0.86rem;
      color: var(--cj-text-muted);
      line-height: 1.55;
    }

    .steps-section {
      border-top: 1px solid var(--cj-border);
      padding-top: 2.5rem;
      display: flex;
      flex-direction: column;
      gap: 1.5rem;
    }

    .steps-head h2 {
      margin: 0 0 0.25rem;
      font-size: 1.35rem;
      font-weight: 600;
      letter-spacing: -0.025em;
    }

    .steps-head p {
      margin: 0;
      font-size: 0.9rem;
    }

    .steps-grid {
      list-style: none;
      margin: 0;
      padding: 0;
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
      gap: 1rem;
    }

    .steps-grid li {
      padding: 1.2rem;
      border-radius: var(--cj-radius);
      border: 1px solid var(--cj-border);
      background: var(--cj-surface);
      display: flex;
      flex-direction: column;
      gap: 0.4rem;
    }

    .step-num {
      font-size: 0.74rem;
      color: var(--cj-primary);
      font-weight: 600;
    }

    .steps-grid strong {
      font-size: 0.94rem;
      font-weight: 600;
    }

    .steps-grid p {
      margin: 0;
      font-size: 0.85rem;
      color: var(--cj-text-muted);
    }

    .steps-grid code {
      background: var(--cj-inline-code-bg);
      border: 1px solid var(--cj-border);
      padding: 0.08rem 0.35rem;
      border-radius: 4px;
      font-size: 0.8rem;
      color: var(--cj-text);
    }

    .portal-footer {
      max-width: 1080px;
      width: 100%;
      margin: 0 auto;
      padding: 1.4rem 1.5rem 2.2rem;
      border-top: 1px solid var(--cj-border);
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 0.82rem;
      color: var(--cj-text-muted);
      gap: 1rem;
    }

    @media (max-width: 720px) {
      .mock-body {
        grid-template-columns: 1fr;
      }
      .mock-tree {
        display: none;
      }
    }
  `,
})
export class LandingComponent implements OnInit {
  protected readonly theme = inject(ThemeService);

  protected readonly release = signal<StudioReleaseInfo>({
    version: '0.1.0',
    downloadUrl: '/downloads/CreatingJ-Studio-Setup.exe',
    portableUrl: '/downloads/CreatingJ-Studio-windows-x64.zip',
  });

  protected readonly features: readonly FeatureCard[] = [
    {
      badge: 'Editor Nativo',
      title: '57 Linguagens · 0% CPU em repouso',
      description:
        'Motor Rope em Rust puro com LSP, Multi-Cursor real, Code Folding, Minimap, Sticky Scroll e Edição Inline com IA (Ctrl+K).',
    },
    {
      badge: 'Git & Diff Review',
      title: 'Linhagem de Branch + Revisor de PR com Auto-Fix',
      description:
        'Saiba exatamente de qual branch você veio, revise o diff com a Constituição do Projeto antes do PR e aplique fixes direto na linha.',
    },
    {
      badge: 'API Client',
      title: 'Substitui Postman e Bruno',
      description:
        'Coleções Git, OpenAPI/Swagger, cURL, OAuth 2.0, WebSocket/SSE, Runner e Auto-Descoberta de Rotas direto do código.',
    },
    {
      badge: 'Modo EDU & Arquiteto',
      title: 'Onboarding Automático + ADRs em PDF nativo',
      description:
        'Gere guias didáticos cruzando stack, rotas e grafo de dependências, e exporte decisões arquiteturais em Markdown ou PDF em 1 clique.',
    },
    {
      badge: 'Arquitetura & Logs',
      title: 'Grafo Vetorial + Stacktraces Clicáveis',
      description:
        'Detecte ciclos de dependência em qualquer linguagem no canvas nativo e clique em logs de produção para ir direto à linha do erro.',
    },
    {
      badge: 'Testes & Evidências',
      title: 'Browser E2E, Carga JMeter e PDF de Aceite',
      description:
        'Automação CDP sem Playwright externo, testes de carga p50/p95/p99 e gerador de Evidências de Critérios de Aceite em PDF com prints.',
    },
  ];

  ngOnInit(): void {
    void this.loadReleaseManifest();
  }

  private async loadReleaseManifest(): Promise<void> {
    try {
      const resp = await fetch('/downloads/latest.json', { cache: 'no-store' });
      if (!resp.ok) {
        return;
      }
      const data = (await resp.json()) as Partial<StudioReleaseInfo>;
      if (typeof data.version === 'string' && typeof data.downloadUrl === 'string') {
        this.release.set({
          version: data.version,
          downloadUrl: data.downloadUrl,
          portableUrl: data.portableUrl ?? '/downloads/CreatingJ-Studio-windows-x64.zip',
          notes: data.notes,
        });
      }
    } catch {
      // Fallback silencioso para a versão padrão embutida
    }
  }
}
