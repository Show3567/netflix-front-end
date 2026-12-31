import { ChangeDetectionStrategy, Component } from '@angular/core';
import { StartFormComponent } from '../start-form/start-form.component';

@Component({
  standalone: true,
  imports: [StartFormComponent],
  selector: 'app-main-row-one',
  templateUrl: './main-row-one.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./main-row-one.component.scss'],
})
export class MainRowOneComponent {}
