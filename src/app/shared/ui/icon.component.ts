import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { HugeiconsIconComponent } from '@hugeicons/angular';
import { CUSTOM_ICONS, ICONS, IconName } from './icons';

type HugeIcon = (typeof ICONS)[keyof typeof ICONS];

/**
 * Affiche une icône : <app-icon name="search" [size]="18" />.
 * Source = pack Hugeicons (ICONS) ou tracé SVG maison (CUSTOM_ICONS), le parent n'a pas à le savoir.
 * Hérite de la couleur du texte (currentColor) : elle suit donc le thème et les états hover.
 */
@Component({
  selector: 'app-icon',
  imports: [HugeiconsIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-flex shrink-0' },
  template: `
    @if (paths(); as list) {
      <svg [attr.width]="size()" [attr.height]="size()" viewBox="0 0 24 24" fill="none" stroke="currentColor"
           [attr.stroke-width]="stroke()" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        @for (d of list; track d) {
          <path [attr.d]="d" />
        }
      </svg>
    } @else {
      <hugeicons-icon [icon]="icon()!" [size]="size()" [strokeWidth]="stroke()" color="currentColor" />
    }
  `,
})
export class IconComponent {
  readonly name = input.required<IconName>();
  readonly size = input(18);
  readonly stroke = input(1.6);

  protected readonly paths = computed<readonly string[] | null>(() => {
    const n = this.name();
    return n in CUSTOM_ICONS ? CUSTOM_ICONS[n as keyof typeof CUSTOM_ICONS] : null;
  });
  protected readonly icon = computed<HugeIcon | null>(() => {
    const n = this.name();
    return n in ICONS ? ICONS[n as keyof typeof ICONS] : null;
  });
}
