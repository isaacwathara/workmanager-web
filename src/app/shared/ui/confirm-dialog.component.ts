import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { ModalComponent } from './modal.component';

/**
 * Confirmation d'une action destructive (suppression).
 *   @if (askDelete()) { <app-confirm-dialog title="Supprimer ?" message="…" (confirmed)="remove()" (closed)="askDelete.set(false)" /> }
 */
@Component({
  selector: 'app-confirm-dialog',
  imports: [ModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal [title]="title()" size="sm" [elevated]="true" (closed)="closed.emit()">
      <p class="pb-2 text-sm text-muted">{{ message() }}</p>
      <div modalFooter class="flex justify-end gap-2">
        <button type="button" class="btn-outline" (click)="closed.emit()">Annuler</button>
        <button type="button" [class]="danger() ? 'btn-danger' : 'btn-primary'" (click)="confirmed.emit()">{{ confirmLabel() }}</button>
      </div>
    </app-modal>
  `,
})
export class ConfirmDialogComponent {
  readonly title = input('Confirmer l’action');
  readonly message = input.required<string>();
  readonly confirmLabel = input('Confirmer');
  readonly danger = input(true);
  readonly confirmed = output<void>();
  readonly closed = output<void>();
}
