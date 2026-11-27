import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from './icon.component';

export interface Crumb {
  label: string;
  /** Lien (absent sur la page courante). */
  link?: string;
}

/**
 * En-tête de page IDENTIQUE partout : fil d'Ariane, titre, informations (légende) et actions.
 *   <app-page-header title="Projets" [crumbs]="[…]">
 *     <ng-container pageMeta> …légende… </ng-container>
 *     <ng-container pageActions> …boutons… </ng-container>
 *   </app-page-header>
 */
@Component({
  selector: 'app-page-header',
  imports: [RouterLink, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (crumbs().length) {
      <nav aria-label="Fil d’Ariane" class="mb-3 flex flex-wrap items-center gap-1.5 text-sm text-muted">
        @for (crumb of crumbs(); track $index; let last = $last) {
          @if (crumb.link && !last) {
            <a [routerLink]="crumb.link" class="rounded-md px-1.5 py-0.5 transition-colors hover:bg-surface-2 hover:text-ink">{{ crumb.label }}</a>
            <app-icon name="chevronRight" [size]="14" />
          } @else {
            <span class="rounded-md border border-line bg-surface px-2 py-0.5 font-medium text-ink" aria-current="page">{{ crumb.label }}</span>
          }
        }
      </nav>
    }
    <header class="flex flex-wrap items-start justify-between gap-4">
      <div class="flex min-w-0 items-start gap-3.5">
        <ng-content select="[pageLeading]" />
        <div class="min-w-0">
          <h1 class="truncate text-xl font-semibold tracking-tight">{{ title() }}</h1>
          <div class="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted empty:hidden">
            <ng-content select="[pageMeta]" />
          </div>
        </div>
      </div>
      <div class="flex flex-wrap items-center gap-2 empty:hidden"><ng-content select="[pageActions]" /></div>
    </header>
  `,
})
export class PageHeaderComponent {
  readonly title = input.required<string>();
  readonly crumbs = input<readonly Crumb[]>([]);
}
