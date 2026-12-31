import {
  HttpClient,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed, fakeAsync, tick } from '@angular/core/testing';

import { AUTHSERVER } from '../core.module';
import { wakeUpInterceptor } from './wake-up.interceptor';

describe('wakeUpInterceptor', () => {
  let http: HttpClient;
  let backend: HttpTestingController;
  const asleep = { status: 504, statusText: 'Gateway Timeout' };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([wakeUpInterceptor])),
        provideHttpClientTesting(),
        { provide: AUTHSERVER, useValue: '/api/v1' },
      ],
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
  });
  afterEach(() => backend.verify());

  it('asks again while the backend wakes up', fakeAsync(() => {
    let result: unknown;
    http.get('/api/v1/auth/me').subscribe((user) => (result = user));

    backend.expectOne('/api/v1/auth/me').flush('', asleep);
    tick(2000);
    backend.expectOne('/api/v1/auth/me').flush({ id: '1' });

    expect(result).toEqual({ id: '1' });
  }));

  it('gives up after three retries', fakeAsync(() => {
    let status = 0;
    http
      .get('/api/v1/auth/me')
      .subscribe({ error: (err) => (status = err.status) });

    for (let i = 0; i < 4; i++) {
      backend.expectOne('/api/v1/auth/me').flush('', asleep);
      tick(2000);
    }
    expect(status).toBe(504);
  }));

  it('does not repeat a 401', () => {
    let status = 0;
    http
      .get('/api/v1/auth/me')
      .subscribe({ error: (err) => (status = err.status) });
    backend
      .expectOne('/api/v1/auth/me')
      .flush('', { status: 401, statusText: 'Unauthorized' });
    expect(status).toBe(401);
  });

  it('does not repeat writes', () => {
    let status = 0;
    http
      .post('/api/v1/auth/signup', {})
      .subscribe({ error: (err) => (status = err.status) });
    backend.expectOne('/api/v1/auth/signup').flush('', asleep);
    expect(status).toBe(504);
  });
});
