import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { Router } from '@angular/router';

import { AvatarStackComponent } from '../../shared/ui/avatar-stack.component';
import { BadgeComponent } from '../../shared/ui/badge.component';
import { ConfirmDialogComponent } from '../../shared/ui/confirm-dialog.component';
import { EmptyStateComponent } from '../../shared/ui/empty-state.component';
import { FilterSelectComponent } from '../../shared/ui/filter-select.component';
import { IconComponent } from '../../shared/ui/icon.component';
import { MenuComponent, MenuItem } from '../../shared/ui/menu.component';
import { PageHeaderComponent } from '../../shared/ui/page-header.component';
import { ProgressComponent } from '../../shared/ui/progress.component';
import { SearchFieldComponent } from '../../shared/ui/search-field.component';
import { DataTableComponent } from '../../shared/ui/table/data-table.component';
import { TableCellDirective } from '../../shared/ui/table/table-cell.directive';
import type { TableColumn } from '../../shared/ui/table/table.models';
import { TabItem, TabsComponent } from '../../shared/ui/tabs.component';
import { EmployeesService } from '../team/shared/employees.service';
import { ProjectCreateModalComponent } from './project-create-modal.component';
import { ProjectDrawerComponent } from './project-drawer.component';
import { PRIORITY_META, WORK_STATUSES, WORK_STATUS_META } from './project.meta';
import { Priority, Project, ProjectViewId, WorkStatus, isLate } from './project.model';
import { ProjectsService } from './projects.service';

/**
 * Page « Projets » : cartes OU liste (même données, même filtres), tiroir de détails réduit,
 * création par modal. Le raccourci « Nouveau projet » de la sidebar arrive ici via ?nouveau=…
 */
@Component({
  selector: 'app-projects',
  imports: [
    DatePipe, PageHeaderComponent, TabsComponent, SearchFieldComponent, FilterSelectComponent, BadgeComponent, IconComponent,
    AvatarStackComponent, ProgressComponent, MenuComponent, EmptyStateComponent, DataTableComponent, TableCellDirective,
    ProjectCreateModalComponent, ProjectDrawerComponent, ConfirmDialogComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-4' },
  template: `
    <app-page-header title="Projets">
      <ng-container pageMeta>
        <span class="font-medium text-ink">{{ all().length }} projet(s)</span>
        @for (s of statusCounts(); track s.status) {
          <span class="inline-flex items-center gap-1.5"><span class="size-2 rounded-full" [class]="s.dot"></span>{{ s.count }} {{ s.label.toLowerCase() }}</span>
        }
      </ng-container>
      <ng-container pageActions>
        <button type="button" class="btn-outline" (click)="exportCsv()"><app-icon name="upload" [size]="15" /> Exporter</button>
        <button type="button" class="btn-primary" (click)="creating.set(true)"><app-icon name="plus" [size]="15" /> Nouveau projet</button>
      </ng-container>
    </app-page-header>

    <!-- Barre d'outils -->
    <div class="flex flex-wrap items-center gap-x-3 gap-y-4">
      <app-search-field placeholder="Rechercher un projet" [(value)]="query" />
      <app-filter-select label="Statut" [options]="statusOptions" [(value)]="status" />
      <app-filter-select label="Priorité" [options]="priorityOptions" [(value)]="priority" />
      @if (filtering()) {
        <button type="button" class="text-sm font-medium underline-offset-2 hover:underline" (click)="clearFilters()">Effacer les filtres</button>
      }
      <app-tabs class="ml-auto" [tabs]="views" [(value)]="view" ariaLabel="Mode d’affichage" />
    </div>

    @if (rows().length === 0) {
      <div class="card"><app-empty-state icon="folder" title="Aucun projet trouvé" text="Modifiez votre recherche ou créez un nouveau projet.">
        <button type="button" class="btn-primary" (click)="creating.set(true)"><app-icon name="plus" [size]="15" /> Nouveau projet</button>
      </app-empty-state></div>
    } @else if (view() === 'cards') {
      <section class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4" aria-label="Projets">
        @for (p of rows(); track p.id) {
          <article class="card flex cursor-pointer flex-col gap-3 p-4 shadow-xs transition hover:border-ink/30 hover:shadow-md" tabindex="0"
                   (click)="selectedId.set(p.id)" (keydown.enter)="selectedId.set(p.id)">
            <header class="flex items-center justify-between gap-2">
              <span class="pill tag-gray font-mono">{{ p.key }}</span>
              <span class="flex items-center gap-2">
                <app-badge [tone]="priorityMeta[p.priority].tone" [icon]="priorityMeta[p.priority].icon">{{ priorityMeta[p.priority].label }}</app-badge>
                <app-menu [items]="menuItems" ariaLabel="Actions du projet" (selected)="onMenu($event, p)" />
              </span>
            </header>
            <div class="min-w-0">
              <h3 class="truncate text-[15px] font-semibold">{{ p.name }}</h3>
              <p class="mt-1 line-clamp-2 min-h-10 text-sm text-muted">{{ p.description }}</p>
            </div>
            <dl class="space-y-2 rounded-lg bg-surface-2/60 p-3 text-sm">
              <div class="flex items-center justify-between"><dt class="text-muted">Statut</dt>
                <dd><app-badge [tone]="statusMeta[p.status].tone" [icon]="statusMeta[p.status].icon">{{ statusMeta[p.status].label }}</app-badge></dd></div>
              <div class="flex items-center justify-between"><dt class="text-muted">Échéance</dt>
                <dd class="font-medium" [class.text-danger]="late(p)">{{ p.dueDate | date: 'd MMM y' }}</dd></div>
              <div class="flex items-center justify-between"><dt class="text-muted">Tâches</dt>
                <dd class="font-medium">{{ done(p.id) }} / {{ total(p.id) }}</dd></div>
              <app-progress [value]="progress(p.id)" />
            </dl>
            <footer class="mt-auto flex items-center justify-between">
              <app-avatar-stack [people]="people(p)" [max]="3" />
              <button type="button" class="btn-outline h-8 px-3 text-xs" (click)="selectedId.set(p.id); $event.stopPropagation()">
                Détails <app-icon name="chevronRight" [size]="14" />
              </button>
            </footer>
          </article>
        }
      </section>
    } @else {
      <section class="card overflow-hidden" aria-label="Liste des projets">
        <app-data-table [columns]="columns" [rows]="rows()" [rowId]="rowId" itemLabel="Projets" [selectable]="false" (rowClick)="selectedId.set($event.id)">
          <ng-template appCell="name" let-row>
            <span class="flex items-center gap-3">
              <span class="grid size-9 shrink-0 place-items-center rounded-lg bg-surface-2 text-muted"><app-icon name="folder" [size]="17" /></span>
              <span class="min-w-0"><span class="block truncate font-medium">{{ row.name }}</span><span class="block text-xs text-muted">{{ row.key }}</span></span>
            </span>
          </ng-template>
          <ng-template appCell="status" let-row>
            <app-badge [tone]="statusDetails(row.status).tone" [icon]="statusDetails(row.status).icon">{{ statusDetails(row.status).label }}</app-badge>
          </ng-template>
          <ng-template appCell="priority" let-row>
            <app-badge [tone]="priorityDetails(row.priority).tone" [icon]="priorityDetails(row.priority).icon">{{ priorityDetails(row.priority).label }}</app-badge>
          </ng-template>
          <ng-template appCell="progress" let-row><div class="w-40"><app-progress [value]="progress(row.id)" /></div></ng-template>
          <ng-template appCell="members" let-row><app-avatar-stack [people]="people(row)" [max]="3" /></ng-template>
          <ng-template appCell="dueDate" let-row><span [class.text-danger]="late(row)">{{ row.dueDate | date: 'd MMM y' }}</span></ng-template>
          <ng-template appCell="actions" let-row>
            <span (click)="$event.stopPropagation()"><app-menu [items]="menuItems" ariaLabel="Actions du projet" (selected)="onMenu($event, row)" /></span>
          </ng-template>
        </app-data-table>
      </section>
    }

    @if (creating()) {
      <app-project-create-modal (created)="selectedId.set($event.id)" (closed)="creating.set(false)" />
    }
    @if (selectedId(); as id) {
      <app-project-drawer [projectId]="id" (closed)="selectedId.set(null)" />
    }
    @if (toDelete(); as p) {
      <app-confirm-dialog title="Supprimer ce projet ?" [message]="'« ' + p.name + ' » et toutes ses tâches seront définitivement supprimés.'"
                          confirmLabel="Supprimer" (confirmed)="remove(p)" (closed)="toDelete.set(null)" />
    }
  `,
})
export class ProjectsComponent {
  private readonly service = inject(ProjectsService);
  private readonly members = inject(EmployeesService);
  private readonly router = inject(Router);

  /** Paramètre d'URL ?nouveau=… (raccourci de la sidebar) : ouvre le formulaire de création. */
  readonly nouveau = input<string | undefined>();

  protected readonly all = this.service.projects;
  protected readonly statusMeta = WORK_STATUS_META;
  protected readonly priorityMeta = PRIORITY_META;
  protected readonly statusOptions = WORK_STATUSES.map((s) => WORK_STATUS_META[s].label);
  protected readonly priorityOptions = Object.values(PRIORITY_META).map((p) => p.label);
  protected readonly views: TabItem[] = [
    { id: 'cards', label: 'Cartes', icon: 'kanban' },
    { id: 'list', label: 'Liste', icon: 'list' },
  ];
  protected readonly menuItems: MenuItem[] = [
    { id: 'details', label: 'Aperçu rapide', icon: 'eye' },
    { id: 'open', label: 'Ouvrir la page', icon: 'arrowUpRight' },
    { id: 'delete', label: 'Supprimer', icon: 'trash', danger: true },
  ];

  protected readonly view = signal<string>('cards' satisfies ProjectViewId);
  protected readonly query = signal('');
  protected readonly status = signal('');
  protected readonly priority = signal('');
  protected readonly creating = signal(false);
  protected readonly selectedId = signal<string | null>(null);
  protected readonly toDelete = signal<Project | null>(null);

  protected readonly statusCounts = computed(() =>
    WORK_STATUSES.map((s) => ({
      status: s, label: WORK_STATUS_META[s].label, dot: WORK_STATUS_META[s].dot,
      count: this.all().filter((p) => p.status === s).length,
    })).filter((s) => s.count > 0),
  );

  protected readonly filtering = computed(() => !!this.query().trim() || !!this.status() || !!this.priority());
  protected readonly rows = computed(() => {
    const q = this.query().trim().toLowerCase();
    return this.all().filter(
      (p) =>
        (!q || `${p.name} ${p.key} ${p.description} ${p.tags.join(' ')}`.toLowerCase().includes(q)) &&
        (!this.status() || WORK_STATUS_META[p.status].label === this.status()) &&
        (!this.priority() || PRIORITY_META[p.priority].label === this.priority()),
    );
  });

  protected readonly columns: TableColumn<Project>[] = [
    { key: 'name', header: 'Projet', sortable: true },
    { key: 'status', header: 'Statut', sortable: true, sortValue: (p) => WORK_STATUS_META[p.status].label },
    { key: 'priority', header: 'Priorité', sortable: true, sortValue: (p) => PRIORITY_META[p.priority].label },
    { key: 'progress', header: 'Avancement', sortable: true, sortValue: (p) => this.service.progressOf(p.id) },
    { key: 'members', header: 'Membres' },
    { key: 'dueDate', header: 'Échéance', sortable: true },
    { key: 'actions', header: '', class: 'w-12' },
  ];
  protected readonly rowId = (p: Project): string => p.id;

  protected statusDetails(status: WorkStatus) {
    return this.statusMeta[status];
  }

  protected priorityDetails(priority: Priority) {
    return this.priorityMeta[priority];
  }

  constructor() {
    effect(() => {
      if (this.nouveau()) {
        this.creating.set(true);
        // Nettoie l'URL pour que le formulaire ne se rouvre pas au rechargement.
        untracked(() => void this.router.navigate([], { queryParams: { nouveau: null }, queryParamsHandling: 'merge', replaceUrl: true }));
      }
    });
  }

  protected progress(id: string): number {
    return this.service.progressOf(id);
  }
  protected total(id: string): number {
    return this.service.tasksOf(id).length;
  }
  protected done(id: string): number {
    return this.service.tasksOf(id).filter((t) => t.status === 'done').length;
  }
  protected late(p: Project): boolean {
    return isLate(p);
  }
  protected people(p: Project) {
    return p.memberIds
      .map((id) => this.members.get(id))
      .filter((e): e is NonNullable<typeof e> => !!e)
      .map((e) => ({ name: e.name, gender: e.gender }));
  }

  protected clearFilters(): void {
    this.query.set('');
    this.status.set('');
    this.priority.set('');
  }

  protected onMenu(action: string, p: Project): void {
    if (action === 'details') this.selectedId.set(p.id);
    else if (action === 'open') void this.router.navigate(['/projets', p.id]);
    else this.toDelete.set(p);
  }

  protected remove(p: Project): void {
    this.service.removeProject(p.id);
    this.toDelete.set(null);
  }

  /** Export CSV des projets filtrés (BOM UTF-8 pour qu'Excel lise les accents). */
  protected exportCsv(): void {
    const cell = (v: string) => `"${v.replaceAll('"', '""')}"`;
    const lines = this.rows().map((p) =>
      [p.key, p.name, WORK_STATUS_META[p.status].label, PRIORITY_META[p.priority].label, `${this.progress(p.id)} %`, p.dueDate, String(p.memberIds.length)].map(cell).join(','),
    );
    const csv = ['Clé,Projet,Statut,Priorité,Avancement,Échéance,Membres', ...lines].join('\n');
    const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'projets.csv';
    link.click();
    URL.revokeObjectURL(url);
  }
}
