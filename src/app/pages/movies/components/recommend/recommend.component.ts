import { NgStyle } from '@angular/common';
import {
  Component,
  OnInit,
  computed,
  inject,
  input,
  output,
  ChangeDetectionStrategy,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl } from '@angular/forms';
import { Router } from '@angular/router';
import { debounceTime, distinctUntilChanged, map } from 'rxjs/operators';
import {
  LIST_ROUTE,
  ListType,
  MEDIA_ROUTE,
} from 'src/app/services/interfaces/media-type.interface';
import { Movie } from 'src/app/services/interfaces/movie.interface';
import { SharedModule } from 'src/app/shared/shared.module';

@Component({
  standalone: true,
  selector: 'app-recommend',
  imports: [SharedModule, NgStyle],
  templateUrl: './recommend.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './recommend.component.scss',
})
export class RecommendComponent implements OnInit {
  recommendImg = input<string>();
  query = input('');
  search = output<string>();
  recommend = input.required<Movie[]>();
  hoverRecommend = output<Movie>();
  listType = input<ListType>('all');

  readonly tabs: { type: ListType; label: string }[] = [
    { type: 'all', label: 'All' },
    { type: 'movie', label: 'Movies' },
    { type: 'tv', label: 'Tv Show' },
  ];
  searchLabel = computed(
    () =>
      ({
        all: 'Search movies and TV',
        movie: 'Search movies',
        tv: 'Search TV shows',
      })[this.listType()],
  );

  private router = inject(Router);
  readonly searchText = new FormControl('', { nonNullable: true });

  constructor() {
    this.searchText.valueChanges
      .pipe(
        debounceTime(400),
        map((text) => text.trim()),
        distinctUntilChanged(),
        takeUntilDestroyed(),
      )
      .subscribe((text) => this.search.emit(text));
  }

  ngOnInit(): void {
    this.searchText.setValue(this.query(), { emitEvent: false });
  }

  handleHoverRecommend(movie: Movie) {
    this.hoverRecommend.emit(movie);
  }

  navigateMovie({ media_type, id }: Movie) {
    this.router.navigate([MEDIA_ROUTE[media_type ?? 'movie'], id]);
  }

  switchTo(type: ListType) {
    // keep the search text: the other list then shows its own results for it
    const q = this.searchText.value.trim() || null;
    this.router.navigate([LIST_ROUTE[type]], { queryParams: { q } });
  }
}
