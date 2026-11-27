import { Injectable, computed, signal } from '@angular/core';
import type { Gender } from '../../shared/ui/avatar.component';
import { NewProject, NewTask, Project, ProjectTask, WorkStatus, progressOf } from './project.model';
import { PROJECTS, TASKS } from './projects.mock';

/**
 * Magasin des projets et de leurs tâches (un seul, partagé par toutes les pages et tiroirs :
 * modifier un statut dans un tiroir met à jour la liste, le kanban et la page de détails).
 *
 * TODO API : remplacer les corps par HttpClient :
 *   GET/POST /api/projects · PATCH/DELETE /api/projects/{id}
 *   GET/POST /api/projects/{id}/tasks · PATCH/DELETE /api/tasks/{id} · POST /api/tasks/{id}/comments
 */
@Injectable({ providedIn: 'root' })
export class ProjectsService {
  private readonly projectStore = signal<Project[]>(PROJECTS);
  private readonly taskStore = signal<ProjectTask[]>(TASKS);

  readonly projects = this.projectStore.asReadonly();
  readonly tasks = this.taskStore.asReadonly();

  /** Tâches regroupées par projet (calculé une fois, relu par toutes les vues). */
  private readonly tasksByProject = computed(() => {
    const map = new Map<string, ProjectTask[]>();
    for (const t of this.taskStore()) {
      const list = map.get(t.projectId);
      if (list) list.push(t);
      else map.set(t.projectId, [t]);
    }
    return map;
  });

  // ---------- Lecture ----------
  project(id: string): Project | undefined {
    return this.projectStore().find((p) => p.id === id);
  }

  tasksOf(projectId: string): ProjectTask[] {
    return this.tasksByProject().get(projectId) ?? [];
  }

  task(id: string): ProjectTask | undefined {
    return this.taskStore().find((t) => t.id === id);
  }

  progressOf(projectId: string): number {
    return progressOf(this.tasksOf(projectId));
  }

  /** Projets auxquels participe un membre (page profil). */
  projectsOfMember(memberId: string): Project[] {
    return this.projectStore().filter((p) => p.memberIds.includes(memberId));
  }

  // ---------- Projets ----------
  addProject(input: NewProject): Project {
    const keys = new Set(this.projectStore().map((p) => p.key));
    const base = (input.name.normalize('NFD').replace(/[^A-Za-z]/g, '').slice(0, 3) || 'PRJ').toUpperCase();
    let key = base;
    for (let n = 2; keys.has(key); n++) key = `${base}${n}`;
    const project: Project = { ...input, id: `p${Date.now()}`, key, createdAt: new Date().toISOString().slice(0, 10) };
    this.projectStore.update((list) => [project, ...list]);
    return project;
  }

  updateProject(id: string, patch: Partial<Omit<Project, 'id' | 'key'>>): void {
    this.projectStore.update((list) => list.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  }

  removeProject(id: string): void {
    this.projectStore.update((list) => list.filter((p) => p.id !== id));
    this.taskStore.update((list) => list.filter((t) => t.projectId !== id));
  }

  // ---------- Tâches ----------
  addTask(input: NewTask): ProjectTask {
    const task: ProjectTask = { ...input, id: `t${Date.now()}`, comments: [] };
    this.taskStore.update((list) => [...list, task]);
    return task;
  }

  updateTask(id: string, patch: Partial<Omit<ProjectTask, 'id' | 'projectId' | 'comments'>>): void {
    this.taskStore.update((list) => list.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  }

  removeTask(id: string): void {
    this.taskStore.update((list) => list.filter((t) => t.id !== id));
  }

  /**
   * Déplace une tâche vers une colonne (statut) à une position donnée : glisser-déposer du kanban.
   * `index` = position dans la colonne d'arrivée (hors tâche déplacée).
   */
  moveTask(id: string, status: WorkStatus, index: number): void {
    this.taskStore.update((all) => {
      const task = all.find((t) => t.id === id);
      if (!task) return all;
      const moved: ProjectTask = { ...task, status };
      const rest = all.filter((t) => t.id !== id);
      const column = rest.filter((t) => t.projectId === task.projectId && t.status === status);
      const anchor = column[index];
      if (anchor) {
        const at = rest.indexOf(anchor);
        return [...rest.slice(0, at), moved, ...rest.slice(at)];
      }
      const last = column[column.length - 1];
      if (last) {
        const at = rest.indexOf(last) + 1;
        return [...rest.slice(0, at), moved, ...rest.slice(at)];
      }
      return [...rest, moved];
    });
  }

  addComment(taskId: string, author: { name: string; gender: Gender | null }, text: string): void {
    const comment = {
      id: `c${Date.now()}`,
      authorName: author.name,
      authorGender: author.gender,
      text: text.trim(),
      createdAt: new Date().toISOString(),
    };
    this.taskStore.update((list) => list.map((t) => (t.id === taskId ? { ...t, comments: [...t.comments, comment] } : t)));
  }

  removeComment(taskId: string, commentId: string): void {
    this.taskStore.update((list) =>
      list.map((t) => (t.id === taskId ? { ...t, comments: t.comments.filter((c) => c.id !== commentId) } : t)),
    );
  }
}
