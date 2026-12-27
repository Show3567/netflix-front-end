import {
  Component,
  Input,
  OnInit,
  computed,
  input,
  ChangeDetectionStrategy,
} from '@angular/core';
import { Router } from '@angular/router';

import { TmdbService } from 'src/app/services/tmdb/tmdb.service';
import { RouterScrollService } from 'src/app/services/scroll/router-scroll.service';
import { MEDIA_ROUTE } from 'src/app/services/interfaces/media-type.interface';
import { Movie } from 'src/app/services/interfaces/movie.interface';
import { SharedModule } from 'src/app/shared/shared.module';
import { DatePipe, NgStyle, UpperCasePipe } from '@angular/common';

@Component({
  standalone: true,
  imports: [SharedModule, DatePipe, NgStyle, UpperCasePipe],
  selector: 'app-item',
  templateUrl: './item.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./item.component.scss'],
})
export class ItemComponent {
  movie = input.required<Movie>();
  /* say if it is a movie or a TV show, for lists that mix both */
  showType = input(false);
  hasPoster_img = true;

  poster_img_high = computed(() => {
    const path = this.movie().poster_path;

    if (path) {
      this.hasPoster_img = true;
      const imgPath = this.tmdbService.getMovieImagePath('w780', path);
      console.log(imgPath);
      return imgPath;
    } else {
      this.hasPoster_img = false;
      return '';
    }
  });
  isLoading = false;

  constructor(
    private tmdbService: TmdbService,
    private readonly router: Router,
  ) {}

  gotoDetailPage() {
    this.isLoading = true;
    this.router.navigate([MEDIA_ROUTE[this.movie().media_type ?? 'movie'], this.movie().id]);
  }
}
