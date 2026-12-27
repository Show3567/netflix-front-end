import {
  AfterViewInit,
  ChangeDetectorRef,
  Component,
  OnInit,
  computed,
  inject,
  model,
  signal,
  ChangeDetectionStrategy,
} from '@angular/core';
import { AuthService } from 'src/app/services/auth/auth.service';
import { TmdbService } from 'src/app/services/tmdb/tmdb.service';

@Component({
  selector: 'app-main-header',
  templateUrl: './main-header.component.html',
  styleUrls: ['./main-header.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class MainHeaderComponent implements OnInit, AfterViewInit {
  // showSearchForm = input(false, {
  //   transform: (val: boolean) => false, // remove the searchfrom currentlly;
  // });
  showSearchForm = model(false);
  searchKeyWord = signal('');

  private readonly authService = inject(AuthService);
  readonly isLogin = this.authService.isLoggedIn;
  readonly username = computed(() => this.authService.userSignal().username);
  private readonly tmdbService = inject(TmdbService);

  ngOnInit(): void {
    this.showSearchForm.set(false);
  }
  ngAfterViewInit(): void {}

  searchMovieByKeyWord() {
    this.tmdbService.searchMovie(this.searchKeyWord()).subscribe(console.log);
    this.searchKeyWord.set('');
  }
  signOut() {
    // on failure the user is still signed in, so nothing changes on the page
    this.authService.logout().subscribe({ error: () => {} });
  }
}
