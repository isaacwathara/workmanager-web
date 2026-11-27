import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { AvatarComponent } from '../../shared/ui/avatar.component';
import { AvatarStackComponent } from '../../shared/ui/avatar-stack.component';
import { BadgeComponent } from '../../shared/ui/badge.component';
import { ConfirmDialogComponent } from '../../shared/ui/confirm-dialog.component';
import { EmptyStateComponent } from '../../shared/ui/empty-state.component';
import { FilterSelectComponent } from '../../shared/ui/filter-select.component';
import { IconComponent } from '../../shared/ui/icon.component';
import { MenuComponent, MenuItem } from '../../shared/ui/menu.component';
import { PageHeaderComponent } from '../../shared/ui/page-header.component';
import { PanelComponent } from '../../shared/ui/panel.component';
import { SearchFieldComponent } from '../../shared/ui/search-field.component';
import { TabItem, TabsComponent } from '../../shared/ui/tabs.component';
import { EmployeesService } from '../team/shared/employees.service';
import { ProjectPropertiesComponent } from './project-properties.component';
import { PRIORITY_META, WORK_STATUS_META } from './project.meta';
import { ProjectTask, isLate } from './project.model';
import { ProjectsService } from './projects.service';
import { TaskKanbanComponent } from './task-kanban.component';
import { TaskModalComponent } from './task-modal.component';
import { TaskTableComponent } from './task-table.component';
import { TaskTimelineComponent } from './task-timeline.component';
import { TaskMove } from './task-views';
import type { WorkStatus } from './project.model';

/**
 * Page « Détails d'un projet » (/projets/:id) = version COMPLÈTE du tiroir.
 * Propriétés éditables + tâches en trois vues interchangeables (Tableau / Kanban / Chronologie).
 */
@Component({
  selector: 'app-project-detail',
  imports: [
    DatePipe, RouterLink, PageHeaderComponent, PanelComponent, TabsComponent, SearchFieldComponent, FilterSelectComponent,
    BadgeComponent, IconComponent, MenuComponent, AvatarComponent, AvatarStackComponent, EmptyStateComponent,
    ProjectPropertiesComponent, TaskTableComponent, TaskKanbanComponent, TaskTimelineComponent, TaskModalComponent,
    ConfirmDialogComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-4' },
  template: `
    @if (project(); as p) {
      <app-page-header [title]="p.name" [crumbs]="[{ label: 'Projets', link: '/projets' }, { label: p.key }]">
        <span pageLeading class="grid size-12 shrink-0 place-items-center rounded-xl border border-line bg-surface text-muted"><app-icon name="folder" [size]="22" /></span>
        <ng-container pageMeta>
          <app-badge [tone]="statusMeta[p.status].tone" [icon]="statusMeta[p.status].icon">{{ statusMeta[p.status].label }}</app-badge>
          <app-badge [tone]="priorityMeta[p.priority].tone" [icon]="priorityMeta[p.priority].icon">{{ priorityMeta[p.priority].label }}</app-badge>
          <span class="inline-flex items-center gap-1.5"><app-icon name="calendar" [size]="14" /> {{ p.startDate | date: 'd MMM y' }} → {{ p.dueDate | date: 'd MMM y' }}</span>
        </ng-container>
        <ng-container pageActions>
          <app-avatar-stack [people]="people()" [max]="4" size="md" />
          <button type="button" class="btn-primary" (click)="newTask.set('todo')"><app-icon name="plus" [size]="15" /> Nouvelle tâche</button>
          <app-menu [items]="menuItems" ariaLabel="Actions du projet" (selected)="askDelete.set(true)" />
        </ng-container>
      </app-page-header>

      <div class="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div class="flex min-w-0 flex-col gap-6">
          <app-panel title="Propriétés">
            <div class="px-6 py-3"><app-project-properties [project]="p" /></div>
          </app-panel>

          <app-panel title="Tâches">
            <div class="flex flex-wrap items-center gap-3 px-6 py-4">
              <app-tabs [tabs]="views" [(value)]="view" ariaLabel="Mode d’affichage des tâches" />
              <app-search-field placeholder="Rechercher une tâche" [(value)]="query" />
              <app-filter-select label="Statut" [options]="statusOptions" [(value)]="status" />
              <app-filter-select label="Priorité" [options]="priorityOptions" [(value)]="priority" />
              @if (filtering()) {
                <button type="button" class="text-sm font-medium underline-offset-2 hover:underline" (click)="clearFilters()">Effacer les filtres</button>
              }
            </div>
            <div class="border-t border-line">
              @switch (view()) {
                @case ('table') {
                  <app-task-table [tasks]="filtered()" (open)="openTask.set($event.id)" (toggleDone)="toggleDone($event)"
                                  (remove)="taskToDelete.set($event)" (create)="newTask.set($event.status)" />
                }
                @case ('kanban') {
                  <app-task-kanban [tasks]="filtered()" [disabled]="filtering()" (open)="openTask.set($event.id)"
                                   (create)="newTask.set($event.status)" (move)="move($event)" />
                }
                @case ('timeline') {
                  <app-task-timeline [tasks]="filtered()" (open)="openTask.set($event.id)" />
                }
              }
            </div>
          </app-panel>
        </div>

        <aside class="flex flex-col gap-6">
          <section class="card p-5 shadow-xs" aria-label="Résumé">
            <h2 class="text-base font-semibold">Résumé</h2>
            <dl class="mt-3 grid grid-cols-2 gap-3 text-sm">
              <div class="rounded-lg bg-surface-2/60 p-3"><dt class="text-xs text-muted">Tâches</dt><dd class="mt-1 text-xl font-semibold">{{ tasks().length }}</dd></div>
              <div class="rounded-lg bg-surface-2/60 p-3"><dt class="text-xs text-muted">Terminées</dt><dd class="mt-1 text-xl font-semibold">{{ doneCount() }}</dd></div>
              <div class="rounded-lg bg-surface-2/60 p-3"><dt class="text-xs text-muted">En retard</dt><dd class="mt-1 text-xl font-semibold" [class.text-danger]="lateCount() > 0">{{ lateCount() }}</dd></div>
              <div class="rounded-lg bg-surface-2/60 p-3"><dt class="text-xs text-muted">Avancement</dt><dd class="mt-1 text-xl font-semibold">{{ progress() }} %</dd></div>
            </dl>
          </section>

          <section class="card p-5 shadow-xs" aria-label="Membres du projet">
            <h2 class="text-base font-semibold">Membres <span class="font-normal text-muted">· {{ memberList().length }}</span></h2>
            <ul class="mt-3 space-y-1">
              @for (m of memberList(); track m.id) {
                <li>
                  <a [routerLink]="['/membres', m.id]" class="flex items-center gap-3 rounded-lg px-2 py-1.5 transition-colors hover:bg-surface-2">
                    <app-avatar [name]="m.name" [gender]="m.gender" />
                    <span class="min-w-0"><span class="block truncate text-sm font-medium">{{ m.name }}</span><span class="block truncate text-xs text-muted">{{ m.role }}</span></span>
                  </a>
                </li>
              } @empty {
                <li class="py-4 text-center text-sm text-muted">Aucun membre. Ajoutez-en dans les propriétés.</li>
              }
            </ul>
          </section>
        </aside>
      </div>

      @if (newTask(); as status) {
        <app-task-modal [projectId]="p.id" [defaultStatus]="status" (closed)="newTask.set(null)" />
      }
      @if (openTask(); as taskId) {
        <app-task-modal [projectId]="p.id" [taskId]="taskId" (closed)="openTask.set(null)" />
      }
      @if (taskToDelete(); as t) {
        <app-confirm-dialog title="Supprimer la tâche ?" [message]="'« ' + t.title + ' » sera définitivement supprimée.'" confirmLabel="Supprimer"
                            (confirmed)="removeTask(t)" (closed)="taskToDelete.set(null)" />
      }
      @if (askDelete()) {
        <app-confirm-dialog title="Supprimer ce projet ?" [message]="'« ' + p.name + ' » et toutes ses tâches seront définitivement supprimés.'" confirmLabel="Supprimer"
                            (confirmed)="removeProject(p.id)" (closed)="askDelete.set(false)" />
      }
    } @else {
      <app-empty-state icon="folder" title="Projet introuvable" text="Ce projet n’existe plus ou a été supprimé.">
        <a routerLink="/projets" class="btn-primary">Retour aux projets</a>
      </app-empty-state>
    }
  `,
})
export class ProjectDetailComponent {
  private readonly projects = inject(ProjectsService);
  private readonly members = inject(EmployeesService);
  private readonly router = inject(Router);

  /** Identifiant fourni par la route (withComponentInputBinding). */
  readonly id = input.required<string>();

  protected readonly statusMeta = WORK_STATUS_META;
  protected readonly priorityMeta = PRIORITY_META;
  protected readonly menuItems: MenuItem[] = [{ id: 'delete', label: 'Supprimer le projet', icon: 'trash', danger: true }];

  protected readonly views: TabItem[] = [
    { id: 'table', label: 'Tableau', icon: 'table' },
    { id: 'kanban', label: 'Kanban', icon: 'columns' },
    { id: 'timeline', label: 'Chronologie', icon: 'timeline' },
  ];
  protected readonly statusOptions = Object.values(WORK_STATUS_META).map((s) => s.label);
  protected readonly priorityOptions = Object.values(PRIORITY_META).map((p) => p.label);

  protected readonly view = signal('table');
  protected readonly query = signal('');
  protected readonly status = signal('');
  protected readonly priority = signal('');

  /** `newTask` = statut par défaut de la tâche à créer (null = modal fermé). */
  protected readonly newTask = signal<WorkStatus | null>(null);
  protected readonly openTask = signal<string | null>(null);
  protected readonly taskToDelete = signal<ProjectTask | null>(null);
  protected readonly askDelete = signal(false);

  protected readonly project = computed(() => this.projects.project(this.id()));
  protected readonly tasks = computed(() => this.projects.tasksOf(this.id()));
  protected readonly progress = computed(() => this.projects.progressOf(this.id()));
  protected readonly doneCount = computed(() => this.tasks().filter((t) => t.status === 'done').length);
  protected readonly lateCount = computed(() => this.tasks().filter((t) => isLate(t)).length);
  protected readonly memberList = computed(() =>
    (this.project()?.memberIds ?? []).map((id) => this.members.get(id)).filter((e): e is NonNullable<typeof e> => !!e),
  );
  protected readonly people = computed(() => this.memberList().map((e) => ({ name: e.name, gender: e.gender })));

  protected readonly filtering = computed(() => !!this.query().trim() || !!this.status() || !!this.priority());
  protected readonly filtered = computed(() => {
    const q = this.query().trim().toLowerCase();
    return this.tasks().filter(
      (t) =>
        (!q || `${t.title} ${t.description} ${t.section}`.toLowerCase().includes(q)) &&
        (!this.status() || WORK_STATUS_META[t.status].label === this.status()) &&
        (!this.priority() || PRIORITY_META[t.priority].label === this.priority()),
    );
  });

  protected clearFilters(): void {
    this.query.set('');
    this.status.set('');
    this.priority.set('');
  }

  protected toggleDone(task: ProjectTask): void {
    this.projects.updateTask(task.id, { status: task.status === 'done' ? 'in-progress' : 'done' });
  }

  protected move(e: TaskMove): void {
    this.projects.moveTask(e.id, e.status, e.index);
  }

  protected removeTask(task: ProjectTask): void {
    this.projects.removeTask(task.id);
    this.taskToDelete.set(null);
  }

  protected removeProject(id: string): void {
    this.askDelete.set(false);
    this.projects.removeProject(id);
    void this.router.navigate(['/projets']);
  }
}
