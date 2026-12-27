import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';
import { catchError, finalize, map, shareReplay, tap } from 'rxjs/operators';

import { AUTHSERVER } from 'src/app/core/core.module';
import { PlanType } from '../interfaces/plan.interface';
import { AppUserAuth } from '../interfaces/user-auth.interface';
import { AppUser } from '../interfaces/user-login.interface';
import { AppUserRegister, UserInfo } from '../interfaces/user-signup.interface';

/**
 * The login lives in two HttpOnly cookies that only the browser and the backend
 * can see. This service never touches a token: it only knows who the user is.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly router = inject(Router);
  private readonly http = inject(HttpClient);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly authUrl = `${inject(AUTHSERVER)}/auth`;

  readonly userSignal = signal<AppUserAuth>({});
  readonly isLoggedIn = computed(() => !!this.userSignal().id);

  private appUserRegister = new AppUserRegister();
  private refreshInFlight$?: Observable<void>;

  get appNewUser(): AppUserRegister {
    return this.appUserRegister;
  }

  /* Runs once when the app starts: ask the backend who the cookies belong to */
  restoreSession(): Observable<void> {
    if (!this.isBrowser) return of(undefined);

    // left behind by the old login, which kept the token in localStorage
    localStorage.removeItem('access_token');

    return this.http.get<AppUserAuth>(`${this.authUrl}/me`).pipe(
      map((user) => this.userSignal.set(user)),
      // signed out, or the backend is down: start as a visitor
      catchError(() => of(undefined)),
    );
  }

  /* SignIn */
  login(appUser: AppUser): Observable<AppUserAuth> {
    return this.http
      .post<AppUserAuth>(`${this.authUrl}/signin`, appUser)
      .pipe(tap((user) => this.enter(user)));
  }

  /* SignOut: only the backend can delete HttpOnly cookies */
  logout(): Observable<void> {
    return this.http.post<void>(`${this.authUrl}/logout`, {}).pipe(
      tap(() => {
        this.userSignal.set({});
        this.router.navigate(['/home']);
      }),
    );
  }

  /* SignUp */
  addUserInfo(userInfo: UserInfo) {
    this.appUserRegister = { ...this.appUserRegister, ...userInfo };
  }
  signup(selectedPlan: { plan: PlanType }): Observable<AppUserAuth> {
    this.appUserRegister = { ...this.appUserRegister, ...selectedPlan };
    const { username, password, email } = this.appUserRegister;

    if (!username || !password || !email) {
      return throwError(() => 'Register failed');
    }

    return this.http
      .post<AppUserAuth>(`${this.authUrl}/signup`, this.appUserRegister)
      .pipe(
        tap((user) => {
          // do not keep the password in memory
          this.appUserRegister = new AppUserRegister();
          this.enter(user);
        }),
      );
  }

  /* change plan; the backend decides which role the plan grants */
  changePlan(selectedPlan: { plan: PlanType }): Observable<AppUserAuth> {
    return this.http
      .patch<AppUserAuth>(`${this.authUrl}/userupdate`, selectedPlan)
      .pipe(tap((user) => this.enter(user)));
  }

  /**
   * Get new cookies. When several requests fail at the same time they all wait
   * for the same refresh. Used by the error interceptor.
   */
  refreshSession(): Observable<void> {
    this.refreshInFlight$ ??= this.http
      .post<void>(`${this.authUrl}/refresh-token`, {})
      .pipe(
        finalize(() => (this.refreshInFlight$ = undefined)),
        shareReplay(1),
      );
    return this.refreshInFlight$;
  }

  /* The login is over (expired, or signed out on the backend) */
  sessionExpired() {
    if (!this.isLoggedIn()) return;
    this.userSignal.set({});
    this.router.navigate(['/login']);
  }

  private enter(user: AppUserAuth) {
    this.userSignal.set(user);
    this.router.navigate(['/browse']);
  }
}
