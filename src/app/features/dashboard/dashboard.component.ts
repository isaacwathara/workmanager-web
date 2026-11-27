import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';

import { AvatarStackComponent } from '../../shared/ui/avatar-stack.component';
import { AvatarComponent } from '../../shared/ui/avatar.component';
import { BadgeComponent } from '../../shared/ui/badge.component';
import { EmptyStateComponent } from '../../shared/ui/empty-state.component';
import { IconComponent } from '../../shared/ui/icon.component';
import type { IconName } from '../../shared/ui/icons';
import { MenuComponent, MenuItem } from '../../shared/ui/menu.component';
import { PageHeaderComponent } from '../../shared/ui/page-header.component';
import { PanelComponent } from '../../shared/ui/panel.component';
import { ProgressComponent } from '../../shared/ui/progress.component';
import { StatCardComponent } from '../../shared/ui/stat-card.component';
import { TabsComponent } from '../../shared/ui/tabs.component';
import { ProjectCreateModalComponent } from '../projects/project-create-modal.component';
import { ProjectDrawerComponent } from '../projects/project-drawer.component';
import { PRIORITY_META } from '../projects/project.meta';
import { ProjectsService } from '../projects/projects.service';
import { TaskModalComponent } from '../projects/task-modal.component';
import { MemberCreateModalComponent } from '../team/members/member-create-modal.component';
import { MemberDrawerComponent } from '../team/members/member-drawer.component';
import { EmployeesService } from '../team/shared/employees.service';
import { ACTIVITY_BAR, ACTIVITY_SCALES, MILESTONE_RANGES } from './dashboard.meta';
import { ActivityScale, ActivityTarget, Meeting, MilestoneRange } from './dashboard.models';
import { DashboardService } from './dashboard.service';
import { DAY, clampPct, todayIso, toUtc, windowOf } from './dashboard.utils';
import { MeetingDrawerComponent } from './meeting-drawer.component';
import { MeetingModalComponent } from './meeting-modal.component';
import { TaskTargetModalComponent } from './task-target-modal.component';

type QuickAction = 'project' | 'task' | 'member' | 'meeting';

/**
 * Tableau de bord : raccourcis -> chiffres clés -> carte d'activité / équipe / réunions / projets du jour -> jalons + activité.
 * Même schéma que les autres pages : tout vient des magasins partagés, et les actions ouvrent les MÊMES
 * modals et tiroirs (projet, tâche, membre) ; seule la réunion a ses propres modal et tiroir.
 */
@Component({
  selector: 'app-dashboard',
  imports: [
    DatePipe, PageHeaderComponent, StatCardComponent, PanelComponent, TabsComponent, IconComponent, AvatarComponent, AvatarStackComponent,
    BadgeComponent, ProgressComponent, MenuComponent, EmptyStateComponent, ProjectCreateModalComponent, ProjectDrawerComponent,
    TaskModalComponent, TaskTargetModalComponent, MemberCreateModalComponent, MemberDrawerComponent, MeetingModalComponent, MeetingDrawerComponent,
  ],
  templateUrl: './dashboard.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardComponent {
  private readonly service = inject(DashboardService);
  private readonly projects = inject(ProjectsService);
  private readonly members = inject(EmployeesService);
  private readonly router = inject(Router);

  // --- Temps (« Actualiser » relit la date du jour) ---
  protected readonly today = signal(todayIso());
  protected readonly updatedAt = signal(new Date());

  // --- Sélecteurs de période ---
  protected readonly scales = ACTIVITY_SCALES;
  protected readonly ranges = MILESTONE_RANGES;
  protected readonly scale = signal<string>('month');
  protected readonly range = signal<string>('6m');

  // --- Données ---
  protected readonly stats = this.service.stats;
  protected readonly focus = this.service.focusProjects;
  protected readonly team = this.service.topMembers;
  protected readonly activity = this.service.activity;
  protected readonly meetings = computed(() => this.service.upcomingMeetings(this.today()));
  protected readonly rows = computed(() => this.service.activityRows(this.scale() as ActivityScale, this.today()));
  protected readonly milestones = computed(() => this.service.milestones(this.range() as MilestoneRange, this.today()));
  protected readonly milestoneMax = computed(() => Math.max(1, ...this.milestones().map((b) => b.planned)));
  protected readonly allTeam = this.members.employees;

  /** Repère « aujourd'hui » de la carte d'activité (null = hors de la période affichée). */
  protected readonly todayPos = computed<number | null>(() => {
    const w = windowOf(this.scale() as ActivityScale, this.today());
    const ms = toUtc(this.today()) + DAY / 2;
    return ms >= w.start && ms < w.end ? clampPct(ms, w) : null;
  });
  /** Graduations de l'axe (on masque celle qui chevauche le repère « Aujourd'hui »). */
  protected readonly ticks = computed(() => {
    const pos = this.todayPos();
    return windowOf(this.scale() as ActivityScale, this.today()).ticks.filter((t) => pos === null || Math.abs(t.pos - pos) > 8);
  });

  // --- Superpositions (modals et tiroirs) ---
  protected readonly creatingProject = signal(false);
  protected readonly creatingMember = signal(false);
  protected readonly creatingMeeting = signal(false);
  protected readonly pickingTaskProject = signal(false);
  protected readonly newTaskProjectId = signal<string | null>(null);
  protected readonly openTask = signal<{ projectId: string; taskId: string } | null>(null);
  protected readonly selectedProjectId = signal<string | null>(null);
  protected readonly selectedMemberId = signal<string | null>(null);
  protected readonly selectedMeetingId = signal<string | null>(null);
  protected readonly selectedMember = computed(() => {
    const id = this.selectedMemberId();
    return id ? this.members.get(id) : undefined;
  });

  // --- Présentation ---
  protected readonly priorityMeta = PRIORITY_META;
  protected readonly bar = ACTIVITY_BAR;
  protected readonly quickActions: { id: QuickAction; label: string; icon: IconName; tone: string }[] = [
    { id: 'project', label: 'Nouveau projet', icon: 'folder', tone: 'tag-gray' },
    { id: 'task', label: 'Nouvelle tâche', icon: 'checkCircle', tone: 'tag-blue' },
    { id: 'member', label: 'Ajouter un membre', icon: 'userPlus', tone: 'tag-amber' },
    { id: 'meeting', label: 'Planifier une réunion', icon: 'calendar', tone: 'tag-green' },
  ];
  protected readonly headerMenu: MenuItem[] = [
    { id: 'refresh', label: 'Actualiser', icon: 'spinner' },
    { id: 'projects', label: 'Voir les projets', icon: 'folder' },
    { id: 'members', label: 'Voir les membres', icon: 'users' },
    { id: 'workload', label: 'Charge de travail', icon: 'layers' },
  ];
  protected readonly teamMenu: MenuItem[] = [
    { id: 'all', label: 'Voir tous les membres', icon: 'users' },
    { id: 'add', label: 'Ajouter un membre', icon: 'userPlus' },
  ];
  protected readonly projectMenu: MenuItem[] = [
    { id: 'details', label: 'Aperçu rapide', icon: 'eye' },
    { id: 'open', label: 'Ouvrir la page', icon: 'arrowUpRight' },
    { id: 'task', label: 'Nouvelle tâche', icon: 'plus' },
  ];

  protected readonly everyone = computed(() => this.allTeam().map((e) => ({ name: e.name, gender: e.gender })));

  // ---------- Actions ----------
  protected runQuick(action: QuickAction): void {
    if (action === 'project') this.creatingProject.set(true);
    else if (action === 'task') this.pickingTaskProject.set(true);
    else if (action === 'member') this.creatingMember.set(true);
    else this.creatingMeeting.set(true);
  }

  protected onHeaderMenu(action: string): void {
    if (action === 'refresh') this.refresh();
    else if (action === 'projects') void this.router.navigate(['/projets']);
    else if (action === 'members') void this.router.navigate(['/membres']);
    else void this.router.navigate(['/teams/workload']);
  }

  protected onTeamMenu(action: string): void {
    if (action === 'all') void this.router.navigate(['/membres']);
    else this.creatingMember.set(true);
  }

  protected onProjectMenu(action: string, projectId: string): void {
    if (action === 'details') this.selectedProjectId.set(projectId);
    else if (action === 'open') void this.router.navigate(['/projets', projectId]);
    else this.newTaskProjectId.set(projectId);
  }

  protected openTarget(target: ActivityTarget): void {
    if (target.kind === 'project') this.selectedProjectId.set(target.projectId);
    else if (target.kind === 'task') this.openTask.set({ projectId: target.projectId, taskId: target.taskId });
    else this.selectedMeetingId.set(target.meetingId);
  }

  protected removeMember(id: string): void {
    this.members.remove(id);
    this.selectedMemberId.set(null);
  }

  protected refresh(): void {
    this.today.set(todayIso());
    this.updatedAt.set(new Date());
  }

  // ---------- Helpers de présentation ----------
  protected progress(projectId: string): number {
    return this.projects.progressOf(projectId);
  }
  protected comments(projectId: string): number {
    return this.service.commentCount(projectId);
  }
  protected taskTotal(projectId: string): number {
    return this.service.taskCount(projectId);
  }
  protected barHeight(value: number): number {
    return (value / this.milestoneMax()) * 85;
  }
  protected attendees(m: Meeting) {
    return m.attendeeIds
      .map((id) => this.members.get(id))
      .filter((e): e is NonNullable<typeof e> => !!e)
      .map((e) => ({ name: e.name, gender: e.gender }));
  }
  protected projectPeople = this.service.peopleOf.bind(this.service);
}
