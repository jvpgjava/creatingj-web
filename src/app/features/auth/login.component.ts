import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthStore, sanitizeInternalReturnUrl } from '../../core/auth/auth.store';
import { normalizeApiError } from '../../core/errors/problem-detail';
import { ThemeService } from '../../core/layout/theme.service';
import { IconComponent } from '../../shared/ui/icon.component';

@Component({
  selector: 'app-login',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, IconComponent],
  template: `
    <main class="auth-page">
      <div class="top-action">
        <a routerLink="/download" class="cj-btn top-btn">Baixar Studio IDE</a>
        <button
          type="button"
          class="cj-btn top-btn"
          (click)="theme.toggle()"
          [attr.aria-label]="theme.mode() === 'dark' ? 'Tema claro' : 'Tema escuro'"
        >
          <app-icon [name]="theme.mode() === 'dark' ? 'sun' : 'moon'" [size]="14" />
        </button>
      </div>

      <section class="auth-card" aria-labelledby="login-heading">
        <div class="auth-hero">
          <div class="logo-tile">
            <img
              src="assets/creatingj-mascot.png"
              alt="CreatingJ"
              class="auth-mascot"
              width="34"
              height="34"
            />
          </div>
          <h1 id="login-heading">Entrar no CreatingJ</h1>
          <p class="auth-tagline">Não existe limite para sua imaginação.</p>
        </div>

        @if (errorMessage(); as error) {
          <div class="auth-alert" role="alert">{{ error }}</div>
        }

        <form [formGroup]="form" (ngSubmit)="submit()" novalidate class="auth-form">
          <div>
            <label for="email" class="cj-label">E-mail</label>
            <input
              id="email"
              type="email"
              formControlName="email"
              class="cj-input"
              autocomplete="email"
              placeholder="voce@empresa.com"
            />
          </div>

          <div>
            <label for="password" class="cj-label">Senha</label>
            <input
              id="password"
              type="password"
              formControlName="password"
              class="cj-input"
              autocomplete="current-password"
              placeholder="••••••••••••"
            />
          </div>

          <button
            type="submit"
            class="cj-btn cj-btn-primary auth-submit"
            [disabled]="submitting() || form.invalid"
          >
            {{ submitting() ? 'Entrando...' : 'Continuar' }}
          </button>
        </form>

        <nav class="auth-links" aria-label="Ações de conta">
          <a routerLink="/activate">Ativar convite</a>
          <span class="sep" aria-hidden="true">·</span>
          <a routerLink="/reset-password">Esqueci minha senha</a>
        </nav>
      </section>
    </main>
  `,
  styles: `
    .auth-page {
      min-height: 100dvh;
      display: grid;
      place-items: center;
      padding: 1.5rem;
      position: relative;
      background-color: var(--cj-bg);
      background-image: radial-gradient(var(--cj-border-strong) 1px, transparent 1px);
      background-size: 24px 24px;
    }

    .top-action {
      position: fixed;
      top: 1.1rem;
      right: 1.25rem;
      display: flex;
      gap: 0.45rem;
    }

    .top-btn {
      min-height: 32px;
      padding: 0.3rem 0.7rem;
      font-size: 0.8rem;
    }

    .auth-card {
      width: 100%;
      max-width: 376px;
      padding: 2rem 1.85rem 1.65rem;
      background: var(--cj-surface);
      border: 1px solid var(--cj-border-strong);
      border-radius: 12px;
      box-shadow: var(--cj-specular), var(--cj-shadow);
      display: flex;
      flex-direction: column;
      gap: 1.25rem;
    }

    .auth-hero {
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.4rem;
    }

    .logo-tile {
      width: 48px;
      height: 48px;
      border-radius: 11px;
      display: grid;
      place-items: center;
      background: var(--cj-surface-elevated);
      border: 1px solid var(--cj-border-strong);
      margin-bottom: 0.25rem;
    }

    .logo-tile img {
      object-fit: contain;
    }

    h1 {
      margin: 0;
      font-size: 1.28rem;
      font-weight: 600;
      letter-spacing: -0.025em;
    }

    .auth-tagline {
      margin: 0;
      font-size: 0.84rem;
      color: var(--cj-text-muted);
      max-width: 280px;
    }

    .auth-alert {
      padding: 0.62rem 0.8rem;
      border-radius: var(--cj-radius-sm);
      border: 1px solid var(--cj-danger-border);
      background: var(--cj-danger-soft);
      color: var(--cj-danger);
      font-size: 0.82rem;
    }

    .auth-form {
      display: flex;
      flex-direction: column;
      gap: 0.85rem;
    }

    .auth-submit {
      min-height: 38px;
      width: 100%;
      margin-top: 0.25rem;
    }

    .auth-links {
      display: flex;
      justify-content: center;
      align-items: center;
      gap: 0.6rem;
      padding-top: 0.75rem;
      border-top: 1px solid var(--cj-border);
      font-size: 0.8rem;
      color: var(--cj-text-muted);
    }

    .auth-links a {
      color: var(--cj-text-secondary);
    }

    .auth-links a:hover {
      color: var(--cj-text);
    }

    .sep {
      opacity: 0.45;
    }
  `,
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthStore);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  protected readonly theme = inject(ThemeService);

  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
  });

  async submit(): Promise<void> {
    if (this.form.invalid || this.submitting()) {
      return;
    }
    this.submitting.set(true);
    this.errorMessage.set(null);
    const { email, password } = this.form.getRawValue();
    try {
      await this.auth.login(email.trim(), password);
      const returnUrl = sanitizeInternalReturnUrl(
        this.route.snapshot.queryParamMap.get('returnUrl')
      );
      await this.router.navigateByUrl(returnUrl);
    } catch (error) {
      this.errorMessage.set(normalizeApiError(error).message);
    } finally {
      this.submitting.set(false);
    }
  }
}
