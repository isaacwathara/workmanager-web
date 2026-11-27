import { Injectable, computed, inject } from '@angular/core';

import type { AvatarPerson } from '../../shared/ui/avatar-stack.component';
import { EmployeesService } from '../team/shared/employees.service';
import { ProjectsService } from '../projects/projects.service';
import type { Project } from '../projects/project.model';
import { PRIORITY_RANK } from './dashboard.meta';
import { ActivityEvent, ActivityRow, ActivityScale, MilestoneBucket, MilestoneRange, StatsSummary } from './dashboard.models';
import { DAY, clampPct, milestoneBuckets, toUtc, windowOf } from './dashboard.utils';
import { MeetingsService } from './meetings.service';

/**
 * Tout le tableau de bord est CALCULÉ à partir des magasins existants (projets, tâches, membres, réunions) :
 * créer un projet ou terminer une tâche ailleurs met le tableau de bord à jour sans rien recharger.
 *
 * TODO API : à terme, GET /api/dashboard (stats, activité) remplace ces calculs côté client.
 */
@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly projects = inject(ProjectsService);
  private readonly members = inject(EmployeesService);
  private readonly meetings = inject(MeetingsService);

  /** Chiffres clés (4 cartes du haut). */
  readonly stats = computed<StatsSummary>(() => {
    const tasks = this.projects.tasks();
    return {
      activeProjects: this.projects.projects().filter((p) => p.status !== 'done').length,
      tasks: tasks.length,
      inProgress: tasks.filter((t) => t.status === 'in-progress').length,
      done: tasks.filter((t) => t.status === 'done').length,
    };
  });

  /** Projets « du jour » : actifs, urgents d'abord puis échéance la plus proche. */
  readonly focusProjects = computed(() =>
    this.projects
      .projects()
      .filter((p) => p.status === 'in-progress' || p.status === 'in-review')
      .sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] || a.dueDate.localeCompare(b.dueDate))
      .slice(0, 4),
  );

  /** Équipe : les 4 membres avec le plus de tâches ouvertes (à égalité : ordre du référentiel). */
  readonly topMembers = computed(() => {
    const load = new Map<string, number>();
    for (const t of this.projects.tasks()) {
      if (t.status === 'done') continue;
      for (const id of t.assigneeIds) load.set(id, (load.get(id) ?? 0) + 1);
    }
    return this.members
      .employees()
      .map((e) => ({ employee: e, open: load.get(e.id) ?? 0 }))
      .sort((a, b) => b.open - a.open)
      .slice(0, 4);
  });

  /** Réunions à venir (aujourd'hui compris), la plus proche d'abord. */
  upcomingMeetings(today: string, limit = 3) {
    return this.meetings
      .meetings()
      .filter((m) => m.date >= today)
      .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))
      .slice(0, limit);
  }

  /** Lignes de la carte d'activité pour la période choisie : un projet = une barre. */
  activityRows(scale: ActivityScale, today: string): ActivityRow[] {
    const w = windowOf(scale, today);
    return this.projects
      .projects()
      .filter((p) => p.status !== 'done' && toUtc(p.startDate) < w.end && toUtc(p.dueDate) + DAY > w.start)
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      .slice(0, 6)
      .map((p) => {
        const left = clampPct(toUtc(p.startDate), w);
        const right = clampPct(toUtc(p.dueDate) + DAY, w);
        return {
          projectId: p.id, name: p.name, key: p.key, status: p.status,
          label: this.currentTaskTitle(p) ?? p.name,
          progress: this.projects.progressOf(p.id),
          left, width: Math.max(4, right - left),
          people: this.peopleOf(p),
        };
      });
  }

  milestones(range: MilestoneRange, today: string): MilestoneBucket[] {
    return milestoneBuckets(range, today, this.projects.tasks());
  }

  /** Fil d'activité : commentaires, projets créés, réunions planifiées (déjà survenus), du plus récent au plus ancien. */
  readonly activity = computed<ActivityEvent[]>(() => {
    const now = new Date().toISOString();
    const events: ActivityEvent[] = [];
    for (const t of this.projects.tasks()) {
      for (const c of t.comments) {
        events.push({
          id: c.id, at: c.createdAt, hasTime: true, icon: 'message', actor: c.authorName, verb: 'a commenté', subject: t.title,
          target: { kind: 'task', projectId: t.projectId, taskId: t.id },
        });
      }
    }
    for (const p of this.projects.projects()) {
      events.push({
        id: `p-${p.id}`, at: p.createdAt, hasTime: false, icon: 'folder', actor: null, verb: 'Nouveau projet :', subject: p.name,
        target: { kind: 'project', projectId: p.id },
      });
    }
    for (const m of this.meetings.meetings()) {
      events.push({
        id: `m-${m.id}`, at: m.createdAt, hasTime: true, icon: 'calendar', actor: null, verb: 'Réunion planifiée :', subject: m.title,
        target: { kind: 'meeting', meetingId: m.id },
      });
    }
    return events
      .filter((e) => e.at <= now)
      .sort((a, b) => b.at.localeCompare(a.at))
      .slice(0, 8);
  });

  // ---------- Présentation (utilisés par le template via la page) ----------
  /** Messages de toutes les tâches d'un projet. */
  commentCount(projectId: string): number {
    return this.projects.tasksOf(projectId).reduce((sum, t) => sum + t.comments.length, 0);
  }

  taskCount(projectId: string): number {
    return this.projects.tasksOf(projectId).length;
  }

  peopleOf(p: Project): AvatarPerson[] {
    return p.memberIds
      .map((id) => this.members.get(id))
      .filter((e): e is NonNullable<typeof e> => !!e)
      .map((e) => ({ name: e.name, gender: e.gender }));
  }

  private currentTaskTitle(p: Project): string | undefined {
    const tasks = this.projects.tasksOf(p.id);
    return (tasks.find((t) => t.status === 'in-progress') ?? tasks.find((t) => t.status === 'in-review') ?? tasks.find((t) => t.status === 'todo'))?.title;
  }
}
