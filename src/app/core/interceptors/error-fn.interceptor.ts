import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { throwError } from 'rxjs';
import { catchError, switchMap } from 'rxjs/operators';
import { AuthService } from 'src/app/services/auth/auth.service';
import { AUTHSERVER } from '../core.module';

// A 401 from these is a real answer, not an expired access cookie.
const NO_REFRESH = ['signin', 'signup', 'logout', 'refresh-token'];

const toMessage = (err: HttpErrorResponse) =>
  err.error?.message || err.error?.errMsg || err.statusText;

/**
 * The access cookie only lives for 15 minutes. When the API answers 401, get
 * new cookies and send the same request once more, unnoticed by the user.
 */
export const errorFnInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const apiUrl = inject(AUTHSERVER);

  const fail = (err: HttpErrorResponse) => {
    if (err.status !== 401) console.error(err);
    return throwError(() => toMessage(err));
  };
  const isRefresh = req.url === `${apiUrl}/auth/refresh-token`;
  const canRefresh =
    req.url.startsWith(`${apiUrl}/`) &&
    !NO_REFRESH.some((path) => req.url === `${apiUrl}/auth/${path}`);

  return next(req).pipe(
    catchError((err: HttpErrorResponse) => {
      // Only a 401 means the login is over. If the backend is just unreachable,
      // stay signed in.
      if (err.status === 401 && isRefresh) authService.sessionExpired();
      if (err.status !== 401 || !canRefresh) return fail(err);

      return authService.refreshSession().pipe(
        catchError(() => fail(err)),
        switchMap(() => next(req).pipe(catchError(fail))),
      );
    }),
  );
};
