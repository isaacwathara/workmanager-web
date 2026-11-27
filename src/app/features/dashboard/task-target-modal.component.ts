import { ChangeDetectionStrategy, Component, computed, inject, output, signal } from '@angular/core';

import { ModalComponent } from '../../shared/ui/modal.component';
import { ProjectsService } from '../projects/projects.service';

/**
 * Raccourci « Nouvelle tâche » du tableau de bord : une tâche appartient toujours à un projet,
 * on choisit donc le projet, puis la page ouvre le modal de tâche habituel (<app-task-modal>).
 */
@Component({
  selector: 'app-task-target-modal',
  imports: [ModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal title="Nouvelle tâche" subtitle="Dans quel projet ajouter cette tâche ?" size="sm" (closed)="closed.emit()">
      <div class="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5">
        <label for="tt-project" class="prop-label">Projet</label>
        <select id="tt-project" class="input-base min-w-0 flex-1" [value]="projectId()" (change)="projectId.set($any($event.target).value)">
          @for (p of options(); track p.id) { <option [value]="p.id" [selected]="p.id === projectId()">{{ p.name }}</option> }
        </select>
      </div>
      <div modalFooter class="flex justify-end gap-2">
        <button type="button" class="btn-outline" (click)="closed.emit()">Annuler</button>
        <button type="button" class="btn-primary" [disabled]="!projectId()" (click)="chosen.emit(projectId())">Continuer</button>
      </div>
    </app-modal>
  `,
})
export class TaskTargetModalComponent {
  private readonly projects = inject(ProjectsService);

  readonly chosen = output<string>();
  readonly closed = output<void>();

  /** Projets non terminés d'abord. */
  protected readonly options = computed(() =>
    [...this.projects.projects()].sort((a, b) => Number(a.status === 'done') - Number(b.status === 'done')),
  );
  protected readonly projectId = signal(this.options()[0]?.id ?? '');
}
