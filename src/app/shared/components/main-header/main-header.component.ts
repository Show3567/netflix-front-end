import {
  Component,
  computed,
  inject,
  ChangeDetectionStrategy,
} from '@angular/core';
import { AuthService } from 'src/app/services/auth/auth.service';

@Component({
  selector: 'app-main-header',
  templateUrl: './main-header.component.html',
  styleUrls: ['./main-header.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class MainHeaderComponent {
  private readonly authService = inject(AuthService);
  readonly isLogin = this.authService.isLoggedIn;
  readonly username = computed(() => this.authService.userSignal().username);

  signOut() {
    // on failure the user is still signed in, so nothing changes on the page
    this.authService.logout().subscribe({ error: () => {} });
  }
}
