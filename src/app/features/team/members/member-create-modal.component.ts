import { ChangeDetectionStrategy, Component, inject, output, signal } from '@angular/core';
import { AbstractControl, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';

import { AvatarComponent, Gender } from '../../../shared/ui/avatar.component';
import { IconComponent } from '../../../shared/ui/icon.component';
import { ModalComponent } from '../../../shared/ui/modal.component';
import { strictEmail } from '../../../shared/validators/email.validator';
import { DEPARTMENTS, Department, Employee, EmployeeStatus, STATUS_META } from '../shared/employee.model';
import { EmployeesService } from '../shared/employees.service';

/**
 * Modal « Ajouter un membre » : un seul formulaire (mêmes lignes « libellé | champ » que les autres modals).
 * À la validation le membre est ajouté au magasin partagé puis émis (`created`).
 */
@Component({
  selector: 'app-member-create-modal',
  imports: [ReactiveFormsModule, ModalComponent, AvatarComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal title="Ajouter un membre" subtitle="Une invitation sera envoyée à son adresse e-mail." (closed)="closed.emit()">
      <form id="member-form" [formGroup]="form" class="divide-y divide-line/70" (ngSubmit)="submit()" novalidate>
        <div class="flex flex-wrap items-start gap-x-4 gap-y-1 py-2.5">
          <label for="m-first" class="prop-label h-10"><app-icon name="user" [size]="16" /> Identité</label>
          <div class="min-w-0 flex-1">
            <div class="grid gap-2 sm:grid-cols-2">
              <input id="m-first" class="input-base" formControlName="firstName" placeholder="Prénom" autocomplete="given-name" aria-label="Prénom" [class.field-error]="invalid(c.firstName)" />
              <input class="input-base" formControlName="lastName" placeholder="Nom" autocomplete="family-name" aria-label="Nom" [class.field-error]="invalid(c.lastName)" />
            </div>
            @if (invalid(c.firstName) || invalid(c.lastName)) {
              <p role="alert" class="mt-1.5 text-xs text-danger">Saisissez un prénom et un nom (2 caractères minimum).</p>
            }
          </div>
        </div>

        <div class="flex flex-wrap items-start gap-x-4 gap-y-1 py-2.5">
          <label for="m-email" class="prop-label h-10"><app-icon name="mail" [size]="16" /> E-mail</label>
          <div class="min-w-0 flex-1">
            <input id="m-email" type="email" class="input-base" formControlName="email" placeholder="nom&#64;entreprise.com" [class.field-error]="invalid(c.email)" />
            @if (invalid(c.email)) {
              <p role="alert" class="mt-1.5 text-xs text-danger">Saisissez une adresse e-mail valide.</p>
            }
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5">
          <span class="prop-label"><app-icon name="eye" [size]="16" /> Avatar</span>
          <div class="flex gap-2">
            @for (g of genders; track g.value) {
              <button type="button" (click)="c.gender.setValue(g.value)" [attr.aria-pressed]="c.gender.value === g.value"
                      class="flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-sm transition-colors"
                      [class]="c.gender.value === g.value ? 'border-ink bg-surface-2' : 'border-line hover:bg-surface-2'">
                <app-avatar [name]="g.label" [gender]="g.value" size="sm" /> {{ g.label }}
              </button>
            }
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5">
          <label for="m-dept" class="prop-label"><app-icon name="building" [size]="16" /> Département</label>
          <select id="m-dept" class="input-base w-56" formControlName="department">
            @for (d of departments; track d) { <option [value]="d">{{ d }}</option> }
          </select>
        </div>

        <div class="flex flex-wrap items-start gap-x-4 gap-y-1 py-2.5">
          <label for="m-role" class="prop-label h-10"><app-icon name="briefcase" [size]="16" /> Fonction</label>
          <div class="min-w-0 flex-1">
            <input id="m-role" class="input-base" formControlName="role" placeholder="ex. Designer produit" [class.field-error]="invalid(c.role)" />
            @if (invalid(c.role)) {
              <p role="alert" class="mt-1.5 text-xs text-danger">Indiquez la fonction du membre.</p>
            }
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5">
          <label for="m-status" class="prop-label"><app-icon name="checkCircle" [size]="16" /> Statut</label>
          <select id="m-status" class="input-base w-56" formControlName="status">
            @for (s of statuses; track s.value) { <option [value]="s.value">{{ s.label }}</option> }
          </select>
        </div>

        <div class="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5">
          <label for="m-date" class="prop-label"><app-icon name="calendar" [size]="16" /> Arrivée</label>
          <input id="m-date" type="date" class="input-base w-56" formControlName="joiningDate" />
        </div>

        <div class="flex flex-wrap items-start gap-x-4 gap-y-1 py-2.5">
          <label for="m-cap" class="prop-label h-10"><app-icon name="clock" [size]="16" /> Capacité</label>
          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-2">
              <input id="m-cap" type="number" min="1" max="60" class="input-base w-24" formControlName="capacityHours" [class.field-error]="invalid(c.capacityHours)" />
              <span class="text-sm text-muted">heures par semaine</span>
            </div>
          </div>
        </div>
      </form>

      <div modalFooter class="flex justify-end gap-2">
        <button type="button" class="btn-outline" (click)="closed.emit()">Annuler</button>
        <button type="submit" form="member-form" class="btn-primary" [disabled]="loading()">{{ loading() ? 'Enregistrement…' : 'Ajouter le membre' }}</button>
      </div>
    </app-modal>
  `,
})
export class MemberCreateModalComponent {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly service = inject(EmployeesService);

  readonly closed = output<void>();
  readonly created = output<Employee>();

  protected readonly loading = signal(false);
  protected readonly genders: { value: Gender; label: string }[] = [
    { value: 'female', label: 'Femme' },
    { value: 'male', label: 'Homme' },
  ];
  protected readonly departments = DEPARTMENTS;
  protected readonly statuses = (Object.keys(STATUS_META) as EmployeeStatus[]).map((value) => ({ value, label: STATUS_META[value].label }));

  protected readonly form = this.fb.group({
    firstName: ['', [Validators.required, Validators.minLength(2)]],
    lastName: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, strictEmail]],
    gender: this.fb.control<Gender>('female'),
    department: this.fb.control<Department>('Marketing'),
    role: ['', Validators.required],
    joiningDate: [new Date().toISOString().slice(0, 10), Validators.required],
    status: this.fb.control<EmployeeStatus>('active'),
    capacityHours: [40, [Validators.required, Validators.min(1), Validators.max(60)]],
  });
  protected readonly c = this.form.controls;

  protected invalid(ctrl: AbstractControl): boolean {
    return ctrl.touched && ctrl.invalid;
  }

  protected submit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const v = this.form.getRawValue();
    this.loading.set(true);
    this.service
      .add({
        name: `${v.firstName} ${v.lastName}`.trim(),
        email: v.email.trim(),
        gender: v.gender,
        department: v.department,
        role: v.role.trim(),
        status: v.status,
        joiningDate: v.joiningDate,
        capacityHours: v.capacityHours,
      })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe((employee) => {
        this.created.emit(employee);
        this.closed.emit();
      });
  }
}
