import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MAT_DIALOG_DATA } from '@angular/material/dialog';

import { Episodes } from 'src/app/services/interfaces/sources.interface';
import { SharedModule } from 'src/app/shared/shared.module';

@Component({
  standalone: true,
  imports: [SharedModule, DatePipe],
  selector: 'app-episodes-dialog',
  templateUrl: './episodes-dialog.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './episodes-dialog.component.scss',
})
export class EpisodesDialogComponent {
  readonly data = inject<Episodes & { title: string }>(MAT_DIALOG_DATA);
}
