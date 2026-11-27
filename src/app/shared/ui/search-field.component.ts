import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { IconComponent } from './icon.component';

/** Champ de recherche (barre d'outils). Double liaison : [(value)]="query". */
@Component({
  selector: 'app-search-field',
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block min-w-[200px] max-w-sm flex-1' },
  template: `
    <label class="flex h-9 items-center gap-2.5 rounded-lg border border-line bg-surface px-3 shadow-xs transition focus-within:border-ink focus-within:ring-4 focus-within:ring-ink/10">
      <app-icon name="search" [size]="16" class="text-muted" />
      <span class="sr-only">{{ placeholder() }}</span>
      <input
        type="search"
        class="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted"
        [placeholder]="placeholder()"
        [value]="value()"
        (input)="value.set($any($event.target).value)"
      />
    </label>
  `,
})
export class SearchFieldComponent {
  readonly placeholder = input('Rechercher');
  readonly value = model('');
}
