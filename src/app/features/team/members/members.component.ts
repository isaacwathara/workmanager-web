import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';

import { AvatarComponent } from '../../../shared/ui/avatar.component';
import { BadgeComponent } from '../../../shared/ui/badge.component';
import { EmptyStateComponent } from '../../../shared/ui/empty-state.component';
import { FilterSelectComponent } from '../../../shared/ui/filter-select.component';
import { IconComponent } from '../../../shared/ui/icon.component';
import { MenuComponent, MenuItem } from '../../../shared/ui/menu.component';
import { PageHeaderComponent } from '../../../shared/ui/page-header.component';
import { SearchFieldComponent } from '../../../shared/ui/search-field.component';
import { DataTableComponent } from '../../../shared/ui/table/data-table.component';
import { TableCellDirective } from '../../../shared/ui/table/table-cell.directive';
import type { TableColumn } from '../../../shared/ui/table/table.models';
import { TabItem, TabsComponent } from '../../../shared/ui/tabs.component';
import { DEPARTMENTS, DEPARTMENT_DOT, Department, Employee, EmployeeStatus, STATUS_META, memberNumber } from '../shared/employee.model';
import { EmployeesService } from '../shared/employees.service';
import { MemberCreateModalComponent } from './member-create-modal.component';
import { MemberDrawerComponent } from './member-drawer.component';

const PAGE = 12;

/**
 * Page « Membres » : cartes OU liste (mêmes données, mêmes filtres), tiroir de profil réduit,
 * création par modal. Mise en page identique à la page Projets.
 */
@Component({
  selector: 'app-members',
  imports: [
    DatePipe, PageHeaderComponent, TabsComponent, SearchFieldComponent, FilterSelectComponent, AvatarComponent, BadgeComponent,
    IconComponent, MenuComponent, EmptyStateComponent, DataTableComponent, TableCellDirective, MemberCreateModalComponent,
    MemberDrawerComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-4' },
  template: `
    <app-page-header title="Membres">
      <ng-container pageMeta>
        <span class="font-medium text-ink">{{ all().length }} membre(s)</span>
        @for (s of statusCounts(); track s.label) {
          <span class="inline-flex items-center gap-1.5"><span class="size-2 rounded-full" [class]="s.dot"></span>{{ s.count }} {{ s.label.toLowerCase() }}</span>
        }
      </ng-container>
      <ng-container pageActions>
        <button type="button" class="btn-outline" (click)="exportCsv()"><app-icon name="upload" [size]="15" /> Exporter</button>
        <button type="button" class="btn-primary" (click)="creating.set(true)"><app-icon name="userPlus" [size]="15" /> Ajouter un membre</button>
      </ng-container>
    </app-page-header>

    <div class="flex flex-wrap items-center gap-x-3 gap-y-4">
      <app-search-field placeholder="Rechercher un membre" [(value)]="query" />
      <app-filter-select label="Fonction" [options]="roles()" [(value)]="role" />
      <app-filter-select label="Département" [options]="departments" [(value)]="department" />
      <app-filter-select label="Statut" [options]="statusOptions" [(value)]="status" />
      @if (filtering()) {
        <button type="button" class="text-sm font-medium underline-offset-2 hover:underline" (click)="clearFilters()">Effacer les filtres</button>
      }
      <app-tabs class="ml-auto" [tabs]="views" [(value)]="view" ariaLabel="Mode d’affichage" />
    </div>

    @if (rows().length === 0) {
      <div class="card"><app-empty-state icon="users" title="Aucun membre trouvé" text="Modifiez votre recherche ou ajoutez un nouveau membre.">
        <button type="button" class="btn-primary" (click)="creating.set(true)"><app-icon name="userPlus" [size]="15" /> Ajouter un membre</button>
      </app-empty-state></div>
    } @else if (view() === 'cards') {
      <section class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4" aria-label="Membres">
        @for (m of visible(); track m.id) {
          <article class="card relative cursor-pointer p-4 shadow-xs transition hover:border-ink/30 hover:shadow-md" tabindex="0"
                   (click)="selected.set(m)" (keydown.enter)="selected.set(m)">
            <span class="absolute right-3 top-3"><app-menu [items]="menuItems" ariaLabel="Actions du membre" (selected)="onMenu($event, m)" /></span>
            <div class="flex flex-col items-center gap-0.5 pt-1 text-center">
              <app-avatar [name]="m.name" [gender]="m.gender" size="lg" />
              <h3 class="mt-2 text-sm font-semibold">{{ m.name }}</h3>
              <p class="max-w-full truncate text-xs text-muted">{{ m.email }}</p>
            </div>
            <dl class="mt-4 space-y-2 rounded-lg bg-surface-2/60 p-3 text-[13px]">
              <div class="flex items-center justify-between gap-3"><dt class="text-muted">N° d’employé</dt><dd class="font-medium"># {{ number(m) }}</dd></div>
              <div class="flex items-center justify-between gap-3"><dt class="text-muted">Fonction</dt><dd class="truncate font-medium">{{ m.role }}</dd></div>
              <div class="flex items-center justify-between gap-3"><dt class="text-muted">Département</dt><dd class="font-medium">{{ m.department }}</dd></div>
              <div class="flex items-center justify-between gap-3"><dt class="text-muted">Statut</dt>
                <dd class="inline-flex items-center gap-1.5 font-medium"><span class="size-2 rounded-full" [class]="statusDot[m.status]"></span>{{ statusMeta[m.status].label }}</dd></div>
              <div class="flex items-center justify-between gap-3"><dt class="text-muted">Arrivée</dt><dd class="font-medium">{{ m.joiningDate | date: 'd MMM y' }}</dd></div>
            </dl>
            <button type="button" class="btn-outline mt-3 h-8 w-full text-xs" (click)="selected.set(m); $event.stopPropagation()">
              Voir le profil <app-icon name="chevronRight" [size]="14" />
            </button>
          </article>
        }
      </section>
      @if (rows().length > visible().length) {
        <div class="flex flex-col items-center gap-2 pt-2">
          <p class="text-xs text-muted">{{ visible().length }} sur {{ rows().length }} membres affichés</p>
          <button type="button" class="btn-outline" (click)="limit.set(limit() + pageSize)">Afficher plus</button>
        </div>
      }
    } @else {
      <section class="card overflow-hidden" aria-label="Liste des membres">
        <app-data-table [columns]="columns" [rows]="rows()" [rowId]="rowId" itemLabel="Membres" [selectable]="false" (rowClick)="selected.set($event)">
          <ng-template appCell="name" let-row>
            <span class="flex items-center gap-3"><app-avatar [name]="row.name" [gender]="row.gender" />
              <span class="min-w-0"><span class="block truncate font-medium">{{ row.name }}</span><span class="block truncate text-xs text-muted">{{ row.email }}</span></span></span>
          </ng-template>
          <ng-template appCell="role" let-row>{{ row.role }}</ng-template>
          <ng-template appCell="department" let-row>
            <span class="flex items-center gap-2.5"><span class="size-2.5 rounded-full" [class]="departmentDot(row.department)"></span>{{ row.department }}</span>
          </ng-template>
          <ng-template appCell="status" let-row>
            <app-badge [tone]="statusDetails(row.status).tone" [icon]="statusDetails(row.status).icon">{{ statusDetails(row.status).label }}</app-badge>
          </ng-template>
          <ng-template appCell="joiningDate" let-row>{{ row.joiningDate | date: 'd MMM y' }}</ng-template>
          <ng-template appCell="actions" let-row>
            <span (click)="$event.stopPropagation()"><app-menu [items]="menuItems" ariaLabel="Actions du membre" (selected)="onMenu($event, row)" /></span>
          </ng-template>
        </app-data-table>
      </section>
    }

    @if (creating()) {
      <app-member-create-modal (created)="selected.set($event)" (closed)="creating.set(false)" />
    }
    @if (selected(); as employee) {
      <app-member-drawer [employee]="employee" (closed)="selected.set(null)" (removed)="remove($event)" />
    }
  `,
})
export class MembersComponent {
  private readonly service = inject(EmployeesService);
  private readonly router = inject(Router);

  protected readonly all = this.service.employees;
  protected readonly departments: string[] = DEPARTMENTS;
  protected readonly statusOptions = Object.values(STATUS_META).map((s) => s.label);
  protected readonly statusMeta = STATUS_META;
  protected readonly deptDot = DEPARTMENT_DOT;
  protected readonly statusDot = { active: 'bg-success', inactive: 'bg-danger', vacation: 'bg-warning' } as const;
  protected readonly pageSize = PAGE;
  protected readonly views: TabItem[] = [
    { id: 'cards', label: 'Cartes', icon: 'kanban' },
    { id: 'list', label: 'Liste', icon: 'list' },
  ];
  protected readonly menuItems: MenuItem[] = [
    { id: 'details', label: 'Aperçu rapide', icon: 'eye' },
    { id: 'open', label: 'Ouvrir le profil', icon: 'arrowUpRight' },
    { id: 'delete', label: 'Supprimer', icon: 'trash', danger: true },
  ];

  protected readonly view = signal('cards');
  protected readonly query = signal('');
  protected readonly role = signal('');
  protected readonly department = signal('');
  protected readonly status = signal('');
  protected readonly limit = signal(PAGE);
  protected readonly creating = signal(false);
  protected readonly selected = signal<Employee | null>(null);

  protected readonly roles = computed(() => [...new Set(this.all().map((e) => e.role))].sort((a, b) => a.localeCompare(b, 'fr')));
  protected readonly statusCounts = computed(() =>
    (Object.keys(STATUS_META) as (keyof typeof STATUS_META)[]).map((k) => ({
      label: STATUS_META[k].label, dot: this.statusDot[k], count: this.all().filter((e) => e.status === k).length,
    })),
  );

  protected readonly filtering = computed(() => !!this.query().trim() || !!this.role() || !!this.department() || !!this.status());
  protected readonly rows = computed(() => {
    const q = this.query().trim().toLowerCase();
    return this.all().filter(
      (e) =>
        (!q || `${e.name} ${e.email} ${e.role}`.toLowerCase().includes(q)) &&
        (!this.role() || e.role === this.role()) &&
        (!this.department() || e.department === this.department()) &&
        (!this.status() || STATUS_META[e.status].label === this.status()),
    );
  });
  protected readonly visible = computed(() => this.rows().slice(0, this.limit()));

  protected readonly columns: TableColumn<Employee>[] = [
    { key: 'name', header: 'Membre', sortable: true },
    { key: 'role', header: 'Fonction', sortable: true },
    { key: 'department', header: 'Département', sortable: true },
    { key: 'status', header: 'Statut', sortable: true, sortValue: (e) => STATUS_META[e.status].label },
    { key: 'joiningDate', header: 'Date d’arrivée', sortable: true },
    { key: 'actions', header: '', class: 'w-12' },
  ];
  protected readonly rowId = (e: Employee): string => e.id;

  protected number = memberNumber;

  protected departmentDot(department: Department): string {
    return this.deptDot[department];
  }

  protected statusDetails(status: EmployeeStatus) {
    return this.statusMeta[status];
  }

  protected clearFilters(): void {
    this.query.set('');
    this.role.set('');
    this.department.set('');
    this.status.set('');
    this.limit.set(PAGE);
  }

  protected onMenu(action: string, m: Employee): void {
    if (action === 'details') this.selected.set(m);
    else if (action === 'open') void this.router.navigate(['/membres', m.id]);
    else this.remove(m.id);
  }

  protected remove(id: string): void {
    this.service.remove(id);
    this.selected.set(null);
  }

  /** Export CSV des membres filtrés (BOM UTF-8 pour qu'Excel lise les accents). */
  protected exportCsv(): void {
    const cell = (v: string) => `"${v.replaceAll('"', '""')}"`;
    const lines = this.rows().map((e) =>
      [e.name, e.email, e.department, e.role, STATUS_META[e.status].label, e.joiningDate].map(cell).join(','),
    );
    const csv = ['Nom,E-mail,Département,Fonction,Statut,Date d’arrivée', ...lines].join('\n');
    const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'membres.csv';
    link.click();
    URL.revokeObjectURL(url);
  }
}
