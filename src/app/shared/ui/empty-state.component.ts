import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-empty-state',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="empty-state">
      @if (showMascot()) {
        <div class="mascot-wrap">
          <img
            src="assets/creatingj-mascot.png"
            alt="CreatingJ"
            class="mascot"
            width="56"
            height="56"
          />
        </div>
      }
      <h3>{{ title() }}</h3>
      <p class="cj-muted">{{ description() }}</p>
      <ng-content />
    </div>
  `,
  styles: `
    .empty-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      padding: 2.75rem 1.5rem;
      border: 1px dashed var(--cj-border-strong);
      border-radius: var(--cj-radius);
      background: var(--cj-surface);
      gap: 0.45rem;
    }

    .mascot-wrap {
      width: 68px;
      height: 68px;
      border-radius: 14px;
      display: grid;
      place-items: center;
      background: var(--cj-surface-elevated);
      border: 1px solid var(--cj-border);
      margin-bottom: 0.4rem;
    }

    .mascot {
      object-fit: contain;
    }

    h3 {
      margin: 0;
      font-size: 0.98rem;
      font-weight: 600;
      letter-spacing: -0.015em;
    }

    p {
      margin: 0 0 0.35rem;
      max-width: 420px;
      font-size: 0.86rem;
    }
  `,
})
export class EmptyStateComponent {
  readonly title = input.required<string>();
  readonly description = input.required<string>();
  readonly showMascot = input(false);
}
