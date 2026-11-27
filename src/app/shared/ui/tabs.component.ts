import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { IconComponent } from './icon.component';
import type { IconName } from './icons';

export interface TabItem {
  id: string;
  label: string;
  icon?: IconName;
  /** Petit compteur à droite du libellé. */
  count?: number;
}

/**
 * Onglets segmentés : SERVENT AUSSI de sélecteur de vue (Tableau / Kanban / Chronologie, Cartes / Liste…).
 *   <app-tabs [tabs]="views" [(value)]="view" ariaLabel="Mode d’affichage" />
 */
@Component({
  selector: 'app-tabs',
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-flex max-w-full' },
  template: `
    <div role="tablist" [attr.aria-label]="ariaLabel()" class="scroll-thin inline-flex max-w-full gap-0.5 overflow-x-auto rounded-lg bg-surface-2 p-1">
      @for (tab of tabs(); track tab.id) {
        <button
          type="button"
          role="tab"
          [attr.aria-selected]="value() === tab.id"
          class="flex h-7 shrink-0 items-center gap-1.5 rounded-md px-3 text-[13px] font-medium transition-colors"
          [class]="value() === tab.id ? 'bg-surface text-ink shadow-xs' : 'text-muted hover:text-ink'"
          (click)="value.set(tab.id)"
        >
          @if (tab.icon) {
            <app-icon [name]="tab.icon" [size]="15" />
          }
          {{ tab.label }}
          @if (tab.count !== undefined) {
            <span class="grid min-w-4 place-items-center rounded bg-surface-2 px-1 text-[11px] leading-4 text-muted">{{ tab.count }}</span>
          }
        </button>
      }
    </div>
  `,
})
export class TabsComponent {
  readonly tabs = input.required<readonly TabItem[]>();
  readonly value = model.required<string>();
  readonly ariaLabel = input('Onglets');
}
