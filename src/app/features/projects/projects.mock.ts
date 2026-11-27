import type { Priority, Project, ProjectTask, WorkStatus } from './project.model';

/**
 * Données de démonstration. Remplacées plus tard par GET /api/projects et /api/projects/{id}/tasks.
 * Les membres sont des identifiants d'employés (voir team/shared/employees.mock.ts : e1…e8 = les 8 premiers).
 */
type TaskSeed = [section: string, title: string, description: string, status: WorkStatus, priority: Priority, startOffset: number, duration: number, assignees: number[]];

interface ProjectSeed {
  key: string;
  name: string;
  description: string;
  status: WorkStatus;
  priority: Priority;
  start: string;
  due: string;
  tags: string[];
  members: number[];
  tasks: TaskSeed[];
}

const addDays = (iso: string, days: number): string => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

const SEEDS: ProjectSeed[] = [
  {
    key: 'DASH', name: 'Tableau de bord ABC', status: 'in-progress', priority: 'urgent', start: '2026-10-19', due: '2027-02-02', tags: ['Tableau de bord'],
    description: 'Concevoir et livrer le tableau de bord de suivi des indicateurs clés pour les équipes ABC, de la maquette filaire à l’interface finale.',
    members: [3, 6, 2, 8],
    tasks: [
      ['Maquettage', 'Wireframe du tableau de bord', 'Créer le wireframe de la page Tableau de bord', 'done', 'urgent', 0, 10, [3, 6]],
      ['Maquettage', 'Wireframe des analyses', 'Créer le wireframe de la page Analyses', 'done', 'urgent', 5, 12, [3, 2]],
      ['Design haute fidélité', 'Maquette HD du tableau de bord', 'Créer la maquette haute fidélité de la page Tableau de bord', 'in-progress', 'urgent', 20, 21, [3, 6, 2]],
      ['Design haute fidélité', 'Maquette HD des analyses', 'Créer la maquette haute fidélité de la page Analyses', 'in-progress', 'medium', 28, 21, [3, 2]],
      ['Design haute fidélité', 'Parcours d’inscription', 'Concevoir l’écran d’inscription et d’accueil', 'in-review', 'medium', 14, 14, [6, 8]],
      ['Développement', 'Intégration des graphiques', 'Intégrer les composants de visualisation de données', 'todo', 'low', 55, 25, [8]],
    ],
  },
  {
    key: 'WEB', name: 'Refonte du site Partone Consultancy', status: 'in-progress', priority: 'urgent', start: '2026-10-05', due: '2026-12-21', tags: ['Site web'],
    description: 'Refonte complète du site vitrine : nouvelle page d’accueil, pages services, blog et formulaire de contact optimisé pour la conversion.',
    members: [1, 3, 6, 8, 2],
    tasks: [
      ['Conception', 'Maquettes de la page d’accueil', 'Produire les maquettes desktop et mobile', 'done', 'medium', 0, 14, [6]],
      ['Conception', 'Validation du design MTC', 'Faire valider la direction artistique par le client', 'done', 'low', 10, 9, [1, 6]],
      ['Contenu', 'Modifier le contenu de la page d’accueil', 'Réécrire les titres et l’argumentaire commercial', 'in-progress', 'urgent', 25, 21, [1, 8]],
      ['Contenu', 'Rédaction des pages services', 'Rédiger les 6 pages services', 'todo', 'medium', 35, 20, [2]],
      ['Développement', 'Intégration de la page d’accueil', 'Intégrer la maquette validée', 'in-review', 'urgent', 30, 18, [3, 8]],
      ['Développement', 'Formulaire de contact', 'Formulaire avec validation et envoi par e-mail', 'todo', 'medium', 45, 10, [8]],
    ],
  },
  {
    key: 'APP', name: 'Application mobile Sosro', status: 'in-progress', priority: 'medium', start: '2026-09-14', due: '2027-01-30', tags: ['Application mobile'],
    description: 'Application mobile iOS et Android de commande et de suivi pour les clients Sosro, avec notifications et paiement intégré.',
    members: [3, 8, 4, 6],
    tasks: [
      ['Design', 'Design haute fidélité', 'Concevoir les écrans principaux de l’application', 'done', 'medium', 0, 30, [6]],
      ['Design', 'Test utilisateur', 'Organiser 8 sessions de test d’interface', 'in-progress', 'medium', 40, 14, [4, 6]],
      ['Développement', 'Authentification', 'Connexion, inscription et récupération du mot de passe', 'done', 'urgent', 25, 20, [3]],
      ['Développement', 'Catalogue et panier', 'Parcours de commande complet', 'in-progress', 'urgent', 45, 35, [3, 8]],
      ['Développement', 'Notifications push', 'Intégrer les notifications et leurs préférences', 'todo', 'low', 80, 20, [8]],
    ],
  },
  {
    key: 'DSG', name: 'Système de design Nexa', status: 'in-review', priority: 'urgent', start: '2026-09-28', due: '2026-12-12', tags: ['Design system'],
    description: 'Bibliothèque de composants et tokens de design partagés entre les produits, avec documentation et guide de contribution.',
    members: [6, 3, 7],
    tasks: [
      ['Fondations', 'Tokens de couleurs et typographie', 'Définir les variables de base', 'done', 'medium', 0, 10, [6]],
      ['Composants', 'Révision des composants Nexa', 'Réviser boutons, champs et cartes', 'done', 'medium', 12, 18, [6, 7]],
      ['Composants', 'V0.1 – Système de composants', 'Version candidate de la bibliothèque', 'in-review', 'urgent', 25, 25, [3, 6]],
      ['Documentation', 'Guide de contribution', 'Documenter le processus de contribution', 'todo', 'low', 40, 12, [7]],
    ],
  },
  {
    key: 'INF', name: 'Migration cloud de l’infrastructure', status: 'in-review', priority: 'urgent', start: '2026-08-31', due: '2026-12-18', tags: ['Infrastructure'],
    description: 'Migrer les services hébergés sur site vers le cloud avec supervision, sauvegardes et plan de reprise d’activité.',
    members: [3, 4, 8],
    tasks: [
      ['Préparation', 'Audit de l’existant', 'Inventaire des services et dépendances', 'done', 'medium', 0, 20, [3]],
      ['Préparation', 'Audit des droits d’accès', 'Revoir les accès et rôles', 'done', 'medium', 10, 15, [4]],
      ['Migration', 'Migration des bases de données', 'Basculer les bases avec réplication', 'in-review', 'urgent', 40, 35, [3, 8]],
      ['Migration', 'Supervision et alertes', 'Mettre en place la supervision', 'in-progress', 'medium', 60, 25, [8]],
    ],
  },
  {
    key: 'FIN', name: 'Clôture budgétaire annuelle', status: 'in-progress', priority: 'medium', start: '2026-10-26', due: '2026-12-31', tags: ['Finance'],
    description: 'Consolider les budgets des départements, réaliser la revue trimestrielle et préparer les états de clôture.',
    members: [2, 5],
    tasks: [
      ['Consolidation', 'Revue budgétaire trimestrielle', 'Coordonner la revue avec les départements', 'in-progress', 'medium', 0, 20, [2]],
      ['Consolidation', 'Rapprochement bancaire', 'Rapprocher les relevés d’octobre et novembre', 'done', 'low', 5, 12, [5]],
      ['Facturation', 'Planifier la facturation', 'Planifier et déléguer les factures de fin d’année', 'in-progress', 'urgent', 10, 25, [5, 2]],
    ],
  },
  {
    key: 'MKT', name: 'Campagne de lancement printemps', status: 'todo', priority: 'low', start: '2026-12-14', due: '2027-02-15', tags: ['Marketing'],
    description: 'Campagne multicanale pour le lancement de la gamme de printemps : visuels, calendrier éditorial et suivi des performances.',
    members: [1, 7],
    tasks: [
      ['Stratégie', 'Cadrage de la campagne', 'Objectifs, cibles et budget', 'todo', 'medium', 0, 10, [1]],
      ['Création', 'Visuels de la campagne', 'Valider les visuels finaux', 'todo', 'low', 12, 20, [1, 7]],
      ['Création', 'Calendrier éditorial', 'Planifier les publications sur 8 semaines', 'todo', 'low', 20, 14, [7]],
    ],
  },
  {
    key: 'RH', name: 'Programme d’intégration 2027', status: 'todo', priority: 'medium', start: '2026-12-07', due: '2027-01-15', tags: ['RH'],
    description: 'Repenser le parcours d’intégration des nouveaux arrivants : checklist, formations et accompagnement par un référent.',
    members: [4, 5],
    tasks: [
      ['Parcours', 'Checklist d’intégration', 'Superviser et fiabiliser la checklist', 'todo', 'medium', 0, 14, [4]],
      ['Parcours', 'Plan de formation', 'Construire le catalogue de formations', 'todo', 'low', 10, 18, [4, 5]],
    ],
  },
  {
    key: 'DOC', name: 'Refonte de la documentation interne', status: 'done', priority: 'low', start: '2026-08-03', due: '2026-11-15', tags: ['Infrastructure'],
    description: 'Réorganiser et mettre à jour la documentation technique et métier pour la rendre accessible à tous les services.',
    members: [7, 4],
    tasks: [
      ['Audit', 'Inventaire des documents', 'Recenser les documents existants', 'done', 'low', 0, 14, [7]],
      ['Rédaction', 'Mise à jour des guides', 'Mettre à jour les guides utilisateurs', 'done', 'medium', 14, 40, [7, 4]],
    ],
  },
  {
    key: 'CRM', name: 'Déploiement du CRM commercial', status: 'done', priority: 'medium', start: '2026-07-06', due: '2026-11-05', tags: ['Site web'],
    description: 'Choisir, configurer et déployer le CRM commercial, avec reprise des données clients et formation des équipes.',
    members: [1, 5, 2],
    tasks: [
      ['Mise en place', 'Configuration du CRM', 'Paramétrer les pipelines et les champs', 'done', 'medium', 0, 35, [1, 5]],
      ['Mise en place', 'Reprise des données clients', 'Importer et dédoublonner les contacts', 'done', 'urgent', 30, 30, [2, 5]],
      ['Formation', 'Formation des équipes', 'Former les équipes commerciales', 'done', 'low', 70, 20, [1]],
    ],
  },
];

const COMMENTS: Record<string, { author: string; gender: 'male' | 'female'; text: string; at: string }[]> = {
  'DASH-3': [
    { author: 'Jasmine Dizzy', gender: 'female', text: 'Que pensez-vous de ce style ? J’ai ajusté la grille à 12 colonnes.', at: '2026-11-25T09:20:00Z' },
    { author: 'Sarah Collins', gender: 'female', text: 'C’est bien, mais il faut respecter la direction du brief.', at: '2026-11-25T11:05:00Z' },
  ],
  'WEB-3': [{ author: 'Jorg Rownlig', gender: 'male', text: 'Version 2 du texte d’accroche envoyée au client pour validation.', at: '2026-11-26T14:40:00Z' }],
};

export const PROJECTS: Project[] = SEEDS.map((s, i) => ({
  id: `p${i + 1}`,
  key: s.key,
  name: s.name,
  description: s.description,
  status: s.status,
  priority: s.priority,
  startDate: s.start,
  dueDate: s.due,
  tags: s.tags,
  memberIds: s.members.map((n) => `e${n}`),
  createdAt: addDays(s.start, -7),
}));

export const TASKS: ProjectTask[] = SEEDS.flatMap((s, i) =>
  s.tasks.map(([section, title, description, status, priority, startOffset, duration, assignees], j): ProjectTask => {
    const key = `${s.key}-${j + 1}`;
    const start = addDays(s.start, startOffset);
    return {
      id: `t-${key.toLowerCase()}`,
      projectId: `p${i + 1}`,
      title,
      description,
      status,
      priority,
      section,
      startDate: start,
      dueDate: addDays(start, duration),
      assigneeIds: assignees.map((n) => `e${n}`),
      comments: (COMMENTS[key] ?? []).map((c, k) => ({
        id: `c-${key}-${k}`,
        authorName: c.author,
        authorGender: c.gender,
        text: c.text,
        createdAt: c.at,
      })),
    };
  }),
);
