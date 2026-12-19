import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type BadgeTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

@Component({
  selector: 'app-status-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="badge" [attr.data-tone]="tone()">
      <span class="dot" aria-hidden="true"></span>
      <span>{{ label() }}</span>
    </span>
  `,
  styles: `
    .badge {
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
      padding: 0.18rem 0.55rem;
      border-radius: 6px;
      font-size: 0.72rem;
      font-weight: 500;
      letter-spacing: 0.01em;
      border: 1px solid var(--cj-border);
      background: var(--cj-surface-elevated);
      color: var(--cj-text-secondary);
      white-space: nowrap;
    }

    .dot {
      width: 6px;
      height: 6px;
      border-radius: 999px;
      background: var(--cj-text-muted);
      flex-shrink: 0;
    }

    .badge[data-tone='info'] {
      border-color: var(--cj-primary-border);
      background: var(--cj-primary-soft);
      color: var(--cj-primary);
    }
    .badge[data-tone='info'] .dot {
      background: var(--cj-primary);
    }

    .badge[data-tone='success'] {
      border-color: var(--cj-success-border);
      background: var(--cj-success-soft);
      color: var(--cj-success);
    }
    .badge[data-tone='success'] .dot {
      background: var(--cj-success);
    }

    .badge[data-tone='warning'] {
      border-color: var(--cj-warning-border);
      background: var(--cj-warning-soft);
      color: var(--cj-warning);
    }
    .badge[data-tone='warning'] .dot {
      background: var(--cj-warning);
    }

    .badge[data-tone='danger'] {
      border-color: var(--cj-danger-border);
      background: var(--cj-danger-soft);
      color: var(--cj-danger);
    }
    .badge[data-tone='danger'] .dot {
      background: var(--cj-danger);
    }
  `,
})
export class StatusBadgeComponent {
  readonly label = input.required<string>();
  readonly tone = input<BadgeTone>('neutral');
}
