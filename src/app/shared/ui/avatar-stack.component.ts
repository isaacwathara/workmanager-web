import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { AvatarComponent, Gender } from './avatar.component';

export interface AvatarPerson {
  name: string;
  gender: Gender | null;
}

/** Pile d'avatars qui se chevauchent + « +N ». <app-avatar-stack [people]="members" [max]="3" /> */
@Component({
  selector: 'app-avatar-stack',
  imports: [AvatarComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-flex items-center' },
  template: `
    <span class="flex -space-x-2">
      @for (p of shown(); track p.name) {
        <app-avatar [name]="p.name" [gender]="p.gender" [size]="size()" class="ring-2 ring-surface" />
      }
      @if (extra() > 0) {
        <span class="inline-grid shrink-0 place-items-center rounded-full bg-surface-2 text-[11px] font-semibold text-muted ring-2 ring-surface"
              [class]="size() === 'sm' ? 'size-7' : 'size-9'">+{{ extra() }}</span>
      }
    </span>
  `,
})
export class AvatarStackComponent {
  readonly people = input.required<readonly AvatarPerson[]>();
  readonly max = input(3);
  readonly size = input<'sm' | 'md'>('sm');

  protected readonly shown = computed(() => this.people().slice(0, this.max()));
  protected readonly extra = computed(() => Math.max(0, this.people().length - this.max()));
}
