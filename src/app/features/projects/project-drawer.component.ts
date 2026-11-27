import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { Router } from '@angular/router';

import { AvatarStackComponent } from '../../shared/ui/avatar-stack.component';
import { BadgeComponent } from '../../shared/ui/badge.component';
import { ConfirmDialogComponent } from '../../shared/ui/confirm-dialog.component';
import { DrawerComponent } from '../../shared/ui/drawer.component';
import { EmptyStateComponent } from '../../shared/ui/empty-state.component';
import { IconComponent } from '../../shared/ui/icon.component';
import { TabItem, TabsComponent } from '../../shared/ui/tabs.component';
import { EmployeesService } from '../team/shared/employees.service';
import { ProjectPropertiesComponent } from './project-properties.component';
import { PRIORITY_META, WORK_STATUS_META } from './project.meta';
import { ProjectTask, isLate } from './project.model';
import { ProjectsService } from './projects.service';
import { TaskModalComponent } from './task-modal.component';

/**
 * Tiroir « Projet » = version RÉDUITE de la page de détails (/projets/:id).
 * Onglets Aperçu (propriétés éditables) et Tâches ; le bouton d'agrandissement (ou « Ouvrir la page »)
 * mène à la page complète. Il reçoit seulement l'identifiant : tout reste synchronisé avec le magasin.
 */
@Component({
  selector: 'app-project-drawer',
  imports: [
    DatePipe, DrawerComponent, TabsComponent, BadgeComponent, IconComponent, AvatarStackComponent,
    ProjectPropertiesComponent, EmptyStateComponent, ConfirmDialogComponent, TaskModalComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (project(); as p) {
      <app-drawer [title]="p.name" [subtitle]="p.key + ' · ' + memberCount()" [expandTo]="['/projets', p.id]" (closed)="closed.emit()">
        <div class="mb-4 flex flex-wrap items-center gap-2">
          <app-badge [tone]="statusMeta[p.status].tone" [icon]="statusMeta[p.status].icon">{{ statusMeta[p.status].label }}</app-badge>
          <app-badge [tone]="priorityMeta[p.priority].tone" [icon]="priorityMeta[p.priority].icon">{{ priorityMeta[p.priority].label }}</app-badge>
          <span class="ml-auto"><app-avatar-stack [people]="people()" [max]="4" /></span>
        </div>

        <app-tabs [tabs]="tabs()" [(value)]="tab" ariaLabel="Sections du projet" />

        <div class="mt-4">
          @if (tab() === 'overview') {
            <app-project-properties [project]="p" />
          } @else {
            <ul class="space-y-1.5">
              @for (task of tasks(); track task.id) {
                <li class="flex items-center gap-3 rounded-lg border border-line px-3 py-2.5 transition-colors hover:bg-surface-2/70">
                  <input type="checkbox" class="size-4 cursor-pointer rounded accent-primary" [checked]="task.status === 'done'"
                         [attr.aria-label]="'Terminer ' + task.title" (change)="toggleDone(task)" />
                  <button type="button" class="min-w-0 flex-1 text-left" (click)="openTask.set(task.id)">
                    <span class="block truncate text-sm font-medium" [class.line-through]="task.status === 'done'" [class.text-muted]="task.status === 'done'">{{ task.title }}</span>
                    <span class="block text-xs" [class]="late(task) ? 'text-danger' : 'text-muted'">{{ task.dueDate | date: 'd MMM y' }} · {{ statusMeta[task.status].label }}</span>
                  </button>
                </li>
              } @empty {
                <app-empty-state icon="layers" title="Aucune tâche" text="Ajoutez la première tâche de ce projet." />
              }
            </ul>
            <button type="button" class="btn-outline mt-3 w-full" (click)="creatingTask.set(true)"><app-icon name="plus" [size]="15" /> Nouvelle tâche</button>
          }
        </div>

        <div drawerFooter class="flex items-center justify-between gap-3">
          <button type="button" class="btn-danger" (click)="askDelete.set(true)"><app-icon name="trash" [size]="15" /> Supprimer</button>
          <button type="button" class="btn-primary" (click)="openPage(p.id)">Ouvrir la page <app-icon name="arrowUpRight" [size]="15" /></button>
        </div>
      </app-drawer>

      @if (creatingTask()) {
        <app-task-modal [projectId]="p.id" (closed)="creatingTask.set(false)" />
      }
      @if (openTask(); as taskId) {
        <app-task-modal [projectId]="p.id" [taskId]="taskId" (closed)="openTask.set(null)" />
      }
      @if (askDelete()) {
        <app-confirm-dialog title="Supprimer ce projet ?" [message]="'« ' + p.name + ' » et toutes ses tâches seront définitivement supprimés.'"
                            confirmLabel="Supprimer" (confirmed)="remove(p.id)" (closed)="askDelete.set(false)" />
      }
    }
  `,
})
export class ProjectDrawerComponent {
  private readonly projects = inject(ProjectsService);
  private readonly members = inject(EmployeesService);
  private readonly router = inject(Router);

  readonly projectId = input.required<string>();
  readonly closed = output<void>();

  protected readonly statusMeta = WORK_STATUS_META;
  protected readonly priorityMeta = PRIORITY_META;

  protected readonly tab = signal('overview');
  protected readonly creatingTask = signal(false);
  protected readonly openTask = signal<string | null>(null);
  protected readonly askDelete = signal(false);

  protected readonly project = computed(() => this.projects.project(this.projectId()));
  protected readonly tasks = computed(() => this.projects.tasksOf(this.projectId()));
  protected readonly people = computed(() =>
    (this.project()?.memberIds ?? [])
      .map((id) => this.members.get(id))
      .filter((e): e is NonNullable<typeof e> => !!e)
      .map((e) => ({ name: e.name, gender: e.gender })),
  );
  protected readonly memberCount = computed(() => `${this.project()?.memberIds.length ?? 0} membre(s)`);
  protected readonly tabs = computed<TabItem[]>(() => [
    { id: 'overview', label: 'Aperçu' },
    { id: 'tasks', label: 'Tâches', count: this.tasks().length },
  ]);

  constructor() {
    // Le projet a disparu (supprimé ailleurs) : on referme le tiroir.
    effect(() => {
      if (!this.project()) this.closed.emit();
    });
  }

  protected late(task: ProjectTask): boolean {
    return isLate(task);
  }

  protected toggleDone(task: ProjectTask): void {
    this.projects.updateTask(task.id, { status: task.status === 'done' ? 'in-progress' : 'done' });
  }

  protected openPage(id: string): void {
    this.closed.emit();
    void this.router.navigate(['/projets', id]);
  }

  protected remove(id: string): void {
    this.projects.removeProject(id);
    this.askDelete.set(false);
    this.closed.emit();
  }
}
