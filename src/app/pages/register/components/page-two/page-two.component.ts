import {
  Component,
  Inject,
  OnInit,
  ChangeDetectionStrategy,
} from '@angular/core';
import {
  AsyncValidatorFn,
  UntypedFormBuilder,
  UntypedFormGroup,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { Observable, of, timer } from 'rxjs';
import { catchError, finalize, map, switchMap } from 'rxjs/operators';

import { AuthService } from 'src/app/services/auth/auth.service';
import { AUTHSERVER } from 'src/app/core/core.module';
import { SharedModule } from 'src/app/shared/shared.module';
import { NgClass } from '@angular/common';

@Component({
  standalone: true,
  imports: [SharedModule, NgClass],
  selector: 'app-page-two',
  templateUrl: './page-two.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./page-two.component.scss'],
})
export class PageTwoComponent implements OnInit {
  form!: UntypedFormGroup;
  isLoading = false;

  get email() {
    return this.form.get('email');
  }
  get password() {
    return this.form.get('password');
  }

  constructor(
    private fb: UntypedFormBuilder,
    private readonly router: Router,
    private readonly http: HttpClient,
    private readonly authService: AuthService,
    @Inject(AUTHSERVER) private readonly authServerPath: string,
  ) {}
  ngOnInit(): void {
    const initemailVal = this.authService.appNewUser.email
      ? this.authService.appNewUser.email
      : '';

    this.form = this.fb.group({
      email: [initemailVal, [Validators.email], [this.hasEmail()]],
      // Same limits as the backend.
      password: ['', [Validators.minLength(8), Validators.maxLength(72)]],
    });
  }

  getErrorMessage() {
    if (this.email?.hasError('required')) {
      return 'You must enter a value';
    }
    return this.email?.hasError('email') ? 'Not a valid email' : '';
  }
  onSubmit() {
    this.authService.addUserInfo(this.form.value);
    this.router.navigate(['/register/step2ii']);
  }

  /* Is this email already in use? Angular runs this for the email that came
     along from the home page too, and stops it when the text changes. */
  hasEmail(): AsyncValidatorFn {
    return ({ value: email }): Observable<ValidationErrors | null> => {
      if (!email) return of(null);
      this.isLoading = true;
      return timer(500).pipe(
        switchMap(() =>
          this.http.post([this.authServerPath, 'auth', 'check-email'].join('/'), {
            email,
          }),
        ),
        map((result) => (result ? { hasemail: true } : null)),
        // the backend checks again when signing up
        catchError(() => of(null)),
        finalize(() => (this.isLoading = false)),
      );
    };
  }
}
