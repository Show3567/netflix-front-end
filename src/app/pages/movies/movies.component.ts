import {
  AfterViewInit,
  Component,
  Inject,
  OnDestroy,
  OnInit,
  PLATFORM_ID,
  Signal,
  ViewChild,
  computed,
  signal,
  ChangeDetectionStrategy,
} from '@angular/core';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, Router } from '@angular/router';
import {
  CdkVirtualScrollViewport,
  ScrollDispatcher,
  ScrollingModule,
} from '@angular/cdk/scrolling';
import { EMPTY, Observable, Subject, of } from 'rxjs';
import {
  catchError,
  distinctUntilChanged,
  finalize,
  map,
  switchMap,
  takeUntil,
  tap,
} from 'rxjs/operators';

import { ListType } from 'src/app/services/interfaces/media-type.interface';
import { Region, toRegion } from 'src/app/services/interfaces/region.interface';
import { TmdbService } from 'src/app/services/tmdb/tmdb.service';
import { Movie } from 'src/app/services/interfaces/movie.interface';

import { RouterScrollService } from 'src/app/services/scroll/router-scroll.service';
import { ProdTitle } from 'src/app/core/core.module';
import { SharedModule } from 'src/app/shared/shared.module';
import { ItemComponent } from './components/item/item.component';
import { RecommendComponent } from './components/recommend/recommend.component';
import { isPlatformBrowser } from '@angular/common';

@Component({
  standalone: true,
  imports: [SharedModule, ScrollingModule, ItemComponent, RecommendComponent],
  selector: 'app-movies',
  templateUrl: './movies.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./movies.component.scss'],
})
export class MoviesComponent implements OnInit, AfterViewInit, OnDestroy {
  movieSignal: Signal<Movie[][]> = computed(() => {
    const movies = this.query()
      ? this.tmdbService.searchSignal()
      : this.tmdbService.listItems(this.listType, this.region());

    const list: Movie[][] = [];
    const movieList = [...movies];
    while (movieList.length) {
      const arr: Movie[] = [];
      for (let i = 0; i < 3; i++) {
        const movie = movieList.shift();
        if (movie) {
          arr.push(movie);
        } else break;
      }
      list.push(arr);
    }
    return list;
  });

  private readonly names: Record<ListType, string> = {
    all: 'movies or TV shows',
    movie: 'movies',
    tv: 'TV shows',
  };

  recommendSignal = computed(() =>
    this.tmdbService.listItems(this.listType, this.region()).slice(0, 7),
  );
  /* the search text, taken from the url: /movies?q=... */
  query = signal('');
  /* the category, also from the url: /movies?region=tw */
  region = signal<Region | undefined>(undefined);
  listFailed = signal(false);
  searchState = signal<'loading' | 'done' | 'failed'>('done');
  searchMessage = computed(() => {
    if (!this.query()) {
      return this.listFailed()
        ? 'The list could not be loaded. Please try again.'
        : '';
    }
    if (this.searchState() === 'loading') return 'Searching...';
    if (this.searchState() === 'failed') {
      return 'The search did not work. Please try again.';
    }
    return this.movieSignal().length
      ? ''
      : `No ${this.names[this.listType]} found for "${this.query()}"`;
  });

  noRecommendImg = '/assets/video/VGA-no-signal-image.jpeg';
  finished = false;
  current = signal<Movie | undefined>(undefined);
  showRecommendImg = computed(() => {
    const movie = this.current();
    return movie?.backdrop_path
      ? this.tmdbService.getMovieImagePath('w1280', movie.backdrop_path)
      : this.noRecommendImg;
  });
  @ViewChild(CdkVirtualScrollViewport) viewport!: CdkVirtualScrollViewport;

  private isloading = signal(false);
  private notifier = new Subject();
  private currentOffset = 0;

  get listType(): ListType {
    return this.route.snapshot.data['listType'];
  }
  private get scrollPositionKey(): string {
    const list = `${this.listType}list${this.region() ?? ''}`;
    return this.query() ? `${list}?${this.query()}` : list;
  }

  get itemSizePx(): number {
    return this.remToPx(33);
  }

  // * ~~~~~~~~~~ lifecycle ~~~~~~~~~~
  constructor(
    private readonly tmdbService: TmdbService,
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly titleService: Title,
    private readonly routerScroll: RouterScrollService,

    @Inject(PLATFORM_ID) private platformId: Object,
    @Inject(ProdTitle) private readonly prodTitle: string, // private zone: NgZone
  ) {}

  ngOnInit(): void {
    const titles = { all: 'Browse', movie: 'Movies', tv: 'TvShows' };
    this.titleService.setTitle(`${this.prodTitle}-${titles[this.listType]}`);

    this.runSearches();

    this.loadRegions();
  }
  ngAfterViewInit(): void {
    const [saved] = this.routerScroll.positions[this.scrollPositionKey] ?? [0];
    this.currentOffset = saved;

    setTimeout(() => {
      this.viewport?.checkViewportSize();
      if (saved) this.viewport?.scrollToOffset(saved, 'auto');
    }, 100);

    // The whole page scrolls, banner included. The viewport's own offset leaves
    // out the banner, so read the position from the element that scrolls.
    const { scrollable } = this.viewport;
    scrollable
      .elementScrolled()
      .pipe(takeUntil(this.notifier))
      .subscribe(() => {
        this.currentOffset = scrollable.getElementRef().nativeElement.scrollTop;
      });
  }
  ngOnDestroy(): void {
    this.setPosition();
    this.stopObs();
  }

  // * ~~~~~~~~~~ lifecycle ~~~~~~~~~~
  handleHoverRecommend(movie: Movie | undefined) {
    this.current.set(movie);
  }
  /* the url holds the search, so refresh and the back button keep it */
  updateQuery(query: string) {
    this.router.navigate([], {
      relativeTo: this.route,
      // a search looks through all regions
      queryParams: query ? { q: query } : { region: this.region() },
      replaceUrl: true,
    });
  }
  updateRegion(region: Region | undefined) {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { region },
    });
  }
  private loadRegions() {
    this.route.queryParamMap
      .pipe(
        // the page that mixes movies and TV shows has no categories
        map((params) =>
          this.listType === 'all' ? undefined : toRegion(params.get('region')),
        ),
        distinctUntilChanged(),
        tap((region) => {
          this.region.set(region);
          this.listFailed.set(false);
        }),
        switchMap((region) =>
          this.tmdbService.loadList(this.listType, region).pipe(
            catchError(() => {
              this.listFailed.set(true);
              return EMPTY;
            }),
          ),
        ),
        takeUntil(this.notifier),
      )
      .subscribe(() => this.handleHoverRecommend(this.recommendSignal()[0]));
  }
  private runSearches() {
    this.route.queryParamMap
      .pipe(
        map((params) => params.get('q')?.trim() ?? ''),
        distinctUntilChanged(),
        tap((query) => {
          this.query.set(query);
          this.searchState.set(query ? 'loading' : 'done');
        }),
        switchMap((query) =>
          query
            ? this.tmdbService.search(this.listType, query).pipe(
                map(() => 'done' as const),
                catchError(() => of('failed' as const)),
              )
            : EMPTY,
        ),
        takeUntil(this.notifier),
      )
      .subscribe((state) => this.searchState.set(state));
  }
  onScroll() {
    const end = this.viewport.getRenderedRange().end;
    const total = this.viewport.getDataLength();
    const threshold = 2;

    // an empty list is still waiting for its first page
    if (total && end >= total - threshold && !this.isloading()) {
      this.isloading.set(true);
      const nextPage$: Observable<unknown> = this.query()
        ? this.tmdbService.handleSearchScroll()
        : this.tmdbService.loadMore(this.listType, this.region());
      nextPage$
        .pipe(
          takeUntil(this.notifier),
          finalize(() => this.isloading.set(false)),
        )
        .subscribe();
    }
  }
  trackByFn(i: number, item: Movie[]) {
    return item[0].id;
  }

  private setPosition() {
    if (isPlatformBrowser(this.platformId)) {
      this.routerScroll.setPositionState(
        this.scrollPositionKey,
        this.currentOffset,
        0,
      );
    }
  }
  private remToPx(rem: number): number {
    return (
      rem * parseFloat(getComputedStyle(document.documentElement).fontSize)
    );
  }
  private stopObs() {
    this.notifier.next(null);
    this.notifier.complete();
  }
}
