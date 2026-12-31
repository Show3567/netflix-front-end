import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { throwError, timer } from 'rxjs';
import { retry } from 'rxjs/operators';
import { AUTHSERVER } from '../core.module';

const GATEWAY_ERRORS = [502, 503, 504];
const RETRIES = 3;
const RETRY_DELAY_MS = 2000;

/**
 * The free backend goes to sleep when nobody uses it and needs about a minute
 * to wake up, but the proxy in front of it gives up after 26 seconds. Ask
 * again instead of failing. Only for GET: repeating a write could do it twice.
 */
export const wakeUpInterceptor: HttpInterceptorFn = (req, next) => {
  const isApiRead =
    req.method === 'GET' && req.url.startsWith(`${inject(AUTHSERVER)}/`);
  if (!isApiRead) return next(req);

  return next(req).pipe(
    retry({
      count: RETRIES,
      delay: (err: HttpErrorResponse) =>
        GATEWAY_ERRORS.includes(err.status)
          ? timer(RETRY_DELAY_MS)
          : throwError(() => err),
    }),
  );
};
