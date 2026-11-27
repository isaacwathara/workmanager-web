import { Injectable, signal } from '@angular/core';
import { Meeting, NewMeeting } from './dashboard.models';
import { addDays, todayIso } from './dashboard.utils';

/**
 * Données de démonstration : dates RELATIVES à aujourd'hui (les réunions restent « à venir » à chaque rechargement).
 * Les participants sont des identifiants d'employés (e1…e8) et les projets des identifiants de projets (p1…p10).
 */
const t = todayIso();
const SEED: Meeting[] = [
  {
    id: 'm1', title: 'Point de synchro équipe dev', date: addDays(t, 1), time: '10:00', durationMin: 45,
    link: 'https://meet.example.com/dev-sync', projectId: 'p1', attendeeIds: ['e3', 'e6', 'e2', 'e8'],
    agenda: ['Revue des maquettes', 'Points bloquants', 'Prochaines étapes'], createdAt: `${addDays(t, -2)}T09:00:00Z`,
  },
  {
    id: 'm2', title: 'Réunion de projet ABC', date: addDays(t, 2), time: '09:00', durationMin: 60,
    link: '', projectId: 'p1', attendeeIds: ['e1', 'e3', 'e6', 'e8'],
    agenda: ['Avancement', 'Planning du sprint'], createdAt: `${addDays(t, -1)}T15:30:00Z`,
  },
  {
    id: 'm3', title: 'Revue budgétaire de fin d’année', date: addDays(t, 5), time: '14:30', durationMin: 90,
    link: 'https://meet.example.com/budget', projectId: 'p6', attendeeIds: ['e2', 'e5'],
    agenda: ['Consolidation des budgets', 'Écarts du trimestre', 'Décisions'], createdAt: `${addDays(t, -3)}T11:10:00Z`,
  },
];

/**
 * Magasin des réunions (un seul, partagé par le tableau de bord, son modal et son tiroir).
 * TODO API : GET/POST /api/meetings · PATCH/DELETE /api/meetings/{id}
 */
@Injectable({ providedIn: 'root' })
export class MeetingsService {
  private readonly store = signal<Meeting[]>(SEED);
  readonly meetings = this.store.asReadonly();

  get(id: string): Meeting | undefined {
    return this.store().find((m) => m.id === id);
  }

  add(input: NewMeeting): Meeting {
    const meeting: Meeting = { ...input, id: `m${Date.now()}`, createdAt: new Date().toISOString() };
    this.store.update((list) => [...list, meeting]);
    return meeting;
  }

  update(id: string, patch: Partial<NewMeeting>): void {
    this.store.update((list) => list.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  }

  remove(id: string): void {
    this.store.update((list) => list.filter((m) => m.id !== id));
  }
}
