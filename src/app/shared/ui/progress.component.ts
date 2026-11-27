import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/** Barre d'avancement. Noire en cours, verte à 100 %. <app-progress [value]="project.progress" /> */
@Component({
  selector: 'app-progress',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div class="flex items-center gap-3">
      <div class="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuemin="0" aria-valuemax="100"
           [attr.aria-valuenow]="clamped()" [attr.aria-label]="label()">
        <div class="h-full rounded-full transition-[width] duration-300" [class]="clamped() >= 100 ? 'bg-success' : 'bg-primary'" [style.width.%]="clamped()"></div>
      </div>
      @if (showValue()) {
        <span class="w-9 shrink-0 text-right text-xs tabular-nums text-muted">{{ clamped() }} %</span>
      }
    </div>
  `,
})
export class ProgressComponent {
  readonly value = input.required<number>();
  readonly label = input('Avancement');
  readonly showValue = input(true);
  protected readonly clamped = computed(() => Math.max(0, Math.min(100, Math.round(this.value()))));
}
