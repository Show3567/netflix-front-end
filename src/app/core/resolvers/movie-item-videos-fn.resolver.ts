import { inject } from '@angular/core';
import {
  ActivatedRouteSnapshot,
  ResolveFn,
  RouterStateSnapshot,
} from '@angular/router';
import { Observable, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { TmdbService } from 'src/app/services/tmdb/tmdb.service';

export const movieItemVideosFnResolver: ResolveFn<Observable<any>> = (
  route: ActivatedRouteSnapshot,
  state: RouterStateSnapshot,
) => {
  const tmdbService = inject(TmdbService);

  // the page is still useful without a trailer
  return tmdbService
    .getVideo(+route.params.id, route.data['mediaType'])
    .pipe(catchError(() => of({ results: [] })));
};
