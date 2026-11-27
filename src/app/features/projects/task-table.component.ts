import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { AvatarStackComponent } from '../../shared/ui/avatar-stack.component';
import { BadgeComponent } from '../../shared/ui/badge.component';
import { EmptyStateComponent } from '../../shared/ui/empty-state.component';
import { IconComponent } from '../../shared/ui/icon.component';
import { MenuComponent, MenuItem } from '../../shared/ui/menu.component';
import { EmployeesService } from '../team/shared/employees.service';
import { PRIORITY_META, WORK_STATUSES, WORK_STATUS_META } from './project.meta';
import { ProjectTask, WorkStatus, isLate } from './project.model';
import { TaskCreateRequest } from './task-views';

/**
 * Vue « Tableau » des tâches : une section par statut (comme la maquette « Spreadsheet »).
 * Clic sur une ligne = détails ; case = terminer / rouvrir ; « + » = créer dans ce statut.
 */
@Component({
  selector: 'app-task-table',
  imports: [DatePipe, AvatarStackComponent, BadgeComponent, EmptyStateComponent, IconComponent, MenuComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (tasks().length === 0) {
      <app-empty-state icon="layers" title="Aucune tâche" text="Aucune tâche ne correspond à votre recherche ou aux filtres actifs.">
        <button type="button" class="btn-primary" (click)="create.emit({ status: 'todo' })"><app-icon name="plus" [size]="15" /> Nouvelle tâche</button>
      </app-empty-state>
    } @else {
      <div class="space-y-6 p-4 sm:p-6">
        @for (group of groups(); track group.status) {
          <section [attr.aria-label]="group.label">
            <header class="mb-2 flex items-center justify-between">
              <app-badge [tone]="group.tone" [icon]="group.icon">{{ group.label }} · {{ group.tasks.length }}</app-badge>
              <button type="button" class="icon-btn" [attr.aria-label]="'Nouvelle tâche (' + group.label + ')'" [title]="'Nouvelle tâche (' + group.label + ')'"
                      (click)="create.emit({ status: group.status })"><app-icon name="plus" [size]="15" /></button>
            </header>

            <div class="scroll-thin overflow-x-auto rounded-xl border border-line">
              <table class="w-full min-w-[760px] border-collapse text-left text-sm">
                <thead>
                  <tr class="border-b border-line bg-surface-2/60 text-xs font-medium uppercase tracking-wide text-muted">
                    <th class="w-10 px-3 py-2.5"><span class="sr-only">Terminée</span></th>
                    <th class="px-3 py-2.5">Tâche</th>
                    <th class="px-3 py-2.5">Section</th>
                    <th class="px-3 py-2.5">Assignés</th>
                    <th class="px-3 py-2.5">Échéance</th>
                    <th class="px-3 py-2.5">Priorité</th>
                    <th class="w-12 px-3 py-2.5"><span class="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  @for (task of group.tasks; track task.id) {
                    <tr class="cursor-pointer border-b border-line transition-colors last:border-0 hover:bg-surface-2/70" (click)="open.emit(task)">
                      <td class="px-3 py-2.5" (click)="$event.stopPropagation()">
                        <input type="checkbox" class="size-4 cursor-pointer rounded accent-primary" [checked]="task.status === 'done'"
                               [attr.aria-label]="'Terminer ' + task.title" (change)="toggleDone.emit(task)" />
                      </td>
                      <td class="px-3 py-2.5">
                        <span class="block font-medium" [class.line-through]="task.status === 'done'" [class.text-muted]="task.status === 'done'">{{ task.title }}</span>
                        @if (task.description) {
                          <span class="block max-w-md truncate text-xs text-muted">{{ task.description }}</span>
                        }
                      </td>
                      <td class="px-3 py-2.5 text-muted">{{ task.section }}</td>
                      <td class="px-3 py-2.5"><app-avatar-stack [people]="people(task)" [max]="3" /></td>
                      <td class="whitespace-nowrap px-3 py-2.5" [class.text-danger]="late(task)">
                        {{ task.dueDate | date: 'd MMM y' }}
                      </td>
                      <td class="px-3 py-2.5"><app-badge [tone]="priorityMeta[task.priority].tone" [icon]="priorityMeta[task.priority].icon">{{ priorityMeta[task.priority].label }}</app-badge></td>
                      <td class="px-3 py-2.5" (click)="$event.stopPropagation()">
                        <app-menu [items]="menuItems" ariaLabel="Actions de la tâche" (selected)="onMenu($event, task)" />
                      </td>
                    </tr>
                  } @empty {
                    <tr><td colspan="7" class="px-3 py-6 text-center text-sm text-muted">Aucune tâche dans ce statut.</td></tr>
                  }
                </tbody>
              </table>
            </div>
          </section>
        }
      </div>
    }
  `,
})
export class TaskTableComponent {
  private readonly members = inject(EmployeesService);

  readonly tasks = input.required<readonly ProjectTask[]>();
  readonly open = output<ProjectTask>();
  readonly toggleDone = output<ProjectTask>();
  readonly remove = output<ProjectTask>();
  readonly create = output<TaskCreateRequest>();

  protected readonly priorityMeta = PRIORITY_META;
  protected readonly menuItems: MenuItem[] = [
    { id: 'open', label: 'Voir les détails', icon: 'eye' },
    { id: 'delete', label: 'Supprimer', icon: 'trash', danger: true },
  ];

  protected readonly groups = computed(() =>
    WORK_STATUSES.map((status: WorkStatus) => ({
      status,
      ...WORK_STATUS_META[status],
      tasks: this.tasks().filter((t) => t.status === status),
    })),
  );

  protected people(task: ProjectTask) {
    return task.assigneeIds
      .map((id) => this.members.get(id))
      .filter((e): e is NonNullable<typeof e> => !!e)
      .map((e) => ({ name: e.name, gender: e.gender }));
  }

  protected late(task: ProjectTask): boolean {
    return isLate(task);
  }

  protected onMenu(action: string, task: ProjectTask): void {
    if (action === 'open') this.open.emit(task);
    else this.remove.emit(task);
  }
}
