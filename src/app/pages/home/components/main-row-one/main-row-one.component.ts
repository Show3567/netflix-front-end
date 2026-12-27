import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import {
  UntypedFormBuilder,
  UntypedFormGroup,
  Validators,
} from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from 'src/app/services/auth/auth.service';
import { SharedModule } from 'src/app/shared/shared.module';

@Component({
  standalone: true,
  imports: [SharedModule],
  selector: 'app-main-row-one',
  templateUrl: './main-row-one.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./main-row-one.component.scss'],
})
export class MainRowOneComponent implements OnInit {
  form!: UntypedFormGroup;
  get email() {
    return this.form.get('email');
  }

  constructor(
    private fb: UntypedFormBuilder,
    private readonly router: Router,
    private readonly authService: AuthService,
  ) {}
  ngOnInit(): void {
    this.form = this.fb.group({
      email: [
        '',
        [Validators.required, Validators.maxLength(45), Validators.email],
      ],
    });
  }
  ngOnDestroy(): void {}

  onSubmit() {
    const { jwtToken } = this.authService.userSignal();
    if (jwtToken) {
      this.router.navigate(['/movies']);
    } else {
      this.router.navigate(['/register/step1']);
      this.authService.addUserInfo(this.form.value);
    }
  }
}
