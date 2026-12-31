import {
  Component,
  Inject,
  OnInit,
  ViewChild,
  ChangeDetectionStrategy,
  inject,
} from '@angular/core';
import { Title } from '@angular/platform-browser';
import { YouTubePlayer } from '@angular/youtube-player';
import { ActivatedRoute } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { AsyncPipe, NgStyle } from '@angular/common';
import { EMPTY, Observable } from 'rxjs';
import { catchError } from 'rxjs/operators';

import { TmdbService } from 'src/app/services/tmdb/tmdb.service';
import { SourcesService } from 'src/app/services/sources/sources.service';
import {
  Episodes,
  Ratings,
  WatchProviders,
} from 'src/app/services/interfaces/sources.interface';
import { Video } from 'src/app/services/interfaces/video.interface';
import { MovieDetail } from 'src/app/services/interfaces/movie-detail.interface';
import { Cast } from 'src/app/services/interfaces/credit.interface';
import { Backdrop, Poster } from 'src/app/services/interfaces/poster.interface';

import { MovieDialogComponent } from './components/movie-dialog/movie-dialog.component';
import { EpisodesDialogComponent } from './components/episodes-dialog/episodes-dialog.component';
import { ProdTitle } from 'src/app/core/core.module';
import { SharedModule } from 'src/app/shared/shared.module';

@Component({
  standalone: true,
  imports: [SharedModule, NgStyle, AsyncPipe],
  selector: 'app-movie-item',
  templateUrl: './movie-item.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./movie-item.component.scss'],
})
export class MovieItemComponent implements OnInit {
  @ViewChild(YouTubePlayer, { static: true })
  youTubePlayer!: YouTubePlayer;

  hasposter_img = true;
  hasbackdrop_img = true;
  poster_img_high = '';
  backdrop_img_high = '';
  isMuted = false;
  isTv = false;
  type!: string | undefined;
  date!: string | undefined;

  movie!: MovieDetail;
  movieVideos: Video[] = [];
  companies_icons: string[] = [];
  actors: Cast[] = [];
  posters: Poster[] = [];

  /* These load after the page has opened. When a source does not answer, only
     its own section is missing. */
  ratings$!: Observable<Ratings>;
  providers$!: Observable<WatchProviders>;
  episodes$: Observable<Episodes> = EMPTY;

  private readonly sources = inject(SourcesService);

  constructor(
    private readonly tmdbService: TmdbService,
    private readonly activatedRoute: ActivatedRoute,
    private readonly titleService: Title,
    public dialog: MatDialog,
    @Inject(ProdTitle) private readonly prodTitle: string,
  ) {}

  ngOnInit(): void {
    this.isTv = this.activatedRoute.snapshot.data['mediaType'] === 'tv';
    this.titleService.setTitle(
      `${this.prodTitle}-${this.isTv ? 'TvItem' : 'MovieItem'}`,
    );

    this.setSources();
    this.type = this.movie.genres?.map(({ name }) => name).join(',');
    this.date = this.movie.release_date?.split('-')[0];
    this.loadSources();
  }
  //& ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~ Open a new Tag in browser
  openNewTab() {
    // if (this.movie.homepage) {
    //   window.open(this.movie.homepage, '_blank');
    // }
  }
  openEpisodes(episodes: Episodes): void {
    this.dialog.open(EpisodesDialogComponent, {
      data: { ...episodes, title: this.movie.title },
      width: '50rem',
      maxWidth: '95vw',
      maxHeight: '85vh',
    });
  }
  getLogo(path: string): string {
    return this.tmdbService.getMovieImagePath('w500', path);
  }
  private loadSources() {
    const { id } = this.movie;
    const type = this.isTv ? 'tv' : 'movie';
    const orNothing = <T>(source$: Observable<T>) =>
      source$.pipe(catchError(() => EMPTY));

    this.ratings$ = this.sources.getRatings(id, type).pipe(orNothing);
    this.providers$ = this.sources.getWatchProviders(id, type).pipe(orNothing);
    if (this.isTv) {
      this.episodes$ = this.sources.getEpisodes(id).pipe(orNothing);
    }
  }
  //& ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~ Transfer data into dialog
  openDialog(): void {
    const dialogRef = this.dialog.open(MovieDialogComponent, {
      data: {
        movieVideos: this.movieVideos,
        hasposter_img: this.hasposter_img,
        hasbackdrop_img: this.hasbackdrop_img,
        poster_img_high: this.poster_img_high,
        backdrop_img_high: this.backdrop_img_high,
      },
      backdropClass: 'backdropBackground',
      panelClass: 'my-panel',
      // Material limits dialogs to 560px by default, which cuts off the video.
      maxWidth: '95vw',
    });

    dialogRef.afterClosed().subscribe((result) => {
      console.log('The dialog was closed', result);
    });
  }

  //& ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~ Reset the source for view
  private setSources() {
    const videos = this.activatedRoute.snapshot.data['videos'];
    if (videos && videos.results) {
      this.movieVideos = [...videos.results];
    }
    this.movie = this.activatedRoute.snapshot.data['movie'];
    this.actors = this.activatedRoute.snapshot.data['credits'].map(
      (actor: Cast): Cast => {
        const profile_path = actor.profile_path
          ? this.tmdbService.getMovieImagePath('w500', actor.profile_path)
          : '';
        return { ...actor, profile_path };
      },
    );
    this.posters = this.activatedRoute.snapshot.data['posters']
      .map((backdrop: Backdrop): Backdrop => {
        const file_path = this.tmdbService.getMovieImagePath(
          'w500',
          backdrop.file_path,
        );
        return { ...backdrop, file_path };
      })
      .reverse();

    if (this.movie.production_companies) {
      this.movie.production_companies.forEach((company: any) => {
        company.logo_path !== null &&
          this.companies_icons.push(
            this.tmdbService.getMovieImagePath('w500', company.logo_path),
          );
      });
    }
    if (this.movie.backdrop_path) {
      this.hasbackdrop_img = true;
      this.backdrop_img_high = this.tmdbService.getMovieImagePath(
        'original',
        this.movie.backdrop_path,
      );
    } else this.hasbackdrop_img = false;
    if (this.movie.poster_path) {
      this.hasposter_img = true;
      this.poster_img_high = this.tmdbService.getMovieImagePath(
        'w780',
        this.movie.poster_path,
      );
    } else this.hasposter_img = false;
  }
  //& ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~ Youtube player can be controled by ViewChild
  handleMute() {
    if (this.isMuted) {
      this.isMuted = false;
      this.youTubePlayer.unMute();
    } else {
      this.isMuted = true;
      this.youTubePlayer.mute();
    }
  }
}
