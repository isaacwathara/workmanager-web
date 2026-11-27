import { ChangeDetectionStrategy, Component, computed, input, model, signal } from '@angular/core';
import { AvatarComponent, Gender } from './avatar.component';
import { IconComponent } from './icon.component';
import { TagComponent } from './tag.component';

export interface PickerMember {
  id: string;
  name: string;
  gender: Gender | null;
  subtitle?: string;
}

/**
 * Sélecteur de personnes : étiquettes retirables + bouton « + » qui déplie une liste filtrable.
 *   <app-member-picker [members]="members()" [(value)]="memberIds" />
 */
@Component({
  selector: 'app-member-picker',
  imports: [AvatarComponent, IconComponent, TagComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div class="flex flex-wrap items-center gap-1.5">
      @for (m of selectedMembers(); track m.id) {
        <app-tag [label]="m.name" [removable]="true" (removed)="toggle(m.id)" />
      }
      <button type="button" class="grid size-7 place-items-center rounded-md border border-dashed border-line text-muted transition-colors hover:bg-surface-2 hover:text-ink"
              [attr.aria-expanded]="open()" aria-label="Ajouter une personne" title="Ajouter une personne" (click)="open.set(!open())">
        <app-icon name="plus" [size]="14" />
      </button>
    </div>

    @if (open()) {
      <div class="mt-2 rounded-lg border border-line bg-surface p-2 shadow-xs">
        <input class="input-base mb-2 h-9" type="search" placeholder="Rechercher une personne" [value]="query()"
               (input)="query.set($any($event.target).value)" aria-label="Rechercher une personne" />
        <ul class="scroll-thin max-h-48 space-y-0.5 overflow-y-auto">
          @for (m of filtered(); track m.id) {
            <li>
              <button type="button" class="flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-sm transition-colors hover:bg-surface-2"
                      [attr.aria-pressed]="isSelected(m.id)" (click)="toggle(m.id)">
                <app-avatar [name]="m.name" [gender]="m.gender" size="sm" />
                <span class="min-w-0 flex-1">
                  <span class="block truncate">{{ m.name }}</span>
                  @if (m.subtitle) {
                    <span class="block truncate text-xs text-muted">{{ m.subtitle }}</span>
                  }
                </span>
                @if (isSelected(m.id)) {
                  <app-icon name="check" [size]="16" />
                }
              </button>
            </li>
          } @empty {
            <li class="px-2 py-3 text-center text-sm text-muted">Aucun résultat</li>
          }
        </ul>
      </div>
    }
  `,
})
export class MemberPickerComponent {
  readonly members = input.required<readonly PickerMember[]>();
  readonly value = model<readonly string[]>([]);

  protected readonly open = signal(false);
  protected readonly query = signal('');

  protected readonly selectedMembers = computed(() =>
    this.value().map((id) => this.members().find((m) => m.id === id)).filter((m): m is PickerMember => !!m),
  );
  protected readonly filtered = computed(() => {
    const q = this.query().trim().toLowerCase();
    return this.members()
      .filter((m) => !q || `${m.name} ${m.subtitle ?? ''}`.toLowerCase().includes(q))
      .slice(0, 40);
  });

  protected isSelected(id: string): boolean {
    return this.value().includes(id);
  }

  protected toggle(id: string): void {
    this.value.update((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));
  }
}
