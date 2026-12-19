import { ChangeDetectionStrategy, Component, HostListener, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { IconComponent, IconName } from '../../shared/ui/icon.component';
import { AuthStore } from '../auth/auth.store';
import { NetworkStatusService } from './network-status.service';
import { ThemeService } from './theme.service';

interface NavItem {
  readonly label: string;
  readonly path: string;
  readonly icon: IconName;
}

@Component({
  selector: 'app-shell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, IconComponent],
  template: `
    <div class="shell" [class.drawer-open]="drawerOpen()">
      @if (drawerOpen()) {
        <button
          type="button"
          class="backdrop"
          aria-label="Fechar menu lateral"
          (click)="closeDrawer()"
        ></button>
      }

      <aside class="sidebar" aria-label="Navegação principal">
        <div class="brand">
          <div class="brand-mark">
            <img
              src="assets/creatingj-mascot.png"
              alt="CreatingJ"
              width="24"
              height="24"
              class="brand-logo"
            />
          </div>
          <div class="brand-copy">
            <span class="brand-name">CreatingJ</span>
            @if (auth.isAdmin()) {
              <span class="brand-role">ADMIN</span>
            }
          </div>
          <button
            type="button"
            class="ghost-icon mobile-only"
            (click)="closeDrawer()"
            aria-label="Fechar menu"
          >
            <app-icon name="close" [size]="16" />
          </button>
        </div>

        <nav class="nav-groups">
          <div class="nav-group">
            <span class="nav-group-title">Workspace</span>
            @for (item of memberItems; track item.path) {
              <a
                class="nav-link"
                [routerLink]="item.path"
                routerLinkActive="active"
                (click)="closeDrawer()"
              >
                <app-icon [name]="item.icon" [size]="15" />
                <span>{{ item.label }}</span>
              </a>
            }
          </div>

          @if (auth.isAdmin()) {
            <div class="nav-group">
              <span class="nav-group-title">Administração</span>
              @for (item of adminItems; track item.path) {
                <a
                  class="nav-link"
                  [routerLink]="item.path"
                  routerLinkActive="active"
                  (click)="closeDrawer()"
                >
                  <app-icon [name]="item.icon" [size]="15" />
                  <span>{{ item.label }}</span>
                </a>
              }
            </div>
          }

          <div class="nav-group">
            <span class="nav-group-title">Conta</span>
            <a
              class="nav-link"
              routerLink="/settings"
              routerLinkActive="active"
              (click)="closeDrawer()"
            >
              <app-icon name="settings" [size]="15" />
              <span>Perfil e Sessões</span>
            </a>
            <a class="nav-link" routerLink="/download" (click)="closeDrawer()">
              <app-icon name="download" [size]="15" />
              <span>Baixar Studio IDE</span>
            </a>
          </div>
        </nav>

        <div class="sidebar-footer">
          @if (auth.user(); as user) {
            <div class="user-row">
              <div class="avatar" aria-hidden="true">{{ userInitials() }}</div>
              <div class="user-chip">
                <div class="user-name">{{ user.displayName || user.email }}</div>
                <div class="user-email cj-muted">{{ user.email }}</div>
              </div>
              <div class="footer-icons">
                <button
                  type="button"
                  class="ghost-icon"
                  (click)="theme.toggle()"
                  [title]="theme.mode() === 'dark' ? 'Alternar para tema claro' : 'Alternar para tema escuro'"
                  [attr.aria-label]="theme.mode() === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro'"
                >
                  <app-icon [name]="theme.mode() === 'dark' ? 'sun' : 'moon'" [size]="15" />
                </button>
                <button
                  type="button"
                  class="ghost-icon danger"
                  (click)="logout()"
                  title="Sair"
                  aria-label="Sair"
                >
                  <app-icon name="logout" [size]="15" />
                </button>
              </div>
            </div>
          }
        </div>
      </aside>

      <div class="main-column">
        <header class="mobile-topbar">
          <button
            type="button"
            class="ghost-icon"
            (click)="toggleDrawer()"
            [attr.aria-expanded]="drawerOpen()"
            aria-label="Abrir menu de navegação"
          >
            <app-icon name="menu" [size]="18" />
          </button>
          <div class="topbar-brand">
            <img src="assets/creatingj-mascot.png" alt="" width="22" height="22" />
            <span>CreatingJ</span>
          </div>
        </header>

        <main class="content">
          @if (!network.online()) {
            <div class="offline-banner" role="alert">
              Sem conexão com a internet. Algumas ações aguardam reconexão com o servidor.
            </div>
          }
          <router-outlet />
        </main>
      </div>
    </div>
  `,
  styles: `
    .shell {
      display: grid;
      grid-template-columns: 232px minmax(0, 1fr);
      min-height: 100dvh;
      background: var(--cj-bg);
    }

    .sidebar {
      position: sticky;
      top: 0;
      height: 100dvh;
      display: flex;
      flex-direction: column;
      background: var(--cj-sidebar);
      border-right: 1px solid var(--cj-border);
      padding: 0.75rem 0.65rem;
      gap: 0.85rem;
      z-index: 40;
    }

    .brand {
      display: flex;
      align-items: center;
      gap: 0.6rem;
      padding: 0.25rem 0.45rem 0.65rem;
      border-bottom: 1px solid var(--cj-border);
    }

    .brand-mark {
      width: 30px;
      height: 30px;
      border-radius: 7px;
      display: grid;
      place-items: center;
      background: var(--cj-surface-elevated);
      border: 1px solid var(--cj-border);
      flex-shrink: 0;
    }

    .brand-logo {
      object-fit: contain;
    }

    .brand-copy {
      display: flex;
      align-items: center;
      gap: 0.45rem;
      min-width: 0;
      flex: 1;
    }

    .brand-name {
      font-weight: 600;
      font-size: 0.94rem;
      letter-spacing: -0.02em;
    }

    .brand-role {
      font-size: 0.62rem;
      font-weight: 600;
      letter-spacing: 0.05em;
      padding: 0.1rem 0.38rem;
      border-radius: 4px;
      background: var(--cj-primary-soft);
      color: var(--cj-primary);
      border: 1px solid var(--cj-primary-border);
    }

    .nav-groups {
      flex: 1;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 1.1rem;
    }

    .nav-group {
      display: flex;
      flex-direction: column;
      gap: 0.12rem;
    }

    .nav-group-title {
      font-size: 0.68rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--cj-text-muted);
      padding: 0 0.55rem 0.3rem;
    }

    .nav-link {
      position: relative;
      display: flex;
      align-items: center;
      gap: 0.58rem;
      min-height: 32px;
      padding: 0.32rem 0.6rem;
      border-radius: 6px;
      color: var(--cj-text-muted);
      font-weight: 500;
      font-size: 0.83rem;
      text-decoration: none;
      transition: background 0.12s ease, color 0.12s ease;
    }

    .nav-link:hover {
      background: var(--cj-surface-hover);
      color: var(--cj-text);
      text-decoration: none;
    }

    .nav-link.active {
      background: var(--cj-surface-elevated);
      color: var(--cj-text);
      font-weight: 500;
    }

    .nav-link.active::before {
      content: '';
      position: absolute;
      left: 0;
      top: 7px;
      bottom: 7px;
      width: 2px;
      border-radius: 999px;
      background: var(--cj-primary);
    }

    .sidebar-footer {
      border-top: 1px solid var(--cj-border);
      padding-top: 0.65rem;
    }

    .user-row {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.35rem 0.4rem;
      border-radius: 8px;
    }

    .avatar {
      width: 28px;
      height: 28px;
      border-radius: 6px;
      display: grid;
      place-items: center;
      font-size: 0.7rem;
      font-weight: 600;
      color: var(--cj-btn-primary-fg);
      background: var(--cj-btn-primary-bg);
      flex-shrink: 0;
    }

    .user-chip {
      min-width: 0;
      flex: 1;
    }

    .user-name {
      font-weight: 500;
      font-size: 0.8rem;
      line-height: 1.2;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .user-email {
      font-size: 0.7rem;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .footer-icons {
      display: inline-flex;
      align-items: center;
      gap: 0.15rem;
      flex-shrink: 0;
    }

    .ghost-icon {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 28px;
      height: 28px;
      border-radius: 6px;
      border: none;
      background: transparent;
      color: var(--cj-text-muted);
      cursor: pointer;
      transition: background 0.12s ease, color 0.12s ease;
    }

    .ghost-icon:hover {
      background: var(--cj-surface-hover);
      color: var(--cj-text);
    }

    .ghost-icon.danger:hover {
      background: var(--cj-danger-soft);
      color: var(--cj-danger);
    }

    .main-column {
      display: flex;
      flex-direction: column;
      min-width: 0;
      min-height: 100dvh;
    }

    .mobile-topbar {
      display: none;
      position: sticky;
      top: 0;
      z-index: 20;
      height: 50px;
      align-items: center;
      gap: 0.6rem;
      padding: 0 0.85rem;
      background: var(--cj-surface-glass);
      backdrop-filter: blur(12px);
      border-bottom: 1px solid var(--cj-border);
    }

    .topbar-brand {
      display: flex;
      align-items: center;
      gap: 0.45rem;
      font-weight: 600;
      font-size: 0.92rem;
    }

    .content {
      flex: 1;
      padding: 1.75rem 2rem;
      max-width: 1280px;
      width: 100%;
      margin: 0 auto;
    }

    /* Full-bleed edge-to-edge canvas for Chat */
    .content:has(app-chat) {
      padding: 0;
      max-width: none;
    }

    .offline-banner {
      margin: 0.75rem 1.25rem;
      padding: 0.65rem 0.9rem;
      border-radius: var(--cj-radius-sm);
      border: 1px solid var(--cj-warning-border);
      background: var(--cj-warning-soft);
      color: var(--cj-warning);
      font-size: 0.84rem;
      font-weight: 500;
    }

    .backdrop,
    .mobile-only {
      display: none;
    }

    @media (max-width: 900px) {
      .shell {
        grid-template-columns: minmax(0, 1fr);
      }

      .mobile-topbar {
        display: flex;
      }

      .mobile-only {
        display: inline-flex;
      }

      .sidebar {
        position: fixed;
        inset: 0 auto 0 0;
        width: min(272px, 84vw);
        transform: translateX(-105%);
        transition: transform 0.18s ease;
        box-shadow: var(--cj-shadow);
      }

      .shell.drawer-open .sidebar {
        transform: translateX(0);
      }

      .backdrop {
        display: block;
        position: fixed;
        inset: 0;
        z-index: 30;
        border: none;
        background: rgba(0, 0, 0, 0.55);
        cursor: pointer;
      }

      .content {
        padding: 1.1rem 0.9rem;
      }

      .content:has(app-chat) {
        padding: 0;
      }
    }
  `,
})
export class AppShellComponent {
  protected readonly auth = inject(AuthStore);
  protected readonly theme = inject(ThemeService);
  protected readonly network = inject(NetworkStatusService);
  protected readonly drawerOpen = signal(false);

  protected readonly userInitials = computed(() => {
    const user = this.auth.user();
    const source = (user?.displayName || user?.email || 'CJ').trim();
    const parts = source.split(/[\s@._-]+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return source.slice(0, 2).toUpperCase();
  });

  protected readonly memberItems: readonly NavItem[] = [
    { label: 'Chat IA', path: '/app/chat', icon: 'chat' },
    { label: 'Memórias', path: '/app/memories', icon: 'memory' },
    { label: 'Projetos e RAG', path: '/app/projects', icon: 'projects' },
    { label: 'Tarefas Remotas', path: '/app/tasks', icon: 'tasks' },
    { label: 'Dispositivos', path: '/app/devices', icon: 'devices' },
    { label: 'Meu Consumo', path: '/app/usage', icon: 'usage' },
  ];

  protected readonly adminItems: readonly NavItem[] = [
    { label: 'Usuários', path: '/admin/users', icon: 'users' },
    { label: 'Consumo Global', path: '/admin/usage', icon: 'analytics' },
  ];

  toggleDrawer(): void {
    this.drawerOpen.update((v) => !v);
  }

  closeDrawer(): void {
    this.drawerOpen.set(false);
  }

  logout(): void {
    this.closeDrawer();
    void this.auth.logout();
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.drawerOpen()) {
      this.closeDrawer();
    }
  }
}
