import { Injectable, computed, signal } from '@angular/core';
import { Observable, delay, of, tap } from 'rxjs';
import type { Employee } from './employee.model';
import { EMPLOYEES } from './employees.mock';

/** Données saisies dans le modal de création (sans l'id, généré par le serveur). */
export type NewEmployee = Omit<Employee, 'id' | 'verified' | 'loggedHours' | 'skills' | 'task'> & { skills?: string[] };

/**
 * Magasin des membres (partagé par Membres, Charge de travail et Projets).
 * `employees` est un signal en lecture seule : toute page qui le lit se met à jour
 * automatiquement quand on ajoute / modifie / supprime.
 *
 * TODO API : remplacer les corps par HttpClient :
 *   - chargement : GET    /api/employees
 *   - add        : POST   /api/employees
 *   - update     : PATCH  /api/employees/{id}
 *   - remove     : DELETE /api/employees/{id}
 */
@Injectable({ providedIn: 'root' })
export class EmployeesService {
  private readonly store = signal<Employee[]>(EMPLOYEES);
  readonly employees = this.store.asReadonly();
  /** Index par identifiant (résolution rapide des « membres d'un projet »). */
  readonly byId = computed(() => new Map(this.store().map((e) => [e.id, e] as const)));

  get(id: string): Employee | undefined {
    return this.byId().get(id);
  }

  add(input: NewEmployee): Observable<Employee> {
    const employee: Employee = {
      ...input,
      id: `e${Date.now()}`,
      verified: false, // devient vrai quand la personne accepte l'invitation
      loggedHours: 0,
      skills: input.skills ?? [],
      task: null,
    };
    return of(employee).pipe(
      delay(400),
      tap((e) => this.store.update((list) => [e, ...list])),
    );
  }

  update(id: string, patch: Partial<Omit<Employee, 'id'>>): void {
    this.store.update((list) => list.map((e) => (e.id === id ? { ...e, ...patch } : e)));
  }

  remove(id: string): void {
    this.store.update((list) => list.filter((e) => e.id !== id));
  }
}
