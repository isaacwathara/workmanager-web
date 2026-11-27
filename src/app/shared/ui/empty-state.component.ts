import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { IconComponent } from './icon.component';
import type { IconName } from './icons';

/** État vide (aucun résultat, aucune tâche…). Un bouton d'action peut être projeté. */
@Component({
  selector: 'app-empty-state',
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mx-auto flex max-w-sm flex-col items-center gap-2 px-6 py-12 text-center">
      <span class="grid size-11 place-items-center rounded-xl bg-surface-2 text-muted"><app-icon [name]="icon()" [size]="20" /></span>
      <h3 class="text-sm font-semibold">{{ title() }}</h3>
      @if (text()) {
        <p class="text-sm text-muted">{{ text() }}</p>
      }
      <div class="mt-2 empty:hidden"><ng-content /></div>
    </div>
  `,
})
export class EmptyStateComponent {
  readonly icon = input<IconName>('search');
  readonly title = input.required<string>();
  readonly text = input('');
}
