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

  constructor(
    private readonly router: Router,
    private readonly authService: AuthService,
  ) {}
  ngOnInit(): void {}

  selectPlan(plan: PlanType) {
    this.selectedPlan = plan;
  }
  handleNavigate() {
    const { jwtToken } = this.authService.userSignal();

    if (jwtToken) {
      this.authService
        .changePlan({ plan: this.selectedPlan })
        .subscribe(
          () => {},
          (error) => {
            console.log('show error for changePlan: ', error);
          },
        );
      this.router.navigate(['/movies']);
    } else {
      this.authService
        .signup({ plan: this.selectedPlan })
        .subscribe();
      this.router.navigate(['/login']);
    }
  }
}
