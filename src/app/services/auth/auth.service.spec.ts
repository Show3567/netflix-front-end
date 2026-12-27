import {
  HttpClient,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';

import { AUTHSERVER } from 'src/app/core/core.module';
import { authInterceptor } from 'src/app/core/interceptors/auth.interceptor';
import { errorFnInterceptor } from 'src/app/core/interceptors/error-fn.interceptor';
import { AppUserAuth, UserRole } from '../interfaces/user-auth.interface';
import { AuthService } from './auth.service';

const API = 'http://api.test/api/v1';
const USER: AppUserAuth = {
  id: '1',
  username: 'tester',
  email: 'a@x.com',
  role: UserRole.USER,
};
const UNAUTHORIZED = { status: 401, statusText: 'Unauthorized' };

describe('AuthService with its interceptors', () => {
  let service: AuthService;
  let http: HttpClient;
  let backend: HttpTestingController;
  let router: jasmine.SpyObj<Router>;

  const signIn = () => {
    service.login({ email: 'a@x.com', password: 'longenough' }).subscribe();
    backend.expectOne(`${API}/auth/signin`).flush(USER);
    router.navigate.calls.reset();
  };

  beforeEach(() => {
    router = jasmine.createSpyObj('Router', ['navigate']);
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(
          withInterceptors([authInterceptor, errorFnInterceptor]),
        ),
        provideHttpClientTesting(),
        { provide: AUTHSERVER, useValue: API },
        { provide: Router, useValue: router },
      ],
    });
    service = TestBed.inject(AuthService);
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  it('signs in and opens the movies', () => {
    service.login({ email: 'a@x.com', password: 'longenough' }).subscribe();
    backend.expectOne(`${API}/auth/signin`).flush(USER);

    expect(service.isLoggedIn()).toBeTrue();
    expect(router.navigate).toHaveBeenCalledWith(['/browse']);
  });

  it('does not try to refresh after a wrong password', () => {
    let failed = false;
    service
      .login({ email: 'a@x.com', password: 'wrong' })
      .subscribe({ error: () => (failed = true) });
    backend.expectOne(`${API}/auth/signin`).flush({}, UNAUTHORIZED);

    expect(failed).toBeTrue();
    expect(service.isLoggedIn()).toBeFalse();
  });

  it('sends the cookies to the API and to nobody else', () => {
    http.get(`${API}/movie/1`).subscribe();
    http.get('http://api.test.evil.com/x').subscribe();

    expect(
      backend.expectOne(`${API}/movie/1`).request.withCredentials,
    ).toBeTrue();
    expect(
      backend.expectOne('http://api.test.evil.com/x').request.withCredentials,
    ).toBeFalse();
  });

  it('refreshes once for several expired requests, then repeats them', () => {
    signIn();
    const results: unknown[] = [];
    http.get(`${API}/movie/1`).subscribe((r) => results.push(r));
    http.get(`${API}/movie/2`).subscribe((r) => results.push(r));
    backend.expectOne(`${API}/movie/1`).flush({}, UNAUTHORIZED);
    backend.expectOne(`${API}/movie/2`).flush({}, UNAUTHORIZED);

    backend.expectOne(`${API}/auth/refresh-token`).flush(null);
    backend.expectOne(`${API}/movie/1`).flush('one');
    backend.expectOne(`${API}/movie/2`).flush('two');

    expect(results).toEqual(['one', 'two']);
    expect(service.isLoggedIn()).toBeTrue();
  });

  it('goes to the login page when the session is over', () => {
    signIn();
    http.get(`${API}/movie/1`).subscribe({ error: () => {} });
    backend.expectOne(`${API}/movie/1`).flush({}, UNAUTHORIZED);
    backend.expectOne(`${API}/auth/refresh-token`).flush({}, UNAUTHORIZED);

    expect(service.isLoggedIn()).toBeFalse();
    expect(router.navigate).toHaveBeenCalledWith(['/login']);
  });

  it('stays signed in when the refresh fails for another reason', () => {
    signIn();
    http.get(`${API}/movie/1`).subscribe({ error: () => {} });
    backend.expectOne(`${API}/movie/1`).flush({}, UNAUTHORIZED);
    backend
      .expectOne(`${API}/auth/refresh-token`)
      .flush({}, { status: 503, statusText: 'Unavailable' });

    expect(service.isLoggedIn()).toBeTrue();
  });

  it('starts as a visitor, without redirecting, when signed out', () => {
    let done = false;
    service.restoreSession().subscribe({ complete: () => (done = true) });
    backend.expectOne(`${API}/auth/me`).flush({}, UNAUTHORIZED);
    backend.expectOne(`${API}/auth/refresh-token`).flush({}, UNAUTHORIZED);

    expect(done).toBeTrue();
    expect(service.isLoggedIn()).toBeFalse();
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('signs out only after the backend deleted the cookies', () => {
    signIn();
    service.logout().subscribe({ error: () => {} });
    const request = backend.expectOne(`${API}/auth/logout`);
    expect(service.isLoggedIn()).toBeTrue();
    request.flush(null);

    expect(service.isLoggedIn()).toBeFalse();
  });
});
