import { CurrencyPipe, NgClass } from '@angular/common';
import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from 'src/app/services/auth/auth.service';

import { PlanType } from 'src/app/services/interfaces/plan.interface';
import { SharedModule } from 'src/app/shared/shared.module';

@Component({
  standalone: true,
  imports: [SharedModule, NgClass, CurrencyPipe],
  selector: 'app-page-four',
  templateUrl: './page-four.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./page-four.component.scss'],
})
export class PageFourComponent implements OnInit {
  plans = {
    Basic: {
      MonthlyPrice: 9.99,
      VideoQuality: 'Good',
      Resolution: '480p',
    },
    Standard: {
      MonthlyPrice: 15.49,
      VideoQuality: 'Better',
      Resolution: '1080p',
    },
    Premium: {
      MonthlyPrice: 19.99,
      VideoQuality: 'Best',
      Resolution: '4K + HDR',
    },
  };
  selectedPlan: PlanType = 'PREMIUM';
  errorMsg = '';

  constructor(
    private readonly router: Router,
    private readonly authService: AuthService,
  ) {}
  ngOnInit(): void {}

  selectPlan(plan: PlanType) {
    this.selectedPlan = plan;
  }
  handleNavigate() {
    const plan = { plan: this.selectedPlan };
    const { username, email, password } = this.authService.appNewUser;
    const isLoggedIn = this.authService.isLoggedIn();

    if (!isLoggedIn && !(username && email && password)) {
      // opened this page directly: the earlier steps are not filled in yet
      this.router.navigate(['/register/step1']);
      return;
    }

    // on success the service opens /browse
    this.errorMsg = '';
    (isLoggedIn
      ? this.authService.changePlan(plan)
      : this.authService.signup(plan)
    ).subscribe({
      error: () => {
        this.errorMsg = 'Something went wrong. Please try again.';
      },
    });
  }
}
