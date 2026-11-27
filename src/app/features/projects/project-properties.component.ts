import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { EmployeesService } from '../team/shared/employees.service';
import { IconComponent } from '../../shared/ui/icon.component';
import { MemberPickerComponent, PickerMember } from '../../shared/ui/member-picker.component';
import { ProgressComponent } from '../../shared/ui/progress.component';
import { TagComponent } from '../../shared/ui/tag.component';
import { PRIORITIES, PRIORITY_META, WORK_STATUSES, WORK_STATUS_META } from './project.meta';
import { Priority, Project, WorkStatus } from './project.model';
import { ProjectsService } from './projects.service';

/**
 * Bloc « propriétés » d'un projet : IDENTIQUE dans le tiroir et sur la page de détails.
 * Chaque champ s'édite sur place et met à jour le magasin (donc toutes les vues).
 *   <app-project-properties [project]="project()" />
 */
@Component({
  selector: 'app-project-properties',
  imports: [IconComponent, MemberPickerComponent, ProgressComponent, TagComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="divide-y divide-line/70">
      <div class="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5">
        <span class="prop-label"><app-icon name="checkCircle" [size]="16" /> Statut</span>
        <select class="input-base h-9 w-48" aria-label="Statut" [value]="project().status"
                (change)="patch({ status: $any($event.target).value })">
          @for (s of statuses; track s) { <option [value]="s" [selected]="s === project().status">{{ statusMeta[s].label }}</option> }
        </select>
      </div>

      <div class="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5">
        <span class="prop-label"><app-icon name="calendar" [size]="16" /> Échéance</span>
        <input type="date" class="input-base h-9 w-48" aria-label="Échéance" [value]="project().dueDate"
               (change)="setDue($any($event.target).value)" />
      </div>

      <div class="flex flex-wrap items-start gap-x-4 gap-y-1 py-2.5">
        <span class="prop-label h-9"><app-icon name="user" [size]="16" /> Membres</span>
        <div class="min-w-0 flex-1">
          <app-member-picker [members]="pickerMembers()" [value]="project().memberIds" (valueChange)="patch({ memberIds: [...$event] })" />
        </div>
      </div>

      <div class="flex flex-wrap items-start gap-x-4 gap-y-1 py-2.5">
        <span class="prop-label h-9"><app-icon name="tag" [size]="16" /> Étiquettes</span>
        <div class="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
          @for (tag of project().tags; track tag) {
            <app-tag [label]="tag" color="gray" [removable]="true" (removed)="removeTag(tag)" />
          }
          <input class="h-7 w-36 rounded-md border border-dashed border-line bg-transparent px-2 text-[13px] outline-none transition placeholder:text-muted focus:border-ink"
                 placeholder="Ajouter…" aria-label="Ajouter une étiquette" [value]="newTag()"
                 (input)="newTag.set($any($event.target).value)" (keydown.enter)="addTag()" (blur)="addTag()" />
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5">
        <span class="prop-label"><app-icon name="flame" [size]="16" /> Priorité</span>
        <select class="input-base h-9 w-48" aria-label="Priorité" [value]="project().priority"
                (change)="patch({ priority: $any($event.target).value })">
          @for (p of priorities; track p) { <option [value]="p" [selected]="p === project().priority">{{ priorityMeta[p].label }}</option> }
        </select>
      </div>

      <div class="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5">
        <span class="prop-label"><app-icon name="target" [size]="16" /> Avancement</span>
        <div class="min-w-48 flex-1"><app-progress [value]="progress()" /></div>
      </div>

      <div class="flex flex-wrap items-start gap-x-4 gap-y-1 py-2.5">
        <span class="prop-label h-9"><app-icon name="list" [size]="16" /> Description</span>
        <textarea class="textarea-base min-w-0 flex-1" rows="3" aria-label="Description" [value]="project().description"
                  (change)="patch({ description: $any($event.target).value.trim() })"></textarea>
      </div>
    </div>
  `,
})
export class ProjectPropertiesComponent {
  private readonly projects = inject(ProjectsService);
  private readonly members = inject(EmployeesService);

  readonly project = input.required<Project>();

  protected readonly statuses = WORK_STATUSES;
  protected readonly statusMeta = WORK_STATUS_META;
  protected readonly priorities = PRIORITIES;
  protected readonly priorityMeta = PRIORITY_META;
  protected readonly newTag = signal('');

  protected readonly progress = computed(() => this.projects.progressOf(this.project().id));
  protected readonly pickerMembers = computed<PickerMember[]>(() =>
    this.members.employees().map((e) => ({ id: e.id, name: e.name, gender: e.gender, subtitle: e.role })),
  );

  protected patch(change: { status?: WorkStatus; priority?: Priority; memberIds?: string[]; description?: string }): void {
    this.projects.updateProject(this.project().id, change);
  }

  protected setDue(value: string): void {
    if (value) this.projects.updateProject(this.project().id, { dueDate: value });
  }

  protected addTag(): void {
    const tag = this.newTag().trim();
    this.newTag.set('');
    if (tag && !this.project().tags.includes(tag)) this.projects.updateProject(this.project().id, { tags: [...this.project().tags, tag] });
  }

  protected removeTag(tag: string): void {
    this.projects.updateProject(this.project().id, { tags: this.project().tags.filter((t) => t !== tag) });
  }
}
