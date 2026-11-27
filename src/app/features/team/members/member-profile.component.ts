import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { AvatarComponent } from '../../../shared/ui/avatar.component';
import { BadgeComponent } from '../../../shared/ui/badge.component';
import { EmptyStateComponent } from '../../../shared/ui/empty-state.component';
import { IconComponent } from '../../../shared/ui/icon.component';
import { ProgressComponent } from '../../../shared/ui/progress.component';
import { TabItem, TabsComponent } from '../../../shared/ui/tabs.component';
import { colorOf } from '../../../shared/ui/tag.component';
import { WORK_STATUS_META } from '../../projects/project.meta';
import { ProjectsService } from '../../projects/projects.service';
import { DEPARTMENT_DOT, Employee, STATUS_META, memberNumber, tenureYears } from '../shared/employee.model';
import { workloadPercent } from '../workload/workload';

const BANNERS = {
  blue: 'from-info/25 via-violet/15 to-surface-2',
  green: 'from-success/25 via-info/15 to-surface-2',
  amber: 'from-warning/25 via-danger/15 to-surface-2',
  violet: 'from-violet/25 via-info/15 to-surface-2',
} as const;

/**
 * Profil d'un membre (bannière, identité, onglets Profil / Projets / Charge).
 * MÊME composant dans le tiroir (`layout="compact"`) et sur la page (`layout="full"`).
 */
@Component({
  selector: 'app-member-profile',
  imports: [DatePipe, RouterLink, AvatarComponent, BadgeComponent, EmptyStateComponent, IconComponent, ProgressComponent, TabsComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="h-24 rounded-xl bg-gradient-to-br" [class]="banner()"></div>
    <div class="-mt-10 flex items-end gap-4 px-4">
      <app-avatar [name]="employee().name" [gender]="employee().gender" size="xl" class="ring-4 ring-surface" />
      <div class="min-w-0 pb-1">
        <h2 class="truncate text-lg font-semibold tracking-tight">{{ employee().name }}</h2>
        <p class="truncate text-sm text-muted">{{ employee().role }}</p>
      </div>
      <span class="ml-auto pb-1"><app-badge [tone]="status().tone" [icon]="status().icon">{{ status().label }}</app-badge></span>
    </div>

    <p class="mt-3 flex items-center gap-2 px-4 text-sm text-muted">
      <app-icon [name]="employee().verified ? 'verified' : 'alert'" [size]="16" [class]="employee().verified ? 'text-success' : 'text-danger'" />
      <a class="truncate hover:text-ink hover:underline" [href]="'mailto:' + employee().email">{{ employee().email }}</a>
      <span class="shrink-0">· {{ employee().verified ? 'e-mail vérifié' : 'invitation en attente' }}</span>
    </p>

    <div class="mt-5"><app-tabs [tabs]="tabs()" [(value)]="tab" ariaLabel="Sections du profil" /></div>

    <div class="mt-4">
      @switch (tab()) {
        @case ('profile') {
          <div [class]="layout() === 'full' ? 'grid gap-6 md:grid-cols-2' : 'space-y-6'">
            <section>
              <h3 class="section-title mb-1">Emploi</h3>
              <dl class="divide-y divide-line/70 text-sm">
                @for (row of jobRows(); track row.label) {
                  <div class="flex items-center justify-between gap-4 py-2.5"><dt class="text-muted">{{ row.label }}</dt><dd class="min-w-0 text-right font-medium">{{ row.value }}</dd></div>
                }
                <div class="flex items-center justify-between gap-4 py-2.5"><dt class="text-muted">Département</dt>
                  <dd class="inline-flex items-center gap-2 font-medium"><span class="size-2 rounded-full" [class]="dot()"></span>{{ employee().department }}</dd></div>
                <div class="flex items-center justify-between gap-4 py-2.5"><dt class="text-muted">Date d’arrivée</dt>
                  <dd class="font-medium">{{ employee().joiningDate | date: 'd MMMM y' }}</dd></div>
              </dl>
            </section>
            <section>
              <h3 class="section-title mb-3">Compétences</h3>
              <div class="flex flex-wrap gap-1.5">
                @for (skill of employee().skills; track skill) {
                  <span class="pill tag-violet px-2.5 py-1 text-[13px]">{{ skill }}</span>
                } @empty {
                  <p class="text-sm text-muted">Aucune compétence renseignée.</p>
                }
              </div>
            </section>
          </div>
        }
        @case ('projects') {
          <ul class="space-y-2">
            @for (p of projects(); track p.id) {
              <li>
                <a [routerLink]="['/projets', p.id]" class="block rounded-xl border border-line p-3.5 transition-colors hover:bg-surface-2/70">
                  <span class="flex items-center justify-between gap-3">
                    <span class="min-w-0"><span class="block truncate text-sm font-medium">{{ p.name }}</span><span class="block text-xs text-muted">{{ p.key }} · échéance {{ p.dueDate | date: 'd MMM y' }}</span></span>
                    <app-badge [tone]="projectStatus[p.status].tone" [icon]="projectStatus[p.status].icon">{{ projectStatus[p.status].label }}</app-badge>
                  </span>
                  <app-progress class="mt-3" [value]="progressOf(p.id)" />
                </a>
              </li>
            } @empty {
              <app-empty-state icon="folder" title="Aucun projet" text="Ce membre n’est rattaché à aucun projet pour le moment." />
            }
          </ul>
        }
        @case ('workload') {
          <section>
            <div class="mb-1.5 flex items-center justify-between text-sm">
              <span class="text-muted">Heures de la semaine</span>
              <span class="font-medium" [class.text-danger]="percent() > 100">{{ employee().loggedHours }} / {{ employee().capacityHours }} h</span>
            </div>
            <app-progress [value]="percent()" label="Charge de travail" />
            @if (percent() > 100) {
              <p class="mt-2 text-xs text-danger">Surcharge : {{ percent() }} % de la capacité hebdomadaire.</p>
            }
            <dl class="mt-4 divide-y divide-line/70 text-sm">
              <div class="flex items-center justify-between gap-4 py-2.5"><dt class="text-muted">Tâche en cours</dt><dd class="min-w-0 text-right font-medium">{{ employee().task?.title ?? 'Aucune tâche active' }}</dd></div>
              <div class="flex items-center justify-between gap-4 py-2.5"><dt class="text-muted">Tâches de projet ouvertes</dt><dd class="font-medium">{{ openTasks().length }}</dd></div>
            </dl>
            @if (openTasks().length) {
              <h3 class="section-title mb-2 mt-5">Prochaines échéances</h3>
              <ul class="space-y-1.5">
                @for (t of openTasks().slice(0, 5); track t.id) {
                  <li class="flex items-center justify-between gap-3 rounded-lg bg-surface-2/60 px-3 py-2 text-sm">
                    <span class="truncate">{{ t.title }}</span>
                    <span class="shrink-0 text-xs text-muted">{{ t.dueDate | date: 'd MMM' }}</span>
                  </li>
                }
              </ul>
            }
          </section>
        }
      }
    </div>
  `,
})
export class MemberProfileComponent {
  private readonly projectsService = inject(ProjectsService);

  readonly employee = input.required<Employee>();
  readonly layout = input<'compact' | 'full'>('compact');

  protected readonly tab = signal('profile');
  protected readonly projectStatus = WORK_STATUS_META;

  protected readonly status = computed(() => STATUS_META[this.employee().status]);
  protected readonly dot = computed(() => DEPARTMENT_DOT[this.employee().department]);
  protected readonly banner = computed(() => BANNERS[colorOf(this.employee().name) as keyof typeof BANNERS] ?? BANNERS.blue);
  protected readonly percent = computed(() => workloadPercent(this.employee()));
  protected readonly projects = computed(() => this.projectsService.projectsOfMember(this.employee().id));
  protected readonly openTasks = computed(() =>
    this.projectsService.tasks()
      .filter((t) => t.assigneeIds.includes(this.employee().id) && t.status !== 'done')
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
  );
  protected readonly tabs = computed<TabItem[]>(() => [
    { id: 'profile', label: 'Profil' },
    { id: 'projects', label: 'Projets', count: this.projects().length },
    { id: 'workload', label: 'Charge' },
  ]);
  protected readonly jobRows = computed(() => [
    { label: 'N° d’employé', value: `# ${memberNumber(this.employee())}` },
    { label: 'Fonction', value: this.employee().role },
    { label: 'Ancienneté', value: `${tenureYears(this.employee()).toFixed(1).replace('.', ',')} an(s)` },
  ]);

  protected progressOf(id: string): number {
    return this.projectsService.progressOf(id);
  }
}
