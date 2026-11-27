import type { TabItem } from '../../shared/ui/tabs.component';
import type { WorkStatus } from '../projects/project.model';

/** Sélecteurs de période (mêmes onglets segmentés que partout). */
export const ACTIVITY_SCALES: TabItem[] = [
  { id: 'week', label: 'Semaine' },
  { id: 'month', label: 'Mois' },
  { id: 'quarter', label: 'Trimestre' },
  { id: 'year', label: 'Année' },
];

export const MILESTONE_RANGES: TabItem[] = [
  { id: '1m', label: '1 mois' },
  { id: '3m', label: '3 mois' },
  { id: '6m', label: '6 mois' },
  { id: '12m', label: '1 an' },
];

/** Couleur des barres de la carte d'activité selon le statut du projet (tokens du thème, clair + sombre). */
export const ACTIVITY_BAR: Record<WorkStatus, string> = {
  todo: 'tag-gray ring-1 ring-line',
  'in-progress': 'tag-blue ring-1 ring-info/30',
  'in-review': 'tag-amber ring-1 ring-warning/30',
  done: 'tag-green ring-1 ring-success/30',
};

/** Ordre d'affichage des projets « du jour » : urgents d'abord. */
export const PRIORITY_RANK = { urgent: 0, medium: 1, low: 2 } as const;
