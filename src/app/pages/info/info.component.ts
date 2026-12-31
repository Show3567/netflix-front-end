import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute } from '@angular/router';
import { map, tap } from 'rxjs/operators';

import { ProdTitle } from 'src/app/core/core.module';
import { SharedModule } from 'src/app/shared/shared.module';

/* Where the footer links go until they get pages of their own:
   /info/terms-of-use -> "Terms Of Use" */
@Component({
  standalone: true,
  imports: [SharedModule],
  selector: 'app-info',
  template: `
    <app-main-header></app-main-header>
    <main>
      <h1>{{ topic() }}</h1>
      <div>This page isn't ready yet.</div>
      <a mat-raised-button routerLink="/home">Back to home</a>
    </main>
  `,
  styles: `
    main {
      min-height: 100vh;
      padding: 9rem 5vw 2rem;
      background-color: rgb(26, 26, 26);
      color: white;
    }
    a {
      margin-top: 2rem;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InfoComponent {
  private readonly title = inject(Title);
  private readonly prodTitle = inject(ProdTitle);

  readonly topic = toSignal(
    inject(ActivatedRoute).paramMap.pipe(
      map((params) =>
        (params.get('topic') ?? '')
          .replace(/-/g, ' ')
          .replace(/\b\w/g, (letter) => letter.toUpperCase()),
      ),
      tap((topic) => this.title.setTitle(`${this.prodTitle}-${topic}`)),
    ),
  );
}
