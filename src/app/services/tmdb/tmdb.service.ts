import { HttpClient } from '@angular/common/http';
import {
  Inject,
  Injectable,
  WritableSignal,
  computed,
  signal,
} from '@angular/core';
import { EMPTY, Observable, forkJoin, of } from 'rxjs';
import { map } from 'rxjs/operators';

import { ListType, MediaType } from '../interfaces/media-type.interface';
import { REGIONS, Region } from '../interfaces/region.interface';
import { Movie } from '../interfaces/movie.interface';
import { MovieDetail } from '../interfaces/movie-detail.interface';
import { DiscoverTvReturn, TV, TvDetail } from '../interfaces/tv.interface';
import { Credit } from '../interfaces/credit.interface';
import { MovieImage } from '../interfaces/poster.interface';
import { SearchMovieReturn } from '../interfaces/searchMovidReturn.interface';
import { AUTHSERVER } from 'src/app/core/core.module';

/* How far one source (movies or TV shows) of a list has been loaded */
interface Source {
  type: MediaType;
  page: number;
  oldest: string; // date of the last title loaded
  done: boolean;
}

/* A list in date order. "waiting" titles are loaded but can't be shown yet:
   the other source may still have newer ones. */
interface DateList {
  items: Movie[];
  waiting: Movie[];
  sources: Source[];
}

const newList = (...types: MediaType[]): DateList => ({
  items: [],
  waiting: [],
  sources: types.map((type) => ({ type, page: 0, oldest: '', done: false })),
});

interface Search {
  type: ListType;
  query: string;
  page: number;
  totalPages: number;
  results: Movie[];
}

@Injectable({
  providedIn: 'root',
})
export class TmdbService {
  private readonly baseMovieImage = 'https://image.tmdb.org/t/p';
  /* Without a minimum, the newest titles are ones nobody knows yet, often
     without any picture */
  private readonly minVotes = 50;

  /* one list for each page and region, made when it is first needed */
  private readonly lists = new Map<string, WritableSignal<DateList>>();

  /* the last search, kept so it is still there when coming back to the list */
  private readonly lastSearch = signal<Search | null>(null);
  readonly searchSignal = computed(() => this.lastSearch()?.results ?? []);

  // ~~~~~~~ lifecycle ~~~~~~~
  constructor(
    private readonly http: HttpClient,
    @Inject(AUTHSERVER) private tmdbBaseUrl: string,
  ) {}

  // ~~~~~~~ methods ~~~~~~~
  private listOf(type: ListType, region?: Region): WritableSignal<DateList> {
    const key = `${type}/${region ?? ''}`;
    let list = this.lists.get(key);
    if (!list) {
      const types: MediaType[] = type === 'all' ? ['movie', 'tv'] : [type];
      list = signal(newList(...types));
      this.lists.set(key, list);
    }
    return list;
  }

  /* the titles of a list page, newest first */
  listItems(type: ListType, region?: Region): Movie[] {
    return this.listOf(type, region)().items;
  }

  /* first page of a list; keeps the list when it is already loaded */
  loadList(type: ListType, region?: Region): Observable<Movie[]> {
    const { items } = this.listOf(type, region)();
    return items.length ? of(items) : this.loadMore(type, region);
  }

  loadMore(type: ListType, region?: Region): Observable<Movie[]> {
    const list = this.listOf(type, region);
    const open = list().sources.filter(({ done }) => !done);
    if (!open.length) return EMPTY;

    // Only the source that is behind holds the list back. A source without a
    // page yet always comes first.
    const newest = this.newestOf(open);
    const next = open.filter(({ page, oldest }) => !page || oldest === newest);

    return forkJoin(next.map((source) => this.loadSource(source, region))).pipe(
      map((loaded) => {
        const { items, waiting, sources } = list();
        const updated = sources.map(
          (source) =>
            loaded.find(({ type }) => type === source.type)?.source ?? source,
        );
        // TMDB can repeat a title on the next page
        const key = ({ media_type, id }: Movie) => `${media_type}/${id}`;
        const known = new Set([...items, ...waiting].map(key));
        const fresh = loaded
          .flatMap(({ titles }) => titles)
          .filter((title) => !known.has(key(title)));

        const sorted = [...waiting, ...fresh].sort((a, b) =>
          (b.release_date ?? '').localeCompare(a.release_date ?? ''),
        );
        const limit = this.newestOf(updated.filter(({ done }) => !done));
        const isReady = (title: Movie) => (title.release_date ?? '') >= limit;

        const all = [...items, ...sorted.filter(isReady)];
        list.set({
          items: all,
          waiting: sorted.filter((title) => !isReady(title)),
          sources: updated,
        });
        return all;
      }),
    );
  }

  private newestOf(sources: Source[]): string {
    return sources.reduce(
      (newest, { oldest }) => (oldest > newest ? oldest : newest),
      '',
    );
  }

  private loadSource(source: Source, region?: Region) {
    const { type } = source;
    const { countries, minVotes } = region
      ? REGIONS[region]
      : { countries: '', minVotes: this.minVotes };
    const page = source.page + 1;
    const dateField = type === 'tv' ? 'first_air_date' : 'primary_release_date';

    return this.http
      .get<SearchMovieReturn | DiscoverTvReturn>(
        [this.tmdbBaseUrl, 'discover', type].join('/'),
        {
          params: {
            page,
            language: 'en-US',
            sort_by: `${dateField}.desc`,
            [`${dateField}.lte`]: this.today(),
            'vote_count.gte': minVotes,
            ...(countries && { with_origin_country: countries }),
            ...(type === 'tv'
              ? { without_genres: '10763,10767' } // News, Talk
              : { include_adult: false }),
          },
        },
      )
      .pipe(
        map((data) => {
          const titles = this.toMovies(type, data.results);
          const done =
            !titles.length || page >= Math.min(data.total_pages ?? 1, 500);
          const oldest = titles.at(-1)?.release_date ?? source.oldest;
          return { type, titles, source: { type, page, oldest, done } };
        }),
      );
  }

  /* yyyy-mm-dd in the time zone of the user */
  private today(): string {
    const now = new Date();
    const twoDigits = (value: number) => `${value}`.padStart(2, '0');
    return [
      now.getFullYear(),
      twoDigits(now.getMonth() + 1),
      twoDigits(now.getDate()),
    ].join('-');
  }

  /* first page of a search; the last search is not loaded again */
  search(type: ListType, query: string): Observable<Movie[]> {
    const last = this.lastSearch();
    if (last?.type === type && last.query === query && last.page) {
      return of(last.results);
    }
    this.lastSearch.set({ type, query, page: 0, totalPages: 1, results: [] });
    return this.loadSearchPage();
  }

  handleSearchScroll(): Observable<Movie[]> {
    return this.loadSearchPage();
  }

  private loadSearchPage(): Observable<Movie[]> {
    const search = this.lastSearch();
    if (!search || search.page >= search.totalPages) return EMPTY;

    const { type, query } = search;
    const page = search.page + 1;
    const types: MediaType[] = type === 'all' ? ['movie', 'tv'] : [type];
    return forkJoin(types.map((one) => this.searchPage(one, query, page))).pipe(
      map((pages) => {
        // best matches first: take turns between movies and TV shows
        const longest = Math.max(...pages.map(({ titles }) => titles.length));
        const found = Array.from({ length: longest }, (_, i) =>
          pages.flatMap(({ titles }) => titles.slice(i, i + 1)),
        ).flat();
        const results = [...search.results, ...found];
        // ignore an answer that arrives after a newer search has started
        if (this.lastSearch() === search) {
          const totalPages = Math.max(...pages.map((one) => one.totalPages));
          this.lastSearch.set({ type, query, page, totalPages, results });
        }
        return results;
      }),
    );
  }

  private searchPage(type: MediaType, query: string, page: number) {
    return this.http
      .get<
        SearchMovieReturn | DiscoverTvReturn
      >([this.tmdbBaseUrl, 'search', type].join('/'), { params: { query, page, language: 'en-US', include_adult: false } })
      .pipe(
        map((data) => ({
          titles: this.toMovies(type, data.results),
          totalPages: Math.min(data.total_pages ?? 1, 500),
        })),
      );
  }

  /* TV shows get the shape of a movie, so both can share the same pages */
  private toMovies(type: MediaType, results: (Movie | TV)[] = []): Movie[] {
    return results.map((item) =>
      type === 'tv'
        ? {
            ...item,
            media_type: type,
            title: (item as TV).name ?? '',
            release_date: item.first_air_date,
          }
        : { ...(item as Movie), media_type: type },
    );
  }

  getMovieImagePath(
    quality: 'w500' | 'w780' | 'w1280' | 'original',
    path: string,
  ): string {
    return [this.baseMovieImage, quality].join('/') + path;
  }

  getMovie(id: number, type: MediaType = 'movie'): Observable<MovieDetail> {
    return this.http
      .get<TvDetail>(this.detailUrl(type, id))
      .pipe(
        map((item) =>
          type === 'tv'
            ? { ...item, title: item.name, release_date: item.first_air_date }
            : item,
        ),
      );
  }

  getCredits(id: number, type: MediaType = 'movie'): Observable<Credit> {
    // for a show, "credits" only covers the latest season
    const path = type === 'tv' ? 'aggregate_credits' : 'credits';
    return this.http.get<Credit>(this.detailUrl(type, id, path));
  }

  getPosters(id: number, type: MediaType = 'movie'): Observable<MovieImage> {
    return this.http.get<MovieImage>(this.detailUrl(type, id, 'images'));
  }

  /* the best trailer first; from YouTube when TMDB has none */
  getVideo(id: number, type: MediaType = 'movie') {
    return this.http.get(this.detailUrl(type, id, 'trailers'));
  }

  private detailUrl(type: MediaType, id: number, ...path: string[]): string {
    return [this.tmdbBaseUrl, type, id, ...path].join('/');
  }
}

/**
 * 1. To get the config data like image base urls
 * https://api.themoviedb.org/3/configuration?api_key=<APIKEY>
 *
 * 2. To fetch a list of movies based on a keyword
 * https://api.themoviedb.org/3/search/movie?api_key=<APIKEY>&query=<keyword>
 *
 * 3. To fetch more details about a movie
 * https://api.themoviedb.org/3/movie/<movie-id>?api_key=<APIKEY>
 */
