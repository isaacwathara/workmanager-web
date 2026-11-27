import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { EmptyStateComponent } from '../../shared/ui/empty-state.component';
import { PRIORITY_META, WORK_STATUS_META } from './project.meta';
import { ProjectTask, WorkStatus } from './project.model';

const DAY = 86_400_000;
const DAY_WIDTH = 30;

type Row = { kind: 'section'; label: string } | { kind: 'task'; task: ProjectTask; offset: number; span: number };

/** Couleur de barre par statut (couleurs sémantiques, adaptées aux deux thèmes). */
const BAR: Record<WorkStatus, string> = {
  todo: 'tag-gray ring-1 ring-line',
  'in-progress': 'tag-blue ring-1 ring-info/30',
  'in-review': 'tag-amber ring-1 ring-warning/30',
  done: 'tag-green ring-1 ring-success/30',
};

const toUtc = (iso: string): number => Date.parse(`${iso}T00:00:00Z`);

/**
 * Vue « Chronologie » (Gantt) : une barre par tâche, regroupées par section, avec repère « aujourd'hui ».
 * Clic sur une barre ou un libellé = détails de la tâche.
 */
@Component({
  selector: 'app-task-timeline',
  imports: [DatePipe, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (tasks().length === 0) {
      <app-empty-state icon="timeline" title="Rien à afficher" text="Aucune tâche ne correspond à votre recherche ou aux filtres actifs." />
    } @else {
      <div class="scroll-thin overflow-auto p-4 sm:p-6">
        <div class="flex min-w-max overflow-hidden rounded-xl border border-line">
          <!-- Colonne fixe : libellés -->
          <div class="sticky left-0 z-10 w-60 shrink-0 border-r border-line bg-surface">
            <div class="flex h-14 items-end border-b border-line bg-surface-2/60 px-3 pb-2 text-xs font-medium uppercase tracking-wide text-muted">Tâche</div>
            @for (row of rows(); track $index) {
              @if (row.kind === 'section') {
                <div class="flex h-9 items-center bg-surface-2/40 px-3 text-xs font-semibold uppercase tracking-wide text-muted">{{ row.label }}</div>
              } @else {
                <button type="button" class="flex h-11 w-full items-center truncate border-t border-line/70 px-3 text-left text-sm transition-colors hover:bg-surface-2/70"
                        (click)="open.emit(row.task)">
                  <span class="truncate" [class.text-muted]="row.task.status === 'done'">{{ row.task.title }}</span>
                </button>
              }
            }
          </div>

          <!-- Grille des jours -->
          <div class="relative" [style.width.px]="width()">
            <div class="h-14 border-b border-line bg-surface-2/60">
              <div class="flex h-7 border-b border-line/70">
                @for (m of months(); track m.label) {
                  <div class="truncate border-r border-line/70 px-2 text-xs font-medium capitalize leading-7" [style.width.px]="m.width">{{ m.label }}</div>
                }
              </div>
              <div class="flex h-7">
                @for (d of days(); track d.time) {
                  <div class="grid shrink-0 place-items-center text-[11px] text-muted" [style.width.px]="dayWidth"
                       [class]="d.weekend ? 'bg-surface-2' : ''">{{ d.day }}</div>
                }
              </div>
            </div>

            <!-- Colonnes du week-end en fond + repère aujourd'hui -->
            <div class="pointer-events-none absolute inset-x-0 bottom-0 top-14 flex" aria-hidden="true">
              @for (d of days(); track d.time) {
                <div class="shrink-0 border-r border-line/40" [style.width.px]="dayWidth" [class]="d.weekend ? 'bg-surface-2/50' : ''"></div>
              }
            </div>
            @if (todayOffset() !== null) {
              <div class="pointer-events-none absolute bottom-0 top-14 z-[5] w-px bg-danger" [style.left.px]="todayOffset()!" aria-hidden="true">
                <span class="absolute -top-0.5 left-1 rounded bg-danger px-1 text-[10px] font-medium text-white">Aujourd’hui</span>
              </div>
            }

            @for (row of rows(); track $index) {
              @if (row.kind === 'section') {
                <div class="relative h-9 bg-surface-2/40"></div>
              } @else {
                <div class="relative h-11 border-t border-line/70">
                  <button type="button"
                          class="absolute top-2 flex h-7 items-center overflow-hidden rounded-md px-2 text-left text-xs font-medium transition hover:brightness-95"
                          [class]="bar[row.task.status]"
                          [style.left.px]="row.offset * dayWidth" [style.width.px]="row.span * dayWidth - 2"
                          [attr.aria-label]="row.task.title + ', du ' + row.task.startDate + ' au ' + row.task.dueDate"
                          [title]="row.task.title + ' — ' + statusMeta[row.task.status].label + ' · ' + priorityMeta[row.task.priority].label"
                          (click)="open.emit(row.task)">
                    <span class="truncate">{{ row.task.title }}</span>
                  </button>
                </div>
              }
            }
          </div>
        </div>
        <p class="mt-3 text-xs text-muted">Période affichée : {{ rangeStart() | date: 'd MMM y' }} → {{ rangeEnd() | date: 'd MMM y' }}</p>
      </div>
    }
  `,
})
export class TaskTimelineComponent {
  readonly tasks = input.required<readonly ProjectTask[]>();
  readonly open = output<ProjectTask>();

  protected readonly dayWidth = DAY_WIDTH;
  protected readonly bar = BAR;
  protected readonly statusMeta = WORK_STATUS_META;
  protected readonly priorityMeta = PRIORITY_META;

  /** Bornes : première date de début → dernière échéance, avec une marge de 2 jours. */
  private readonly range = computed(() => {
    const list = this.tasks();
    if (!list.length) return { start: 0, end: 0 };
    const start = Math.min(...list.map((t) => toUtc(t.startDate))) - 2 * DAY;
    const end = Math.max(...list.map((t) => toUtc(t.dueDate))) + 2 * DAY;
    return { start, end };
  });
  protected readonly rangeStart = computed(() => new Date(this.range().start));
  protected readonly rangeEnd = computed(() => new Date(this.range().end));

  protected readonly days = computed(() => {
    const { start, end } = this.range();
    const count = Math.max(1, Math.round((end - start) / DAY) + 1);
    return Array.from({ length: count }, (_, i) => {
      const date = new Date(start + i * DAY);
      return { time: start + i * DAY, day: date.getUTCDate(), month: date.getUTCMonth(), year: date.getUTCFullYear(), weekend: [0, 6].includes(date.getUTCDay()) };
    });
  });
  protected readonly width = computed(() => this.days().length * DAY_WIDTH);

  protected readonly months = computed(() => {
    const out: { label: string; width: number }[] = [];
    let key = '';
    for (const d of this.days()) {
      const k = `${d.year}-${d.month}`;
      if (k !== key) {
        key = k;
        out.push({ label: new Date(Date.UTC(d.year, d.month, 1)).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric', timeZone: 'UTC' }), width: 0 });
      }
      out[out.length - 1].width += DAY_WIDTH;
    }
    return out;
  });

  protected readonly todayOffset = computed<number | null>(() => {
    const today = toUtc(new Date().toISOString().slice(0, 10));
    const { start, end } = this.range();
    return today >= start && today <= end ? Math.round((today - start) / DAY) * DAY_WIDTH + DAY_WIDTH / 2 : null;
  });

  protected readonly rows = computed<Row[]>(() => {
    const { start } = this.range();
    const sections = new Map<string, ProjectTask[]>();
    for (const t of this.tasks()) sections.set(t.section, [...(sections.get(t.section) ?? []), t]);
    const out: Row[] = [];
    for (const [label, list] of sections) {
      out.push({ kind: 'section', label });
      for (const task of list) {
        const offset = Math.round((toUtc(task.startDate) - start) / DAY);
        const span = Math.max(1, Math.round((toUtc(task.dueDate) - toUtc(task.startDate)) / DAY) + 1);
        out.push({ kind: 'task', task, offset, span });
      }
    }
    return out;
  });
}
