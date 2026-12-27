import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { SharedModule } from 'src/app/shared/shared.module';

@Component({
  standalone: true,
  imports: [SharedModule],
  selector: 'app-page-three',
  templateUrl: './page-three.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./page-three.component.scss'],
})
export class PageThreeComponent implements OnInit {
  constructor() {}

  ngOnInit(): void {}
}
