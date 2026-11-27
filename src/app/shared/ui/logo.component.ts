import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Logo (fichiers dans /public/assets/img).
 * Deux variantes : version sombre sur fond clair, version sauge sur fond sombre.
 * Le basculement est fait en CSS (classes `dark:`), sans logique TypeScript.
 */
@Component({
  selector: 'app-logo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'relative block shrink-0',
    '[style.width.px]': 'size()',
    '[style.height.px]': 'size()',
  },
  template: `
    <img src="assets/img/logo-noir.png" alt="WorkManager" class="absolute inset-0 size-full object-contain dark:hidden" />
    <img src="assets/img/logo.png" alt="WorkManager" class="absolute inset-0 hidden size-full object-contain dark:block" />
  `,
})
export class LogoComponent {
  readonly size = input(32);
}
