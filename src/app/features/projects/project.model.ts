import type { Gender } from '../../shared/ui/avatar.component';

/**
 * Modèles des projets et de leurs tâches. Ils refléteront les DTO de l'API Spring Boot.
 * Les membres sont référencés par identifiant (voir EmployeesService) : un seul référentiel de personnes.
 */
export type WorkStatus = 'todo' | 'in-progress' | 'in-review' | 'done';
export type Priority = 'urgent' | 'medium' | 'low';
export type ProjectViewId = 'cards' | 'list';
export type TaskViewId = 'table' | 'kanban' | 'timeline';

export interface TaskComment {
  id: string;
  authorName: string;
  authorGender: Gender | null;
  text: string;
  /** Date-heure ISO. */
  createdAt: string;
}

export interface ProjectTask {
  id: string;
  projectId: string;
  title: string;
  description: string;
  status: WorkStatus;
  priority: Priority;
  /** Section / lot de travail (ex. « Maquettage »). */
  section: string;
  /** Dates ISO (YYYY-MM-DD). */
  startDate: string;
  dueDate: string;
  assigneeIds: string[];
  comments: TaskComment[];
}

export interface Project {
  id: string;
  /** Clé courte lisible (ex. WEB). */
  key: string;
  name: string;
  description: string;
  status: WorkStatus;
  priority: Priority;
  startDate: string;
  dueDate: string;
  tags: string[];
  memberIds: string[];
  createdAt: string;
}

/** Données du formulaire de création (le reste est généré). */
export type NewProject = Omit<Project, 'id' | 'key' | 'createdAt'>;
export type NewTask = Omit<ProjectTask, 'id' | 'comments'>;

/** Avancement d'un projet = part de tâches terminées (0 si aucune tâche). */
export function progressOf(tasks: readonly Pick<ProjectTask, 'status'>[]): number {
  return tasks.length ? Math.round((tasks.filter((t) => t.status === 'done').length / tasks.length) * 100) : 0;
}

/** Tâche en retard : échéance dépassée et non terminée. */
export function isLate(item: { dueDate: string; status: WorkStatus }, today = new Date().toISOString().slice(0, 10)): boolean {
  return item.status !== 'done' && item.dueDate < today;
}
