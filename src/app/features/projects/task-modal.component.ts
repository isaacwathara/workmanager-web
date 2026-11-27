import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { AuthService } from '../../core/auth/auth.service';
import { AvatarComponent } from '../../shared/ui/avatar.component';
import { ConfirmDialogComponent } from '../../shared/ui/confirm-dialog.component';
import { IconComponent } from '../../shared/ui/icon.component';
import { MemberPickerComponent, PickerMember } from '../../shared/ui/member-picker.component';
import { ModalComponent } from '../../shared/ui/modal.component';
import { TabsComponent, TabItem } from '../../shared/ui/tabs.component';
import { EmployeesService } from '../team/shared/employees.service';
import { PRIORITIES, PRIORITY_META, WORK_STATUSES, WORK_STATUS_META } from './project.meta';
import { Priority, WorkStatus } from './project.model';
import { ProjectsService } from './projects.service';

/**
 * Modal de tâche : DEUX usages, un seul composant (mêmes champs, même mise en page).
 *  - création : <app-task-modal [projectId]="id" defaultStatus="todo" />
 *  - détails  : <app-task-modal [projectId]="id" [taskId]="task.id" />  (+ onglet Commentaires)
 * Les champs s'enregistrent avec le bouton principal ; les commentaires sont publiés immédiatement.
 */
@Component({
  selector: 'app-task-modal',
  imports: [
    DatePipe, ReactiveFormsModule, ModalComponent, IconComponent, MemberPickerComponent, TabsComponent, AvatarComponent,
    ConfirmDialogComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal [title]="isEdit() ? 'Détails de la tâche' : 'Nouvelle tâche'" [subtitle]="projectName()" (closed)="closed.emit()">
      @if (isEdit()) {
        <app-tabs class="mb-2" [tabs]="tabs()" [(value)]="tab" ariaLabel="Sections de la tâche" />
      }

      @if (tab() === 'details') {
        <form id="task-form" [formGroup]="form" class="divide-y divide-line/70" (ngSubmit)="save()" novalidate>
          <div class="flex flex-wrap items-start gap-x-4 gap-y-1 py-2.5">
            <label for="t-title" class="prop-label h-10"><app-icon name="list" [size]="16" /> Titre</label>
            <div class="min-w-0 flex-1">
              <input id="t-title" class="input-base" formControlName="title" placeholder="ex. Concevoir la page tarifaire"
                     [class.field-error]="titleInvalid()" />
              @if (titleInvalid()) {
                <p role="alert" class="mt-1.5 text-xs text-danger">Saisissez un titre de 3 caractères minimum.</p>
              }
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5">
            <label for="t-status" class="prop-label"><app-icon name="checkCircle" [size]="16" /> Statut</label>
            <select id="t-status" class="input-base w-48" formControlName="status">
              @for (s of statuses; track s) { <option [value]="s">{{ statusMeta[s].label }}</option> }
            </select>
          </div>

          <div class="flex flex-wrap items-start gap-x-4 gap-y-1 py-2.5">
            <label for="t-start" class="prop-label h-10"><app-icon name="calendar" [size]="16" /> Dates</label>
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-2">
                <input id="t-start" type="date" class="input-base w-44" formControlName="startDate" aria-label="Date de début" />
                <app-icon name="chevronRight" [size]="14" class="text-muted" />
                <input type="date" class="input-base w-44" formControlName="dueDate" aria-label="Échéance" [class.field-error]="datesInvalid()" />
              </div>
              @if (datesInvalid()) {
                <p role="alert" class="mt-1.5 text-xs text-danger">L’échéance doit être postérieure au début.</p>
              }
            </div>
          </div>

          <div class="flex flex-wrap items-start gap-x-4 gap-y-1 py-2.5">
            <span class="prop-label h-10"><app-icon name="user" [size]="16" /> Assignés</span>
            <div class="min-w-0 flex-1"><app-member-picker [members]="pickerMembers()" [(value)]="assigneeIds" /></div>
          </div>

          <div class="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5">
            <label for="t-section" class="prop-label"><app-icon name="tag" [size]="16" /> Section</label>
            <input id="t-section" class="input-base w-48" formControlName="section" list="t-sections" placeholder="ex. Maquettage" />
            <datalist id="t-sections">
              @for (s of sections(); track s) { <option [value]="s"></option> }
            </datalist>
          </div>

          <div class="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5">
            <label for="t-priority" class="prop-label"><app-icon name="flame" [size]="16" /> Priorité</label>
            <select id="t-priority" class="input-base w-48" formControlName="priority">
              @for (p of priorities; track p) { <option [value]="p">{{ priorityMeta[p].label }}</option> }
            </select>
          </div>

          <div class="flex flex-wrap items-start gap-x-4 gap-y-1 py-2.5">
            <label for="t-desc" class="prop-label h-10"><app-icon name="file" [size]="16" /> Description</label>
            <textarea id="t-desc" class="textarea-base min-w-0 flex-1" rows="3" formControlName="description"
                      placeholder="Détaillez le travail attendu…"></textarea>
          </div>
        </form>
      } @else {
        <!-- Onglet Commentaires -->
        <ul class="space-y-4 py-2">
          @for (comment of comments(); track comment.id) {
            <li class="flex gap-3">
              <app-avatar [name]="comment.authorName" [gender]="comment.authorGender" size="sm" />
              <div class="min-w-0 flex-1">
                <p class="flex items-center gap-2 text-sm">
                  <span class="font-medium">{{ comment.authorName }}</span>
                  <span class="text-xs text-muted">{{ comment.createdAt | date: 'd MMM, HH:mm' }}</span>
                </p>
                <p class="mt-1 whitespace-pre-line rounded-lg bg-surface-2 px-3 py-2 text-sm">{{ comment.text }}</p>
                <button type="button" class="mt-1 text-xs text-muted transition-colors hover:text-danger" (click)="removeComment(comment.id)">Supprimer</button>
              </div>
            </li>
          } @empty {
            <li class="py-8 text-center text-sm text-muted">Aucun commentaire pour le moment.</li>
          }
        </ul>
        <form class="mt-2 flex items-end gap-2" (submit)="$event.preventDefault(); sendComment()">
          <app-avatar [name]="authorName()" [gender]="null" size="sm" class="mb-1.5" />
          <textarea class="textarea-base min-h-10 flex-1" rows="2" placeholder="Ajouter un commentaire…" aria-label="Ajouter un commentaire"
                    [value]="draft()" (input)="draft.set($any($event.target).value)"
                    (keydown.control.enter)="sendComment()" (keydown.meta.enter)="sendComment()"></textarea>
          <button type="submit" class="btn-primary" [disabled]="!draft().trim()"><app-icon name="send" [size]="15" /> Envoyer</button>
        </form>
      }

      <div modalFooter class="flex items-center justify-between gap-3">
        @if (isEdit()) {
          <button type="button" class="btn-danger" (click)="askDelete.set(true)"><app-icon name="trash" [size]="15" /> Supprimer</button>
        } @else {
          <span></span>
        }
        <div class="flex gap-2">
          <button type="button" class="btn-outline" (click)="closed.emit()">{{ tab() === 'comments' ? 'Fermer' : 'Annuler' }}</button>
          @if (tab() === 'details') {
            <button type="submit" form="task-form" class="btn-primary">{{ isEdit() ? 'Enregistrer' : 'Créer la tâche' }}</button>
          }
        </div>
      </div>
    </app-modal>

    @if (askDelete()) {
      <app-confirm-dialog title="Supprimer la tâche ?" message="Cette tâche et ses commentaires seront définitivement supprimés."
                          confirmLabel="Supprimer" (confirmed)="remove()" (closed)="askDelete.set(false)" />
    }
  `,
})
export class TaskModalComponent implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly projects = inject(ProjectsService);
  private readonly members = inject(EmployeesService);
  private readonly auth = inject(AuthService);

  readonly projectId = input.required<string>();
  /** Absent = création ; présent = détails / édition. */
  readonly taskId = input<string | null>(null);
  readonly defaultStatus = input<WorkStatus>('todo');
  readonly closed = output<void>();

  protected readonly statuses = WORK_STATUSES;
  protected readonly statusMeta = WORK_STATUS_META;
  protected readonly priorities = PRIORITIES;
  protected readonly priorityMeta = PRIORITY_META;

  protected readonly tab = signal('details');
  protected readonly askDelete = signal(false);
  protected readonly draft = signal('');
  protected readonly assigneeIds = signal<readonly string[]>([]);

  protected readonly isEdit = computed(() => !!this.taskId());
  private readonly task = computed(() => {
    const id = this.taskId();
    return id ? this.projects.task(id) : undefined;
  });
  protected readonly comments = computed(() => this.task()?.comments ?? []);
  protected readonly projectName = computed(() => this.projects.project(this.projectId())?.name ?? '');
  protected readonly tabs = computed<TabItem[]>(() => [
    { id: 'details', label: 'Détails' },
    { id: 'comments', label: 'Commentaires', count: this.comments().length },
  ]);
  protected readonly sections = computed(() => [...new Set(this.projects.tasksOf(this.projectId()).map((t) => t.section))]);
  protected readonly pickerMembers = computed<PickerMember[]>(() =>
    this.members.employees().map((e) => ({ id: e.id, name: e.name, gender: e.gender, subtitle: e.role })),
  );
  protected readonly authorName = computed(() => this.auth.user()?.displayName ?? 'Moi');

  protected readonly form = this.fb.group({
    title: ['', [Validators.required, Validators.minLength(3)]],
    description: [''],
    status: this.fb.control<WorkStatus>('todo'),
    priority: this.fb.control<Priority>('medium'),
    section: ['Général'],
    startDate: [new Date().toISOString().slice(0, 10), Validators.required],
    dueDate: [this.inDays(14), Validators.required],
  });

  /** Les entrées (input) ne sont lisibles qu'à partir d'ici : on pré-remplit le formulaire. */
  ngOnInit(): void {
    const task = this.task();
    if (task) {
      this.form.patchValue({
        title: task.title, description: task.description, status: task.status, priority: task.priority,
        section: task.section, startDate: task.startDate, dueDate: task.dueDate,
      });
      this.assigneeIds.set(task.assigneeIds);
    } else {
      this.form.patchValue({ status: this.defaultStatus() });
    }
  }

  protected titleInvalid(): boolean {
    const ctrl = this.form.controls.title;
    return ctrl.touched && ctrl.invalid;
  }

  protected datesInvalid(): boolean {
    const { startDate, dueDate } = this.form.getRawValue();
    return !!startDate && !!dueDate && dueDate < startDate;
  }

  protected save(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.datesInvalid()) return;
    const v = this.form.getRawValue();
    const data = {
      title: v.title.trim(),
      description: v.description.trim(),
      status: v.status,
      priority: v.priority,
      section: v.section.trim() || 'Général',
      startDate: v.startDate,
      dueDate: v.dueDate,
      assigneeIds: [...this.assigneeIds()],
    };
    const id = this.taskId();
    if (id) this.projects.updateTask(id, data);
    else this.projects.addTask({ ...data, projectId: this.projectId() });
    this.closed.emit();
  }

  protected sendComment(): void {
    const id = this.taskId();
    const text = this.draft().trim();
    if (!id || !text) return;
    this.projects.addComment(id, { name: this.authorName(), gender: null }, text);
    this.draft.set('');
  }

  protected removeComment(commentId: string): void {
    const id = this.taskId();
    if (id) this.projects.removeComment(id, commentId);
  }

  protected remove(): void {
    const id = this.taskId();
    if (id) this.projects.removeTask(id);
    this.askDelete.set(false);
    this.closed.emit();
  }

  private inDays(days: number): string {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d.toISOString().slice(0, 10);
  }
}
