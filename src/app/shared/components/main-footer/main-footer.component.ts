import {
  Component,
  computed,
  input,
  ChangeDetectionStrategy,
} from '@angular/core';

@Component({
  selector: 'app-main-footer',
  templateUrl: './main-footer.component.html',
  styleUrls: ['./main-footer.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class MainFooterComponent {
  phoneNumber = '+86 185-1841-8130';

  linkList = input<string[]>([]);
  backgroundColor = input<string>('black');

  readonly links = computed(() =>
    this.linkList().map((label) =>
      label === 'FAQ'
        ? { label, path: '/home', fragment: 'faq' }
        : {
            label,
            path: `/info/${label.toLowerCase().replace(/ /g, '-')}`,
            fragment: undefined,
          },
    ),
  );
}
