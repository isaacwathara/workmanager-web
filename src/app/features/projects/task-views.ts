import type { ProjectTask, WorkStatus } from './project.model';

/** Événement émis par les vues quand on déplace une tâche (kanban). */
export interface TaskMove {
  id: string;
  status: WorkStatus;
  index: number;
}

/** Demande de création depuis une vue (colonne / groupe de statut précis). */
export interface TaskCreateRequest {
  status: WorkStatus;
}

export type TaskOpen = ProjectTask;
