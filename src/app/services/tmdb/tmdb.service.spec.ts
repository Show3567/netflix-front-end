import { HttpRequest, provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { AUTHSERVER } from 'src/app/core/core.module';
import { TmdbService } from './tmdb.service';

describe('TmdbService', () => {
  let service: TmdbService;
  let http: HttpTestingController;

  const respond = (
    type: string,
    page: number,
    titles: [id: number, date: string][],
    total_pages = 9,
  ) =>
    http
      .expectOne(
        ({ url, params }) =>
          url === `/api/discover/${type}` && params.get('page') === `${page}`,
      )
      .flush({
        total_pages,
        results: titles.map(([id, date]) =>
          type === 'tv'
            ? { id, name: `tv${id}`, first_air_date: date }
            : { id, title: `movie${id}`, release_date: date },
        ),
      });
  const titles = () => service.listItems('all').map(({ title }) => title);

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AUTHSERVER, useValue: '/api' },
      ],
    });
    service = TestBed.inject(TmdbService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('mixes movies and shows by date, and waits for what may be newer', () => {
    service.loadList('all').subscribe();
    respond('movie', 1, [
      [1, '2026-12-20'],
      [2, '2026-12-10'],
    ]);
    respond('tv', 1, [
      [1, '2026-12-15'],
      [2, '2026-11-01'],
    ]);
    // movies between 12-10 and 11-01 are not loaded yet
    expect(titles()).toEqual(['movie1', 'tv1', 'movie2']);

    service.loadMore('all').subscribe();
    respond('movie', 2, [
      [2, '2026-12-10'],
      [3, '2026-10-05'],
    ]);
    expect(titles()).toEqual(['movie1', 'tv1', 'movie2', 'tv2']);

    service.loadMore('all').subscribe();
    respond('tv', 2, [[3, '2026-10-20']], 2);
    expect(titles().slice(4)).toEqual(['tv3', 'movie3']);
  });

  it('shows everything once both have ended', () => {
    service.loadList('all').subscribe();
    respond('movie', 1, [[1, '2026-12-20']], 1);
    respond('tv', 1, [[1, '2026-01-01']], 1);
    service.loadMore('all').subscribe();

    expect(titles()).toEqual(['movie1', 'tv1']);
  });

  it('keeps a separate list for each region', () => {
    const discover = (country: string | null) =>
      http.expectOne(
        ({ url, params }) =>
          url === '/api/discover/tv' &&
          params.get('with_origin_country') === country,
      );
    service.loadList('tv', 'tw').subscribe();
    const taiwan = discover('TW');
    expect(taiwan.request.params.get('vote_count.gte')).toBe('10');
    taiwan.flush({ results: [{ id: 1, name: 'A' }], total_pages: 2 });

    service.loadList('tv').subscribe();
    const everything = discover(null);
    expect(everything.request.params.get('vote_count.gte')).toBe('50');
    everything.flush({ results: [{ id: 2, name: 'B' }] });

    service.loadMore('tv', 'tw').subscribe();
    discover('TW').flush({ results: [{ id: 3, name: 'C' }], total_pages: 2 });

    const ids = (region?: 'tw') =>
      service.listItems('tv', region).map(({ id }) => id);
    expect(ids('tw')).toEqual([1, 3]);
    expect(ids()).toEqual([2]);
  });

  it('asks for the same page again after a failure', () => {
    service.loadList('tv').subscribe({ error: () => {} });
    http
      .expectOne(() => true)
      .flush(null, { status: 500, statusText: 'error' });
    service.loadList('tv').subscribe();
    respond('tv', 1, [[1, '2026-12-20']]);
    service.loadList('tv').subscribe();

    expect(service.listItems('tv').length).toBe(1);
    expect(service.listItems('all')).toEqual([]);
  });

  it('takes turns between movies and shows when searching both', () => {
    service.search('all', 'x').subscribe();
    answer('/api/search/movie', 'x', 1, {
      results: [
        { id: 1, title: 'M1' },
        { id: 2, title: 'M2' },
      ],
    });
    answer('/api/search/tv', 'x', 1, { results: [{ id: 1, name: 'T1' }] });

    expect(service.searchSignal().map(({ title }) => title)).toEqual([
      'M1',
      'T1',
      'M2',
    ]);
  });

  it('reads the details from the tv paths', () => {
    let title: string | undefined;
    service.getMovie(7, 'tv').subscribe((show) => (title = show.title));
    http.expectOne('/api/tv/7').flush({ id: 7, name: 'Show' });
    expect(title).toBe('Show');

    service.getCredits(7, 'tv').subscribe();
    http.expectOne('/api/tv/7/aggregate_credits').flush({});
    service.getCredits(7).subscribe();
    http.expectOne('/api/movie/7/credits').flush({});
  });

  const answer = (path: string, query: string, page: number, body: object) => {
    const isMatch = ({ url, params }: HttpRequest<unknown>) =>
      url === path &&
      params.get('query') === query &&
      params.get('page') === `${page}`;
    http.expectOne(isMatch).flush(body);
  };

  it('loads search pages until the last one, apart from the lists', () => {
    service.search('tv', 'a & b').subscribe();
    answer('/api/search/tv', 'a & b', 1, {
      results: [{ id: 1, name: 'A' }],
      total_pages: 2,
    });
    service.handleSearchScroll().subscribe();
    answer('/api/search/tv', 'a & b', 2, {
      results: [{ id: 2, name: 'B' }],
      total_pages: 2,
    });
    service.handleSearchScroll().subscribe();

    expect(service.searchSignal().map(({ title }) => title)).toEqual([
      'A',
      'B',
    ]);
    expect(service.listItems('tv')).toEqual([]);
  });

  it('ignores the answer of an older search', () => {
    service.search('movie', 'old').subscribe();
    service.search('movie', 'new').subscribe();
    answer('/api/search/movie', 'new', 1, {
      results: [{ id: 2, title: 'New' }],
    });
    answer('/api/search/movie', 'old', 1, {
      results: [{ id: 1, title: 'Old' }],
    });

    expect(service.searchSignal().map(({ id }) => id)).toEqual([2]);
  });

  it('keeps the last search, but repeats one that failed', () => {
    service.search('movie', 'x').subscribe({ error: () => {} });
    http
      .expectOne(() => true)
      .flush(null, { status: 500, statusText: 'error' });
    service.search('movie', 'x').subscribe();
    answer('/api/search/movie', 'x', 1, { results: [{ id: 1, title: 'X' }] });
    service.search('movie', 'x').subscribe();

    expect(service.searchSignal().length).toBe(1);
  });
});
