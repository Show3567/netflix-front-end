import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, Router } from '@angular/router';
import { of } from 'rxjs';
import {
  catchError,
  distinctUntilChanged,
  map,
  switchMap,
  tap,
} from 'rxjs/operators';

import { ProdTitle } from 'src/app/core/core.module';
import {
  VideoRow,
  YoutubeVideo,
} from 'src/app/services/interfaces/sources.interface';
import { SourcesService } from 'src/app/services/sources/sources.service';
import { CarouselComponent } from 'src/app/shared/components/carousel/carousel.component';
import { SharedModule } from 'src/app/shared/shared.module';
import { MovieDialogComponent } from '../movie-item/components/movie-dialog/movie-dialog.component';

@Component({
  standalone: true,
  imports: [SharedModule, CarouselComponent, NgTemplateOutlet],
  selector: 'app-videos',
  templateUrl: './videos.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './videos.component.scss',
})
export class VideosComponent {
  /* cards a row starts with, and gets more of while it is scrolled */
  private readonly step = 20;
  private readonly sources = inject(SourcesService);
  private readonly dialog = inject(MatDialog);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly searchText = new FormControl('', { nonNullable: true });
  readonly query = signal('');
  readonly rows = signal<VideoRow[]>([]);
  readonly state = signal<'loading' | 'done' | 'failed'>('loading');
  /* how many cards of each row are on the page */
  readonly shown = signal<Record<string, number>>({});
  /* for a search: is there another page? */
  readonly hasMore = signal(false);
  readonly moreState = signal<'idle' | 'loading' | 'failed'>('idle');
  private page = 1;
  readonly message = computed(() => {
    if (this.state() === 'loading') return '';
    if (this.state() === 'failed') {
      return 'The videos could not be loaded. Please try again later.';
    }
    if (this.rows().length) return '';
    return this.query()
      ? `No videos found for "${this.query()}"`
      : 'No videos right now.';
  });

  constructor() {
    inject(Title).setTitle(`${inject(ProdTitle)}-Videos`);

    // the url holds the search, so refresh and the back button keep it
    this.route.queryParamMap
      .pipe(
        map((params) => params.get('q')?.trim() ?? ''),
        distinctUntilChanged(),
        tap((query) => {
          this.query.set(query);
          this.searchText.setValue(query);
          this.rows.set([]);
          this.shown.set({});
          this.hasMore.set(false);
          this.moreState.set('idle');
          this.page = 1;
          this.state.set('loading');
        }),
        switchMap((query) =>
          this.load(query).pipe(catchError(() => of(undefined))),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((rows) => {
        this.rows.set(rows ?? []);
        this.state.set(rows ? 'done' : 'failed');
      });
  }

  /* Only on Enter, not while typing: YouTube allows 100 searches a day. */
  search() {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { q: this.searchText.value.trim() || null },
    });
  }
  clear() {
    this.searchText.setValue('');
    this.search();
  }

  /* starts with this video; the arrows go through the rest of the row */
  play(videos: YoutubeVideo[], index: number) {
    this.dialog.open(MovieDialogComponent, {
      data: {
        movieVideos: [...videos.slice(index), ...videos.slice(0, index)],
        hasbackdrop_img: false,
        hasposter_img: false,
      },
      backdropClass: 'backdropBackground',
      panelClass: 'my-panel',
      maxWidth: '95vw',
    });
  }

  visible({ title, videos }: VideoRow): YoutubeVideo[] {
    return this.query()
      ? videos
      : videos.slice(0, this.shown()[title] ?? this.step);
  }
  showMore({ title, videos }: VideoRow) {
    const now = this.shown()[title] ?? this.step;
    if (now < videos.length) {
      this.shown.update((all) => ({ ...all, [title]: now + this.step }));
    }
  }

  /* On a click, not while scrolling: every page is one of the 100 searches. */
  loadMore() {
    const query = this.query();
    this.moreState.set('loading');
    this.sources
      .searchVideos(query, this.page + 1)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ videos, hasMore }) => {
          if (query !== this.query()) return; // there is a newer search
          this.page++;
          this.hasMore.set(hasMore);
          this.moreState.set('idle');
          this.rows.update(([row]) => {
            // YouTube can repeat a video on the next page
            const known = new Set(row.videos.map(({ key }) => key));
            const fresh = videos.filter(({ key }) => !known.has(key));
            return [{ ...row, videos: [...row.videos, ...fresh] }];
          });
        },
        error: () => {
          if (query === this.query()) this.moreState.set('failed');
        },
      });
  }

  private load(query: string) {
    if (!query) return this.sources.getVideoRows();
    return this.sources.searchVideos(query, 1).pipe(
      tap(({ hasMore }) => this.hasMore.set(hasMore)),
      map(({ videos }): VideoRow[] =>
        videos.length ? [{ title: `Results for "${query}"`, videos }] : [],
      ),
    );
  }
}
