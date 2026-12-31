import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { AUTHSERVER } from 'src/app/core/core.module';
import { SourcesService } from './sources.service';

describe('SourcesService', () => {
  let service: SourcesService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AUTHSERVER, useValue: '/api' },
      ],
    });
    service = TestBed.inject(SourcesService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('asks our own backend for each source', () => {
    service.getRatings(1, 'movie').subscribe();
    http.expectOne('/api/movie/1/ratings').flush({});
    service.getEpisodes(2).subscribe();
    http.expectOne('/api/tv/2/episodes').flush({});
  });

  it('sends a valid country for where to watch', () => {
    service.getWatchProviders(1, 'tv').subscribe();
    const { request } = http.expectOne(
      ({ url }) => url === '/api/tv/1/watch-providers',
    );
    expect(request.params.get('country')).toMatch(/^[A-Z]{2}$/);
  });

  it('sends the search text as a parameter', () => {
    let names: string[] = [];
    service
      .searchVideos('a & b', 2)
      .subscribe(({ videos }) => (names = videos.map(({ name }) => name)));
    http
      .expectOne(
        ({ url, params }) =>
          url === '/api/videos/search' &&
          params.get('q') === 'a & b' &&
          params.get('page') === '2',
      )
      .flush({ videos: [{ name: 'A' }] });
    expect(names).toEqual(['A']);
  });
});
