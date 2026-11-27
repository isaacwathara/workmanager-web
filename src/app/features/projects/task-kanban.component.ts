import { CdkDrag, CdkDragDrop, CdkDropList, CdkDropListGroup, moveItemInArray, transferArrayItem } from '@angular/cdk/drag-drop';
import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, input, linkedSignal, output } from '@angular/core';
import { AvatarStackComponent } from '../../shared/ui/avatar-stack.component';
import { BadgeComponent } from '../../shared/ui/badge.component';
import { IconComponent } from '../../shared/ui/icon.component';
import { EmployeesService } from '../team/shared/employees.service';
import { PRIORITY_META, WORK_STATUSES, WORK_STATUS_META } from './project.meta';
import { ProjectTask, WorkStatus, isLate } from './project.model';
import { TaskCreateRequest, TaskMove } from './task-views';

interface Column {
  status: WorkStatus;
  tasks: ProjectTask[];
}

/**
 * Vue « Kanban » : une colonne par statut, glisser-déposer pour changer le statut ou l'ordre.
 * La colonne est une COPIE locale (nécessaire à Angular CDK) resynchronisée dès que le magasin change.
 */
@Component({
  selector: 'app-task-kanban',
  imports: [CdkDropListGroup, CdkDropList, CdkDrag, DatePipe, AvatarStackComponent, BadgeComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div cdkDropListGroup class="scroll-thin overflow-x-auto p-4 sm:p-6">
      @if (disabled()) {
        <p class="mb-3 text-xs text-muted">Le glisser-déposer est suspendu tant qu’une recherche ou un filtre est actif.</p>
      }
      <div class="grid auto-cols-[290px] grid-flow-col gap-4 xl:grid-flow-row xl:grid-cols-4">
        @for (col of columns(); track col.status) {
          <section class="flex min-w-0 flex-col gap-3 rounded-xl bg-surface-2/60 p-2.5" [attr.aria-label]="meta[col.status].label">
            <header class="flex items-center justify-between px-1">
              <app-badge [tone]="meta[col.status].tone" [icon]="meta[col.status].icon">{{ meta[col.status].label }} · {{ col.tasks.length }}</app-badge>
              <button type="button" class="icon-btn size-7" [attr.aria-label]="'Nouvelle tâche (' + meta[col.status].label + ')'"
                      [title]="'Nouvelle tâche (' + meta[col.status].label + ')'" (click)="create.emit({ status: col.status })">
                <app-icon name="plus" [size]="14" />
              </button>
            </header>

            <div cdkDropList [cdkDropListData]="col.tasks" [cdkDropListDisabled]="disabled()" (cdkDropListDropped)="drop($event, col.status)"
                 class="flex min-h-16 flex-col gap-2.5">
              @for (task of col.tasks; track task.id) {
                <article cdkDrag [cdkDragData]="task" [cdkDragDisabled]="disabled()" tabindex="0"
                         class="card cursor-pointer p-3.5 shadow-xs transition-colors hover:border-ink/30"
                         (click)="open.emit(task)" (keydown.enter)="open.emit(task)">
                  <div class="flex items-center justify-between gap-2">
                    <span class="truncate text-xs text-muted">{{ task.section }}</span>
                    <app-badge [tone]="priorityMeta[task.priority].tone" [icon]="priorityMeta[task.priority].icon">{{ priorityMeta[task.priority].label }}</app-badge>
                  </div>
                  <h3 class="mt-2 text-sm font-semibold leading-snug">{{ task.title }}</h3>
                  @if (task.description) {
                    <p class="mt-1 line-clamp-2 text-xs text-muted">{{ task.description }}</p>
                  }
                  <p class="mt-3 inline-flex items-center gap-1.5 rounded-md bg-surface-2 px-2 py-1 text-xs" [class.text-danger]="late(task)">
                    <app-icon name="calendar" [size]="13" /> {{ task.dueDate | date: 'd MMM y' }}
                  </p>
                  <footer class="mt-3 flex items-center justify-between border-t border-line pt-3 text-xs text-muted">
                    <app-avatar-stack [people]="people(task)" [max]="3" />
                    <span class="flex items-center gap-1"><app-icon name="message" [size]="14" />{{ task.comments.length }}</span>
                  </footer>
                </article>
              }
              @if (col.tasks.length === 0) {
                <p class="rounded-lg border border-dashed border-line px-3 py-6 text-center text-xs text-muted">Déposez une tâche ici</p>
              }
            </div>
          </section>
        }
      </div>
    </div>
  `,
})
export class TaskKanbanComponent {
  private readonly members = inject(EmployeesService);

  readonly tasks = input.required<readonly ProjectTask[]>();
  /** Désactive le glisser-déposer (liste filtrée : les colonnes ne contiennent pas toutes les tâches). */
  readonly disabled = input(false);
  readonly open = output<ProjectTask>();
  readonly create = output<TaskCreateRequest>();
  readonly move = output<TaskMove>();

  protected readonly meta = WORK_STATUS_META;
  protected readonly priorityMeta = PRIORITY_META;

  protected readonly columns = linkedSignal<Column[]>(() =>
    WORK_STATUSES.map((status) => ({ status, tasks: this.tasks().filter((t) => t.status === status) })),
  );

  protected drop(event: CdkDragDrop<ProjectTask[]>, status: WorkStatus): void {
    const task = event.item.data as ProjectTask;
    if (event.previousContainer === event.container) {
      if (event.previousIndex === event.currentIndex) return;
      moveItemInArray(event.container.data, event.previousIndex, event.currentIndex);
    } else {
      transferArrayItem(event.previousContainer.data, event.container.data, event.previousIndex, event.currentIndex);
    }
    this.columns.update((cols) => [...cols]);
    this.move.emit({ id: task.id, status, index: event.currentIndex });
  }

  protected people(task: ProjectTask) {
    return task.assigneeIds
      .map((id) => this.members.get(id))
      .filter((e): e is NonNullable<typeof e> => !!e)
      .map((e) => ({ name: e.name, gender: e.gender }));
  }

  protected late(task: ProjectTask): boolean {
    return isLate(task);
  }
}
