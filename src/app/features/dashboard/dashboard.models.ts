import type { AvatarPerson } from '../../shared/ui/avatar-stack.component';
import type { IconName } from '../../shared/ui/icons';
import type { WorkStatus } from '../projects/project.model';

/** Modèles du tableau de bord. Les stats viennent des magasins projets / membres ; seules les réunions sont propres à cette page. */

export type ActivityScale = 'week' | 'month' | 'quarter' | 'year';
export type MilestoneRange = '1m' | '3m' | '6m' | '12m';

/** Réunion planifiée (DTO API plus tard : /api/meetings). */
export interface Meeting {
  id: string;
  title: string;
  /** Date ISO (YYYY-MM-DD) et heure de début (HH:mm). */
  date: string;
  time: string;
  durationMin: number;
  /** Lien de visioconférence (vide = aucun). */
  link: string;
  /** Projet concerné (null = réunion générale). */
  projectId: string | null;
  attendeeIds: string[];
  agenda: string[];
  /** Date-heure ISO de création (sert au fil d'activité). */
  createdAt: string;
}
export type NewMeeting = Omit<Meeting, 'id' | 'createdAt'>;

export interface StatsSummary {
  activeProjects: number;
  tasks: number;
  inProgress: number;
  done: number;
}

/** Une ligne de la carte d'activité = un projet. `left` et `width` sont en % de la fenêtre affichée. */
export interface ActivityRow {
  projectId: string;
  name: string;
  key: string;
  /** Tâche en cours du projet (ou son nom si aucune). */
  label: string;
  status: WorkStatus;
  progress: number;
  left: number;
  width: number;
  people: AvatarPerson[];
}

export interface MilestoneBucket {
  label: string;
  planned: number;
  done: number;
}

/** Cible ouverte au clic sur un événement du fil d'activité. */
export type ActivityTarget =
  | { kind: 'project'; projectId: string }
  | { kind: 'task'; projectId: string; taskId: string }
  | { kind: 'meeting'; meetingId: string };

export interface ActivityEvent {
  id: string;
  /** Date ISO (avec heure si `hasTime`). */
  at: string;
  hasTime: boolean;
  icon: IconName;
  actor: string | null;
  verb: string;
  subject: string;
  target: ActivityTarget;
}
