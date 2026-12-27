import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AUTHSERVER } from '../core.module';

/* Lets the browser attach the login cookies, but only to our own API. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const isApiUrl = req.url.startsWith(`${inject(AUTHSERVER)}/`);
  return next(isApiUrl ? req.clone({ withCredentials: true }) : req);
};
