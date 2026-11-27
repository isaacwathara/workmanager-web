import { ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal } from '@angular/core';

import { AvatarComponent } from '../../shared/ui/avatar.component';
import { ConfirmDialogComponent } from '../../shared/ui/confirm-dialog.component';
import { DrawerComponent } from '../../shared/ui/drawer.component';
import { IconComponent } from '../../shared/ui/icon.component';
import { ProjectsService } from '../projects/projects.service';
import { EmployeesService } from '../team/shared/employees.service';
import { MeetingModalComponent } from './meeting-modal.component';
import { MeetingsService } from './meetings.service';

/**
 * Tiroir « Réunion » : détails en lecture (mêmes lignes « libellé | valeur » que le tiroir projet).
 * Il ne reçoit que l'identifiant : tout reste synchronisé avec le magasin. « Modifier » ouvre le modal d'édition.
 */
@Component({
  selector: 'app-meeting-drawer',
  imports: [DrawerComponent, IconComponent, AvatarComponent, ConfirmDialogComponent, MeetingModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (meeting(); as m) {
      <app-drawer [title]="m.title" [subtitle]="dateLabel()" (closed)="closed.emit()">
        @if (project(); as p) {
          <div class="mb-3 flex flex-wrap items-center gap-2">
            <button type="button" class="pill tag-gray transition-colors hover:bg-line" (click)="openProject.emit(p.id)">
              <app-icon name="folder" [size]="13" /> {{ p.name }}
            </button>
          </div>
        }

        <div class="divide-y divide-line/70">
          <div class="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5">
            <span class="prop-label"><app-icon name="clock" [size]="16" /> Horaire</span>
            <span class="text-sm font-medium">{{ m.time }} – {{ endTime() }} · {{ m.durationMin }} min</span>
          </div>

          <div class="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5">
            <span class="prop-label"><app-icon name="link" [size]="16" /> Lien</span>
            @if (m.link) {
              <a [href]="m.link" target="_blank" rel="noopener noreferrer" class="inline-flex min-w-0 items-center gap-1.5 text-sm font-medium underline-offset-2 hover:underline">
                <span class="truncate">Rejoindre la réunion</span> <app-icon name="arrowUpRight" [size]="14" />
              </a>
            } @else {
              <span class="text-sm text-muted">Aucun lien</span>
            }
          </div>

          <div class="flex flex-wrap items-start gap-x-4 gap-y-1 py-2.5">
            <span class="prop-label"><app-icon name="user" [size]="16" /> Participants</span>
            <ul class="min-w-0 flex-1 space-y-2">
              @for (a of attendees(); track a.id) {
                <li class="flex items-center gap-2.5 text-sm">
                  <app-avatar [name]="a.name" [gender]="a.gender" size="sm" />
                  <span class="min-w-0"><span class="block truncate font-medium">{{ a.name }}</span><span class="block truncate text-xs text-muted">{{ a.role }}</span></span>
                </li>
              } @empty {
                <li class="text-sm text-muted">Aucun participant</li>
              }
            </ul>
          </div>

          <div class="flex flex-wrap items-start gap-x-4 gap-y-1 py-2.5">
            <span class="prop-label"><app-icon name="file" [size]="16" /> Ordre du jour</span>
            <ol class="min-w-0 flex-1 list-decimal space-y-1 pl-4 text-sm">
              @for (item of m.agenda; track $index) { <li>{{ item }}</li> } @empty { <li class="list-none text-muted">Aucun point prévu</li> }
            </ol>
          </div>
        </div>

        <div drawerFooter class="flex items-center justify-between gap-3">
          <button type="button" class="btn-danger" (click)="askDelete.set(true)"><app-icon name="trash" [size]="15" /> Supprimer</button>
          <button type="button" class="btn-primary" (click)="editing.set(true)"><app-icon name="edit" [size]="15" /> Modifier</button>
        </div>
      </app-drawer>

      @if (editing()) {
        <app-meeting-modal [meetingId]="m.id" (closed)="editing.set(false)" />
      }
      @if (askDelete()) {
        <app-confirm-dialog title="Supprimer cette réunion ?" [message]="'« ' + m.title + ' » sera retirée du calendrier de tous les participants.'"
                            confirmLabel="Supprimer" (confirmed)="remove(m.id)" (closed)="askDelete.set(false)" />
      }
    }
  `,
})
export class MeetingDrawerComponent {
  private readonly meetings = inject(MeetingsService);
  private readonly projects = inject(ProjectsService);
  private readonly members = inject(EmployeesService);

  readonly meetingId = input.required<string>();
  readonly closed = output<void>();
  /** Demande d'ouverture du projet lié (la page ouvre alors son tiroir projet). */
  readonly openProject = output<string>();

  protected readonly editing = signal(false);
  protected readonly askDelete = signal(false);

  protected readonly meeting = computed(() => this.meetings.get(this.meetingId()));
  protected readonly project = computed(() => {
    const id = this.meeting()?.projectId;
    return id ? this.projects.project(id) : undefined;
  });
  protected readonly attendees = computed(() =>
    (this.meeting()?.attendeeIds ?? []).map((id) => this.members.get(id)).filter((e): e is NonNullable<typeof e> => !!e),
  );
  protected readonly dateLabel = computed(() => {
    const m = this.meeting();
    return m ? new Date(`${m.date}T00:00:00Z`).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '';
  });
  protected readonly endTime = computed(() => {
    const m = this.meeting();
    if (!m) return '';
    const [h, min] = m.time.split(':').map(Number);
    const total = h * 60 + min + m.durationMin;
    return `${String(Math.floor(total / 60) % 24).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
  });

  constructor() {
    // La réunion a disparu (supprimée ailleurs) : on referme le tiroir.
    effect(() => {
      if (!this.meeting()) this.closed.emit();
    });
  }

  protected remove(id: string): void {
    this.meetings.remove(id);
    this.askDelete.set(false);
    this.closed.emit();
  }
}
