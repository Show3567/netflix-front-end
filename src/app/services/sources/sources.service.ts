import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

import { AUTHSERVER } from 'src/app/core/core.module';
import { MediaType } from '../interfaces/media-type.interface';
import {
  Episodes,
  Ratings,
  VideoPage,
  VideoRow,
  WatchProviders,
} from '../interfaces/sources.interface';

/* Everything that comes from other sources than TMDB lists: OMDb, TVmaze,
   JustWatch and YouTube. Our own backend asks them, so no key is needed here. */
@Injectable({ providedIn: 'root' })
export class SourcesService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = inject(AUTHSERVER);

  getRatings(id: number, type: MediaType): Observable<Ratings> {
    return this.http.get<Ratings>(`${this.apiUrl}/${type}/${id}/ratings`);
  }

  getWatchProviders(id: number, type: MediaType): Observable<WatchProviders> {
    return this.http.get<WatchProviders>(
      `${this.apiUrl}/${type}/${id}/watch-providers`,
      { params: { country: this.country() } },
    );
  }

  getEpisodes(id: number): Observable<Episodes> {
    return this.http.get<Episodes>(`${this.apiUrl}/tv/${id}/episodes`);
  }

  getVideoRows(): Observable<VideoRow[]> {
    return this.http
      .get<{ rows: VideoRow[] }>(`${this.apiUrl}/videos`)
      .pipe(map(({ rows }) => rows));
  }

  /* 50 videos a page, up to page 4 */
  searchVideos(q: string, page: number): Observable<VideoPage> {
    return this.http.get<VideoPage>(`${this.apiUrl}/videos/search`, {
      params: { q, page },
    });
  }

  /* the country in the browser language: "en-CA" -> CA */
  private country(): string {
    const region = /-([A-Z]{2})$/.exec(globalThis.navigator?.language ?? '');
    return region?.[1] ?? 'US';
  }
}
