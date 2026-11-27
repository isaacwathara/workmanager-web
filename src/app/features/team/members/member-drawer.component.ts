import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { Router } from '@angular/router';

import { ConfirmDialogComponent } from '../../../shared/ui/confirm-dialog.component';
import { DrawerComponent } from '../../../shared/ui/drawer.component';
import { IconComponent } from '../../../shared/ui/icon.component';
import { Employee } from '../shared/employee.model';
import { MemberProfileComponent } from './member-profile.component';

/**
 * Tiroir « Membre » = version RÉDUITE de la page de profil (/membres/:id).
 * Utilisé par les pages Membres et Charge de travail.
 */
@Component({
  selector: 'app-member-drawer',
  imports: [DrawerComponent, MemberProfileComponent, ConfirmDialogComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-drawer title="Profil du membre" [subtitle]="employee().department" [expandTo]="['/membres', employee().id]" (closed)="closed.emit()">
      <app-member-profile [employee]="employee()" layout="compact" />

      <div drawerFooter class="flex items-center justify-between gap-3">
        <button type="button" class="btn-danger" (click)="askDelete.set(true)"><app-icon name="trash" [size]="15" /> Supprimer</button>
        <button type="button" class="btn-primary" (click)="openPage()">Ouvrir le profil <app-icon name="arrowUpRight" [size]="15" /></button>
      </div>
    </app-drawer>

    @if (askDelete()) {
      <app-confirm-dialog title="Supprimer ce membre ?" [message]="'« ' + employee().name + ' » sera retiré de l’entreprise et des projets.'"
                          confirmLabel="Supprimer" (confirmed)="removed.emit(employee().id)" (closed)="askDelete.set(false)" />
    }
  `,
})
export class MemberDrawerComponent {
  private readonly router = inject(Router);

  readonly employee = input.required<Employee>();
  readonly closed = output<void>();
  readonly removed = output<string>();
  protected readonly askDelete = signal(false);

  protected openPage(): void {
    this.closed.emit();
    void this.router.navigate(['/membres', this.employee().id]);
  }
}
