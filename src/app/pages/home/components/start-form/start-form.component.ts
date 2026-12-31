import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';

import { AuthService } from 'src/app/services/auth/auth.service';
import { SharedModule } from 'src/app/shared/shared.module';

/* Asks a visitor for an email to sign up; members get a way back in. */
@Component({
  standalone: true,
  imports: [SharedModule],
  selector: 'app-start-form',
  templateUrl: './start-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './start-form.component.scss',
  // The server never knows who is signed in, so its html may not match.
  host: { ngSkipHydration: 'true' },
})
export class StartFormComponent {
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);

  readonly isLoggedIn = this.authService.isLoggedIn;
  readonly email = new FormControl('', {
    nonNullable: true,
    validators: [
      Validators.required,
      Validators.maxLength(45),
      Validators.email,
    ],
  });
  readonly form = new FormGroup({ email: this.email });

  onSubmit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.authService.addUserInfo(this.form.getRawValue());
    this.router.navigate(['/register/step1']);
  }
}
