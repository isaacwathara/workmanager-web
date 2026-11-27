import { ChangeDetectionStrategy, Component, computed, inject, output, signal } from '@angular/core';
import { AbstractControl, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { IconComponent } from '../../shared/ui/icon.component';
import { MemberPickerComponent, PickerMember } from '../../shared/ui/member-picker.component';
import { ModalComponent } from '../../shared/ui/modal.component';
import { EmployeesService } from '../team/shared/employees.service';
import { PRIORITIES, PRIORITY_META, TAG_SUGGESTIONS, WORK_STATUSES, WORK_STATUS_META } from './project.meta';
import { Priority, Project, WorkStatus } from './project.model';
import { ProjectsService } from './projects.service';

/**
 * Modal « Nouveau projet » : un seul formulaire, mêmes lignes « libellé | champ » que les tiroirs.
 * À la validation le projet est ajouté au magasin et émis (`created`) pour être ouvert par la page.
 */
@Component({
  selector: 'app-project-create-modal',
  imports: [ReactiveFormsModule, ModalComponent, IconComponent, MemberPickerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal title="Nouveau projet" subtitle="Renseignez l’essentiel, vous pourrez compléter ensuite." (closed)="closed.emit()">
      <form id="project-form" [formGroup]="form" class="divide-y divide-line/70" (ngSubmit)="submit()" novalidate>
        <div class="flex flex-wrap items-start gap-x-4 gap-y-1 py-2.5">
          <label for="p-name" class="prop-label h-10"><app-icon name="folder" [size]="16" /> Nom</label>
          <div class="min-w-0 flex-1">
            <input id="p-name" class="input-base" formControlName="name" placeholder="ex. Refonte du site vitrine"
                   [class.field-error]="invalid(c.name)" />
            @if (invalid(c.name)) {
              <p role="alert" class="mt-1.5 text-xs text-danger">Saisissez un nom de 3 caractères minimum.</p>
            }
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5">
          <label for="p-status" class="prop-label"><app-icon name="checkCircle" [size]="16" /> Statut</label>
          <select id="p-status" class="input-base w-48" formControlName="status">
            @for (s of statuses; track s) { <option [value]="s">{{ statusMeta[s].label }}</option> }
          </select>
        </div>

        <div class="flex flex-wrap items-start gap-x-4 gap-y-1 py-2.5">
          <label for="p-start" class="prop-label h-10"><app-icon name="calendar" [size]="16" /> Dates</label>
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2">
              <input id="p-start" type="date" class="input-base w-44" formControlName="startDate" aria-label="Date de début" />
              <app-icon name="chevronRight" [size]="14" class="text-muted" />
              <input type="date" class="input-base w-44" formControlName="dueDate" aria-label="Échéance"
                     [class.field-error]="invalid(c.dueDate) || datesInvalid()" />
            </div>
            @if (datesInvalid()) {
              <p role="alert" class="mt-1.5 text-xs text-danger">L’échéance doit être postérieure au début.</p>
            }
          </div>
        </div>

        <div class="flex flex-wrap items-start gap-x-4 gap-y-1 py-2.5">
          <span class="prop-label h-10"><app-icon name="user" [size]="16" /> Membres</span>
          <div class="min-w-0 flex-1"><app-member-picker [members]="pickerMembers()" [(value)]="memberIds" /></div>
        </div>

        <div class="flex flex-wrap items-start gap-x-4 gap-y-1 py-2.5">
          <span class="prop-label h-10"><app-icon name="tag" [size]="16" /> Étiquettes</span>
          <div class="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
            @for (tag of suggestions; track tag) {
              <button type="button" class="pill px-2.5 py-1 text-[13px] transition-colors"
                      [attr.aria-pressed]="tags().includes(tag)"
                      [class]="tags().includes(tag) ? 'bg-primary text-on-primary' : 'tag-gray hover:bg-line'"
                      (click)="toggleTag(tag)">{{ tag }}</button>
            }
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5">
          <label for="p-priority" class="prop-label"><app-icon name="flame" [size]="16" /> Priorité</label>
          <select id="p-priority" class="input-base w-48" formControlName="priority">
            @for (p of priorities; track p) { <option [value]="p">{{ priorityMeta[p].label }}</option> }
          </select>
        </div>

        <div class="flex flex-wrap items-start gap-x-4 gap-y-1 py-2.5">
          <label for="p-desc" class="prop-label h-10"><app-icon name="list" [size]="16" /> Description</label>
          <textarea id="p-desc" class="textarea-base min-w-0 flex-1" rows="3" formControlName="description"
                    placeholder="Objectif, périmètre, livrables…"></textarea>
        </div>
      </form>

      <div modalFooter class="flex items-center justify-between gap-3">
        <span class="text-xs text-muted">{{ memberIds().length }} membre(s) · {{ tags().length }} étiquette(s)</span>
        <div class="flex gap-2">
          <button type="button" class="btn-outline" (click)="closed.emit()">Annuler</button>
          <button type="submit" form="project-form" class="btn-primary" [disabled]="submitting()">Créer le projet</button>
        </div>
      </div>
    </app-modal>
  `,
})
export class ProjectCreateModalComponent {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly projects = inject(ProjectsService);
  private readonly members = inject(EmployeesService);

  readonly closed = output<void>();
  readonly created = output<Project>();

  protected readonly statuses = WORK_STATUSES;
  protected readonly statusMeta = WORK_STATUS_META;
  protected readonly priorities = PRIORITIES;
  protected readonly priorityMeta = PRIORITY_META;
  protected readonly suggestions = TAG_SUGGESTIONS;

  protected readonly memberIds = signal<readonly string[]>([]);
  protected readonly tags = signal<string[]>([]);
  protected readonly submitting = signal(false);

  protected readonly pickerMembers = computed<PickerMember[]>(() =>
    this.members.employees().map((e) => ({ id: e.id, name: e.name, gender: e.gender, subtitle: e.role })),
  );

  protected readonly form = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(3)]],
    description: [''],
    status: this.fb.control<WorkStatus>('todo'),
    priority: this.fb.control<Priority>('medium'),
    startDate: [new Date().toISOString().slice(0, 10), Validators.required],
    dueDate: [this.inDays(30), Validators.required],
  });
  protected readonly c = this.form.controls;

  protected invalid(ctrl: AbstractControl): boolean {
    return ctrl.touched && ctrl.invalid;
  }

  protected datesInvalid(): boolean {
    const { startDate, dueDate } = this.form.getRawValue();
    return !!startDate && !!dueDate && dueDate < startDate;
  }

  protected toggleTag(tag: string): void {
    this.tags.update((list) => (list.includes(tag) ? list.filter((t) => t !== tag) : [...list, tag]));
  }

  protected submit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.datesInvalid()) return;
    this.submitting.set(true);
    const v = this.form.getRawValue();
    const project = this.projects.addProject({
      name: v.name.trim(),
      description: v.description.trim(),
      status: v.status,
      priority: v.priority,
      startDate: v.startDate,
      dueDate: v.dueDate,
      tags: this.tags(),
      memberIds: [...this.memberIds()],
    });
    this.created.emit(project);
    this.closed.emit();
  }

  private inDays(days: number): string {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d.toISOString().slice(0, 10);
  }
}
