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
        <a routerLink="/download" class="brand">
          <img
            src="assets/creatingj-mascot.png"
            alt="CreatingJ Studio"
            width="36"
            height="36"
          />
          <div>
            <strong>CreatingJ</strong>
            <span class="version-pill">v{{ release().version }}</span>
          </div>
        </a>

        <div class="nav-actions">
          <button type="button" class="cj-btn" (click)="theme.toggle()">
            <app-icon [name]="theme.mode() === 'dark' ? 'sun' : 'moon'" [size]="15" />
            <span>{{ theme.mode() === 'dark' ? 'Claro' : 'Escuro' }}</span>
          </button>
          <a routerLink="/login" class="cj-btn cj-btn-primary">Entrar na Plataforma</a>
        </div>
      </header>

      <main class="portal-main">
        <section class="hero">
          <img
            src="assets/creatingj-mascot.png"
            alt="Logo CreatingJ Studio"
            class="hero-logo"
            width="116"
            height="116"
          />
          <p class="eyebrow">IDE Nativa em Rust · 0% CPU em repouso · Sem Electron</p>
          <h1>CreatingJ Studio</h1>
          <p class="subtitle">
            Não existe limite para sua imaginação. Editor ultraleve com IA integrada, Git com
            linhagem de branch, API Client completo, Banco de Dados, Docker, Mapa Visual de
            Arquitetura e Analisador de Logs — tudo em um único executável nativo.
          </p>

          <div class="cta-row">
            <a [href]="release().downloadUrl" class="cj-btn cj-btn-primary cta-main" download>
              Baixar para Windows x64 (.exe)
            </a>
            @if (release().portableUrl; as zipUrl) {
              <a [href]="zipUrl" class="cj-btn cta-secondary" download>
                Versão Portátil (.zip)
              </a>
            }
            <a routerLink="/login" class="cj-btn cta-secondary">Abrir CreatingJ Web</a>
          </div>

          <p class="cli-hint">
            Após instalar, abra qualquer projeto pelo terminal com <code>cj .</code> ou pelo menu
            <em>Abrir com CreatingJ Studio</em> no Windows Explorer.
          </p>
        </section>

        <section class="features-grid" aria-label="Recursos do CreatingJ Studio">
          @for (item of features; track item.title) {
            <article class="cj-card feature-card">
              <span class="feature-badge">{{ item.badge }}</span>
              <h2>{{ item.title }}</h2>
              <p>{{ item.description }}</p>
            </article>
          }
        </section>

        <section class="cj-card steps-card">
          <h2>Comece em 3 passos</h2>
          <ol class="steps-list">
            <li>
              <strong>Instale o CreatingJ Studio</strong>
              <span>Execute <code>CreatingJ-Studio-Setup.exe</code> (instalação rápida sem console preto e com auto-updater nativo).</span>
            </li>
            <li>
              <strong>Conecte sua conta CreatingJ</strong>
              <span>Clique em <em>Entrar pelo navegador</em> na IDE para autenticar via PKCE com segurança.</span>
            </li>
            <li>
              <strong>Substitua 5+ apps pesados</strong>
              <span>Use o API Client, Banco de Dados, Docker/Portas, Mapa de Arquitetura, Logs e IA no mesmo lugar.</span>
            </li>
          </ol>
        </section>
      </main>

      <footer class="portal-footer">
        <span>CreatingJ Platform · Todos os serviços conectados à API oficial.</span>
        <a routerLink="/login">Acessar conta</a>
      </footer>
    </div>
  `,
  styles: `
    .portal-page {
      min-height: 100dvh;
      display: flex;
      flex-direction: column;
      background:
        radial-gradient(60% 42% at 50% 0%, rgba(56, 189, 248, 0.16), transparent 72%),
        var(--cj-bg);
    }

    .portal-nav {
      width: 100%;
      max-width: 1120px;
      margin: 0 auto;
      padding: 1rem 1.5rem;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
    }

    .brand {
      display: inline-flex;
      align-items: center;
      gap: 0.7rem;
      text-decoration: none;
      color: var(--cj-text);
    }

    .brand strong {
      font-size: 1.05rem;
      margin-right: 0.5rem;
    }

    .version-pill {
      font-size: 0.72rem;
      padding: 0.15rem 0.5rem;
      border-radius: 999px;
      background: rgba(56, 189, 248, 0.15);
      color: var(--cj-primary);
      border: 1px solid rgba(56, 189, 248, 0.35);
    }

    .nav-actions {
      display: inline-flex;
      align-items: center;
      gap: 0.65rem;
    }

    .portal-main {
      width: 100%;
      max-width: 1120px;
      margin: 0 auto;
      padding: 1.75rem 1.5rem 3rem;
      display: flex;
      flex-direction: column;
      gap: 2.5rem;
      flex: 1;
    }

    .hero {
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.85rem;
      max-width: 780px;
      margin: 0 auto;
    }

    .hero-logo {
      object-fit: contain;
      filter: drop-shadow(0 16px 32px rgba(56, 189, 248, 0.35));
    }

    .eyebrow {
      margin: 0;
      font-size: 0.8rem;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: var(--cj-primary);
      font-weight: 600;
    }

    .hero h1 {
      margin: 0;
      font-size: clamp(2rem, 4.5vw, 3.1rem);
      line-height: 1.1;
    }

    .subtitle {
      margin: 0;
      color: var(--cj-text-muted);
      font-size: 1.02rem;
      line-height: 1.6;
    }

    .cta-row {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 0.75rem;
      margin-top: 0.5rem;
    }

    .cta-main {
      padding: 0.78rem 1.35rem;
      font-size: 0.96rem;
      text-decoration: none;
    }

    .cta-secondary {
      padding: 0.78rem 1.15rem;
      font-size: 0.92rem;
      text-decoration: none;
    }

    .cli-hint {
      margin: 0.25rem 0 0;
      font-size: 0.85rem;
      color: var(--cj-text-muted);
    }

    .cli-hint code,
    .steps-list code {
      background: var(--cj-code-bg);
      color: var(--cj-primary);
      padding: 0.12rem 0.42rem;
      border-radius: 6px;
      font-size: 0.82rem;
    }

    .features-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
      gap: 1rem;
    }

    .feature-card {
      padding: 1.35rem;
      display: flex;
      flex-direction: column;
      gap: 0.55rem;
    }

    .feature-badge {
      align-self: flex-start;
      font-size: 0.72rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--cj-primary);
      background: rgba(56, 189, 248, 0.12);
      padding: 0.2rem 0.55rem;
      border-radius: 999px;
    }

    .feature-card h2 {
      margin: 0;
      font-size: 1.06rem;
    }

    .feature-card p {
      margin: 0;
      font-size: 0.9rem;
      color: var(--cj-text-muted);
    }

    .steps-card {
      padding: 1.5rem;
    }

    .steps-card h2 {
      margin: 0 0 1rem;
      font-size: 1.15rem;
    }

    .steps-list {
      margin: 0;
      padding-left: 1.25rem;
      display: grid;
      gap: 0.85rem;
    }

    .steps-list li {
      display: flex;
      flex-direction: column;
      gap: 0.2rem;
    }

    .steps-list span {
      color: var(--cj-text-muted);
      font-size: 0.9rem;
    }

    .portal-footer {
      max-width: 1120px;
      width: 100%;
      margin: 0 auto;
      padding: 1.25rem 1.5rem 2rem;
      border-top: 1px solid var(--cj-border);
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 0.84rem;
      color: var(--cj-text-muted);
      gap: 1rem;
    }

    .portal-footer a {
      color: var(--cj-primary);
      text-decoration: none;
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
        'Motor Rope em Rust puro com LSP, Multi-Cursor real, Code Folding, Minimap, Sticky Scroll, Auto-Formatação e Edição Inline com IA (Ctrl+K).',
    },
    {
      badge: 'Git Exclusivo',
      title: 'Linhagem de Branch + Merge Visual',
      description:
        'Saiba exatamente de qual branch sua branch atual se originou, compare diff contra a origem, resolva conflitos em 1 clique e gere mensagens de commit com IA.',
    },
    {
      badge: 'API Client',
      title: 'Substitui Postman e Bruno',
      description:
        'Coleções Git, OpenAPI/Swagger, cURL, Cookie Jar automático, OAuth 2.0, WebSocket/SSE, Collection Runner e Auto-Descoberta de Rotas direto do código.',
    },
    {
      badge: 'Banco & Docker',
      title: 'SQL Nativo, Containers e Portas',
      description:
        'Conecte em PostgreSQL, Redis, SQLite e MySQL com otimização SQL por IA, controle Docker Compose e mate processos travados em portas locais em 1 clique.',
    },
    {
      badge: 'Arquitetura & Logs',
      title: 'Grafo Vetorial + Stacktraces Clicáveis',
      description:
        'Visualize dependências e ciclos entre módulos de qualquer linguagem no canvas nativo e cole logs de produção para saltar direto para o erro no código.',
    },
    {
      badge: 'Qualidade & E2E',
      title: 'DevTools Offline, .env, Rename e E2E',
      description:
        'JWT, Regex, Diff JSON, Cron, editor .env vs .env.example, Rename multi-arquivo, GitHub PRs, Runner E2E integrado e Auto-Updater nativo.',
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
