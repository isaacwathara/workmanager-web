import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { IconComponent } from './icon.component';

export type TagColor = 'blue' | 'green' | 'amber' | 'violet' | 'red' | 'gray' | 'auto';
const CLASSES: Record<Exclude<TagColor, 'auto'>, string> = {
  blue: 'tag-blue', green: 'tag-green', amber: 'tag-amber', violet: 'tag-violet', red: 'tag-red', gray: 'tag-gray',
};
const CYCLE: Exclude<TagColor, 'auto' | 'gray' | 'red'>[] = ['blue', 'green', 'amber', 'violet'];

/** Couleur stable d'un libellé (« Kiara Laras » aura toujours la même teinte). */
export function colorOf(label: string): Exclude<TagColor, 'auto'> {
  let hash = 0;
  for (const ch of label) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return CYCLE[hash % CYCLE.length];
}

/**
 * Étiquette pastel (personne assignée, tag) avec croix de suppression optionnelle.
 *   <app-tag label="Kiara Laras" [removable]="true" (removed)="…" />
 */
@Component({
  selector: 'app-tag',
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'pill gap-1.5 px-2.5 py-1 text-[13px]', '[class]': 'toneClass()' },
  template: `
    <span class="truncate">{{ label() }}</span>
    @if (removable()) {
      <button type="button" class="grid place-items-center opacity-70 transition hover:opacity-100"
              [attr.aria-label]="'Retirer ' + label()" (click)="removed.emit(); $event.stopPropagation()">
        <app-icon name="x" [size]="12" [stroke]="2.2" />
      </button>
    }
  `,
})
export class TagComponent {
  readonly label = input.required<string>();
  readonly color = input<TagColor>('auto');
  readonly removable = input(false);
  readonly removed = output<void>();

  protected readonly toneClass = computed(() => {
    const c = this.color();
    return CLASSES[c === 'auto' ? colorOf(this.label()) : c];
  });
}
