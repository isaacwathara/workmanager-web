import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { ConfirmDialogComponent } from '../../../shared/ui/confirm-dialog.component';
import { EmptyStateComponent } from '../../../shared/ui/empty-state.component';
import { IconComponent } from '../../../shared/ui/icon.component';
import { PageHeaderComponent } from '../../../shared/ui/page-header.component';
import { EmployeesService } from '../shared/employees.service';
import { MemberProfileComponent } from './member-profile.component';

/** Page « Profil d'un membre » (/membres/:id) = version COMPLÈTE du tiroir. */
@Component({
  selector: 'app-member-detail',
  imports: [RouterLink, PageHeaderComponent, MemberProfileComponent, EmptyStateComponent, ConfirmDialogComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-4' },
  template: `
    @if (employee(); as e) {
      <app-page-header [title]="e.name" [crumbs]="[{ label: 'Membres', link: '/membres' }, { label: e.name }]">
        <ng-container pageMeta><span>{{ e.role }} · {{ e.department }}</span></ng-container>
        <ng-container pageActions>
          <a routerLink="/membres" class="btn-outline">Retour à la liste</a>
          <button type="button" class="btn-danger" (click)="askDelete.set(true)"><app-icon name="trash" [size]="15" /> Supprimer</button>
        </ng-container>
      </app-page-header>

      <section class="card p-4 shadow-xs sm:p-6"><app-member-profile [employee]="e" layout="full" /></section>

      @if (askDelete()) {
        <app-confirm-dialog title="Supprimer ce membre ?" [message]="'« ' + e.name + ' » sera retiré de l’entreprise et des projets.'"
                            confirmLabel="Supprimer" (confirmed)="remove(e.id)" (closed)="askDelete.set(false)" />
      }
    } @else {
      <app-empty-state icon="users" title="Membre introuvable" text="Ce membre n’existe plus ou a été supprimé.">
        <a routerLink="/membres" class="btn-primary">Retour aux membres</a>
      </app-empty-state>
    }
  `,
})
export class MemberDetailComponent {
  private readonly service = inject(EmployeesService);
  private readonly router = inject(Router);

  readonly id = input.required<string>();
  protected readonly askDelete = signal(false);
  protected readonly employee = computed(() => this.service.get(this.id()));

  protected remove(id: string): void {
    this.askDelete.set(false);
    this.service.remove(id);
    void this.router.navigate(['/membres']);
  }
}
