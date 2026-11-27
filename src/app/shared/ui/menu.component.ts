import { ChangeDetectionStrategy, Component, ElementRef, HostListener, inject, input, output, signal } from '@angular/core';
import { IconComponent } from './icon.component';
import type { IconName } from './icons';

export interface MenuItem {
  id: string;
  label: string;
  icon?: IconName;
  danger?: boolean;
}

/**
 * Menu « ⋯ » d'actions de ligne / de carte (Détails, Ouvrir, Supprimer…).
 * Le menu est en position FIXE : il n'est jamais coupé par un conteneur qui défile.
 *   <app-menu [items]="items" (selected)="onAction($event, row)" />
 */
@Component({
  selector: 'app-menu',
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-flex' },
  template: `
    <button #trigger type="button" class="icon-btn" aria-haspopup="menu" [attr.aria-expanded]="pos() !== null"
            [attr.aria-label]="ariaLabel()" [title]="ariaLabel()" (click)="toggle(trigger, $event)">
      <app-icon name="more" [size]="16" />
    </button>
    @if (pos(); as p) {
      <div role="menu" class="fixed z-[90] w-48 rounded-xl border border-line bg-surface p-1 shadow-xl animate-pop"
           [style.left.px]="p.left" [style.top.px]="p.top" (click)="$event.stopPropagation()">
        @for (item of items(); track item.id) {
          <button type="button" role="menuitem"
                  class="flex h-8 w-full items-center gap-2.5 rounded-md px-2.5 text-left text-[13px] transition-colors"
                  [class]="item.danger ? 'text-danger hover:bg-danger/10' : 'text-ink hover:bg-surface-2'"
                  (click)="choose(item)">
            @if (item.icon) {
              <app-icon [name]="item.icon" [size]="15" />
            }
            {{ item.label }}
          </button>
        }
      </div>
    }
  `,
})
export class MenuComponent {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly items = input.required<readonly MenuItem[]>();
  readonly ariaLabel = input('Actions');
  readonly selected = output<string>();
  protected readonly pos = signal<{ left: number; top: number } | null>(null);

  protected toggle(trigger: HTMLElement, event: Event): void {
    event.stopPropagation();
    if (this.pos()) {
      this.pos.set(null);
      return;
    }
    const r = trigger.getBoundingClientRect();
    const height = this.items().length * 32 + 12;
    const top = r.bottom + 4 + height > window.innerHeight ? Math.max(8, r.top - height - 4) : r.bottom + 4;
    this.pos.set({ left: Math.max(8, r.right - 192), top });
  }

  protected choose(item: MenuItem): void {
    this.pos.set(null);
    this.selected.emit(item.id);
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (this.pos() && !this.host.nativeElement.contains(event.target as Node)) this.pos.set(null);
  }

  @HostListener('document:keydown.escape')
  @HostListener('window:resize')
  close(): void {
    this.pos.set(null);
  }
}
