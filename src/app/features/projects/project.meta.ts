import type { BadgeTone } from '../../shared/ui/badge.component';
import type { IconName } from '../../shared/ui/icons';
import type { Priority, WorkStatus } from './project.model';

/** Apparence de chaque statut : MÊME table pour projets, tâches, colonnes kanban et filtres. */
export const WORK_STATUS_META: Record<WorkStatus, { label: string; tone: BadgeTone; icon: IconName; dot: string }> = {
  todo: { label: 'À faire', tone: 'neutral', icon: 'clock', dot: 'bg-secondary' },
  'in-progress': { label: 'En cours', tone: 'info', icon: 'spinner', dot: 'bg-info' },
  'in-review': { label: 'En revue', tone: 'warning', icon: 'zap', dot: 'bg-warning' },
  done: { label: 'Terminé', tone: 'success', icon: 'checkCircle', dot: 'bg-success' },
};
export const WORK_STATUSES = Object.keys(WORK_STATUS_META) as WorkStatus[];

export const PRIORITY_META: Record<Priority, { label: string; tone: BadgeTone; icon: IconName }> = {
  urgent: { label: 'Urgente', tone: 'danger', icon: 'flame' },
  medium: { label: 'Moyenne', tone: 'info', icon: 'flag' },
  low: { label: 'Faible', tone: 'success', icon: 'flag' },
};
export const PRIORITIES = Object.keys(PRIORITY_META) as Priority[];

/** Suggestions d'étiquettes proposées à la création d'un projet. */
export const TAG_SUGGESTIONS = ['Site web', 'Application mobile', 'Design system', 'Tableau de bord', 'Marketing', 'Finance', 'Infrastructure', 'RH'];
