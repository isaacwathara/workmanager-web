import { CdkTrapFocus } from '@angular/cdk/a11y';
import { ChangeDetectionStrategy, Component, HostListener, computed, inject, input, output } from '@angular/core';
import { Router } from '@angular/router';
import { IconComponent } from './icon.component';
import { registerOverlay } from './overlay-stack';

export type DrawerSize = 'md' | 'lg';
const SIZES: Record<DrawerSize, string> = { md: 'max-w-md', lg: 'max-w-xl' };

/**
 * Tiroir latéral = VERSION RÉDUITE d'une page de détails.
 *   @if (selected(); as item) {
 *     <app-drawer [title]="item.name" [expandTo]="['/membres', item.id]" (closed)="selected.set(null)"> … </app-drawer>
 *   }
 * - `expandTo` : affiche le bouton « Ouvrir en pleine page » qui ferme le tiroir et navigue vers la vraie page.
 * - Actions d'en-tête : [drawerActions]. Pied (boutons) : [drawerFooter].
 */
@Component({
  selector: 'app-drawer',
  imports: [IconComponent, CdkTrapFocus],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="fixed inset-0 z-[60] bg-black/40 backdrop-blur-[2px] animate-fade" (click)="closed.emit()">
      <aside
        role="dialog"
        aria-modal="true"
        cdkTrapFocus
        [cdkTrapFocusAutoCapture]="true"
        [attr.aria-label]="title()"
        class="absolute inset-y-2 right-2 flex w-[calc(100%-1rem)] flex-col rounded-2xl border border-line bg-surface shadow-2xl animate-slide"
        [class]="widthClass()"
        (click)="$event.stopPropagation()"
      >
        <header class="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          <div class="min-w-0">
            <h2 class="truncate text-base font-semibold tracking-tight">{{ title() }}</h2>
            @if (subtitle()) {
              <p class="truncate text-sm text-muted">{{ subtitle() }}</p>
            }
          </div>
          <div class="flex shrink-0 items-center gap-1.5">
            <ng-content select="[drawerActions]" />
            @if (expandTo()) {
              <button type="button" class="icon-btn" aria-label="Ouvrir en pleine page" title="Ouvrir en pleine page" (click)="expand()">
                <app-icon name="maximize" [size]="15" />
              </button>
            }
            <button type="button" class="icon-btn" aria-label="Fermer" title="Fermer" (click)="closed.emit()">
              <app-icon name="x" [size]="16" />
            </button>
          </div>
        </header>
        <div class="scroll-thin min-h-0 flex-1 overflow-y-auto px-5 py-5"><ng-content /></div>
        <footer class="border-t border-line px-5 py-3.5 empty:hidden"><ng-content select="[drawerFooter]" /></footer>
      </aside>
    </div>
  `,
})
export class DrawerComponent {
  private readonly router = inject(Router);

  readonly title = input.required<string>();
  readonly subtitle = input('');
  readonly size = input<DrawerSize>('md');
  /** Cible de la page complète : tableau de commandes du router (['/projets', id]) ou URL. */
  readonly expandTo = input<readonly unknown[] | string | null>(null);
  readonly closed = output<void>();

  protected readonly widthClass = computed(() => SIZES[this.size()]);
  private readonly overlay = registerOverlay();

  /** Ferme le tiroir puis ouvre la page complète du même élément. */
  protected expand(): void {
    const target = this.expandTo();
    if (!target) return;
    this.closed.emit();
    if (typeof target === 'string') void this.router.navigateByUrl(target);
    else void this.router.navigate([...target]);
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.overlay.isTop()) this.closed.emit();
  }
}
