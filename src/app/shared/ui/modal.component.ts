import { CdkTrapFocus } from '@angular/cdk/a11y';
import { ChangeDetectionStrategy, Component, HostListener, computed, input, output } from '@angular/core';
import { IconComponent } from './icon.component';
import { registerOverlay } from './overlay-stack';

export type ModalSize = 'sm' | 'md' | 'lg';
const SIZES: Record<ModalSize, string> = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl' };

/**
 * Fenêtre modale générique (création, édition, confirmation).
 *   @if (open()) { <app-modal title="…" (closed)="open.set(false)"> … </app-modal> }
 * - Focus piégé (CDK), fermeture par Échap (couche du dessus seulement) ou clic sur le fond.
 * - Actions d'en-tête (étoile, lien…) : projeter avec [modalActions].
 * - Pied : projeter avec [modalFooter] (boutons Annuler / Enregistrer alignés à droite).
 */
@Component({
  selector: 'app-modal',
  imports: [IconComponent, CdkTrapFocus],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="fixed inset-0 grid place-items-center overflow-y-auto bg-black/40 p-4 backdrop-blur-[2px] animate-fade"
         [class]="elevated() ? 'z-[80]' : 'z-[70]'" (click)="closed.emit()">
      <div
        role="dialog"
        aria-modal="true"
        cdkTrapFocus
        [cdkTrapFocusAutoCapture]="true"
        [attr.aria-label]="title()"
        class="flex max-h-[92dvh] w-full flex-col rounded-2xl border border-line bg-surface shadow-2xl animate-pop"
        [class]="widthClass()"
        (click)="$event.stopPropagation()"
      >
        <header class="flex items-start justify-between gap-3 px-6 pb-2 pt-5">
          <div class="min-w-0">
            <h2 class="truncate text-base font-semibold tracking-tight">{{ title() }}</h2>
            @if (subtitle()) {
              <p class="truncate text-sm text-muted">{{ subtitle() }}</p>
            }
          </div>
          <div class="flex shrink-0 items-center gap-1.5">
            <ng-content select="[modalActions]" />
            <button type="button" class="icon-btn" aria-label="Fermer" title="Fermer" (click)="closed.emit()">
              <app-icon name="x" [size]="16" />
            </button>
          </div>
        </header>
        <div class="scroll-thin min-h-0 flex-1 overflow-y-auto px-6 py-3"><ng-content /></div>
        <footer class="border-t border-line px-6 py-4 empty:hidden"><ng-content select="[modalFooter]" /></footer>
      </div>
    </div>
  `,
})
export class ModalComponent {
  readonly title = input.required<string>();
  readonly subtitle = input('');
  readonly size = input<ModalSize>('md');
  /** Au-dessus des autres superpositions (confirmations). */
  readonly elevated = input(false);
  readonly closed = output<void>();

  protected readonly widthClass = computed(() => SIZES[this.size()]);
  private readonly overlay = registerOverlay();

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.overlay.isTop()) this.closed.emit();
  }
}
