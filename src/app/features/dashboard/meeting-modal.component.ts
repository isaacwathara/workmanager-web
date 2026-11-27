import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { AbstractControl, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { IconComponent } from '../../shared/ui/icon.component';
import { MemberPickerComponent, PickerMember } from '../../shared/ui/member-picker.component';
import { ModalComponent } from '../../shared/ui/modal.component';
import { ProjectsService } from '../projects/projects.service';
import { EmployeesService } from '../team/shared/employees.service';
import { Meeting } from './dashboard.models';
import { todayIso } from './dashboard.utils';
import { MeetingsService } from './meetings.service';

const DURATIONS = [15, 30, 45, 60, 90, 120];

/**
 * Modal « Réunion » : DEUX usages, un seul composant (comme le modal de tâche).
 *  - création : <app-meeting-modal />
 *  - édition  : <app-meeting-modal [meetingId]="id" />
 * L'ordre du jour se saisit à raison d'un point par ligne.
 */
@Component({
  selector: 'app-meeting-modal',
  imports: [ReactiveFormsModule, ModalComponent, IconComponent, MemberPickerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal [title]="isEdit() ? 'Modifier la réunion' : 'Nouvelle réunion'" subtitle="Les participants verront la réunion dans leur tableau de bord." (closed)="closed.emit()">
      <form id="meeting-form" [formGroup]="form" class="divide-y divide-line/70" (ngSubmit)="save()" novalidate>
        <div class="flex flex-wrap items-start gap-x-4 gap-y-1 py-2.5">
          <label for="mt-title" class="prop-label h-10"><app-icon name="list" [size]="16" /> Titre</label>
          <div class="min-w-0 flex-1">
            <input id="mt-title" class="input-base" formControlName="title" placeholder="ex. Point de synchro équipe" [class.field-error]="invalid(c.title)" />
            @if (invalid(c.title)) {
              <p role="alert" class="mt-1.5 text-xs text-danger">Saisissez un titre de 3 caractères minimum.</p>
            }
          </div>
        </div>

        <div class="flex flex-wrap items-start gap-x-4 gap-y-1 py-2.5">
          <label for="mt-date" class="prop-label h-10"><app-icon name="calendar" [size]="16" /> Date</label>
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2">
              <input id="mt-date" type="date" class="input-base w-44" formControlName="date" aria-label="Date" [class.field-error]="invalid(c.date)" />
              <input type="time" class="input-base w-32" formControlName="time" aria-label="Heure de début" [class.field-error]="invalid(c.time)" />
              <select class="input-base w-32" formControlName="durationMin" aria-label="Durée">
                @for (d of durations; track d) { <option [ngValue]="d">{{ label(d) }}</option> }
              </select>
            </div>
            @if (invalid(c.date) || invalid(c.time)) {
              <p role="alert" class="mt-1.5 text-xs text-danger">Choisissez une date et une heure.</p>
            }
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5">
          <label for="mt-project" class="prop-label"><app-icon name="folder" [size]="16" /> Projet</label>
          <select id="mt-project" class="input-base w-64 max-w-full" formControlName="projectId">
            <option value="">Aucun (réunion générale)</option>
            @for (p of projects.projects(); track p.id) { <option [value]="p.id">{{ p.name }}</option> }
          </select>
        </div>

        <div class="flex flex-wrap items-start gap-x-4 gap-y-1 py-2.5">
          <span class="prop-label h-10"><app-icon name="user" [size]="16" /> Participants</span>
          <div class="min-w-0 flex-1"><app-member-picker [members]="pickerMembers()" [(value)]="attendeeIds" /></div>
        </div>

        <div class="flex flex-wrap items-start gap-x-4 gap-y-1 py-2.5">
          <label for="mt-link" class="prop-label h-10"><app-icon name="link" [size]="16" /> Lien</label>
          <div class="min-w-0 flex-1">
            <input id="mt-link" type="url" class="input-base" formControlName="link" placeholder="https://…  (visioconférence, optionnel)" [class.field-error]="invalid(c.link)" />
            @if (invalid(c.link)) {
              <p role="alert" class="mt-1.5 text-xs text-danger">Le lien doit commencer par http:// ou https://.</p>
            }
          </div>
        </div>

        <div class="flex flex-wrap items-start gap-x-4 gap-y-1 py-2.5">
          <label for="mt-agenda" class="prop-label h-10"><app-icon name="file" [size]="16" /> Ordre du jour</label>
          <textarea id="mt-agenda" class="textarea-base min-w-0 flex-1" rows="3" formControlName="agenda" placeholder="Un point par ligne"></textarea>
        </div>
      </form>

      <div modalFooter class="flex items-center justify-between gap-3">
        <span class="text-xs text-muted">{{ attendeeIds().length }} participant(s)</span>
        <div class="flex gap-2">
          <button type="button" class="btn-outline" (click)="closed.emit()">Annuler</button>
          <button type="submit" form="meeting-form" class="btn-primary">{{ isEdit() ? 'Enregistrer' : 'Planifier la réunion' }}</button>
        </div>
      </div>
    </app-modal>
  `,
})
export class MeetingModalComponent implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly meetings = inject(MeetingsService);
  private readonly members = inject(EmployeesService);
  protected readonly projects = inject(ProjectsService);

  /** Absent = création ; présent = édition. */
  readonly meetingId = input<string | null>(null);
  readonly closed = output<void>();
  readonly created = output<Meeting>();

  protected readonly durations = DURATIONS;
  protected readonly attendeeIds = signal<readonly string[]>([]);
  protected readonly isEdit = computed(() => !!this.meetingId());
  protected readonly pickerMembers = computed<PickerMember[]>(() =>
    this.members.employees().map((e) => ({ id: e.id, name: e.name, gender: e.gender, subtitle: e.role })),
  );

  protected readonly form = this.fb.group({
    title: ['', [Validators.required, Validators.minLength(3)]],
    date: [todayIso(), Validators.required],
    time: ['10:00', Validators.required],
    durationMin: this.fb.control(60),
    projectId: [''],
    link: ['', Validators.pattern(/^$|^https?:\/\/\S+$/i)],
    agenda: [''],
  });
  protected readonly c = this.form.controls;

  /** Les entrées (input) ne sont lisibles qu'à partir d'ici : on pré-remplit le formulaire en édition. */
  ngOnInit(): void {
    const id = this.meetingId();
    const meeting = id ? this.meetings.get(id) : undefined;
    if (!meeting) return;
    this.form.patchValue({
      title: meeting.title, date: meeting.date, time: meeting.time, durationMin: meeting.durationMin,
      projectId: meeting.projectId ?? '', link: meeting.link, agenda: meeting.agenda.join('\n'),
    });
    this.attendeeIds.set(meeting.attendeeIds);
  }

  protected invalid(ctrl: AbstractControl): boolean {
    return ctrl.touched && ctrl.invalid;
  }

  protected label(minutes: number): string {
    return minutes < 60 ? `${minutes} min` : `${minutes / 60 === Math.floor(minutes / 60) ? minutes / 60 : (minutes / 60).toFixed(1).replace('.', ',')} h`;
  }

  protected save(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const v = this.form.getRawValue();
    const data = {
      title: v.title.trim(),
      date: v.date,
      time: v.time,
      durationMin: v.durationMin,
      link: v.link.trim(),
      projectId: v.projectId || null,
      attendeeIds: [...this.attendeeIds()],
      agenda: v.agenda.split('\n').map((l) => l.trim()).filter(Boolean),
    };
    const id = this.meetingId();
    if (id) this.meetings.update(id, data);
    else this.created.emit(this.meetings.add(data));
    this.closed.emit();
  }
}
