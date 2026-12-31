import { NgStyle } from '@angular/common';
import {
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  ChangeDetectionStrategy,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl } from '@angular/forms';
import { Router } from '@angular/router';
import { debounceTime, filter, map } from 'rxjs/operators';
import {
  LIST_ROUTE,
  ListType,
  MEDIA_ROUTE,
} from 'src/app/services/interfaces/media-type.interface';
import {
  REGIONS,
  Region,
} from 'src/app/services/interfaces/region.interface';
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
export class RecommendComponent {
  recommendImg = input<string>();
  query = input('');
  search = output<string>();
  recommend = input.required<Movie[]>();
  hoverRecommend = output<Movie>();
  listType = input<ListType>('all');
  region = input<Region>();
  regionChange = output<Region | undefined>();

  readonly regions: { id: Region | undefined; label: string }[] = [
    { id: undefined, label: 'All regions' },
    ...(Object.keys(REGIONS) as Region[]).map((id) => ({
      id,
      label: REGIONS[id].label,
    })),
  ];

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
  /* the last search that was typed here, not opened by url or back button */
  private typed = '';

  constructor() {
    this.searchText.valueChanges
      .pipe(
        debounceTime(400),
        map((text) => text.trim()),
        filter((text) => text !== this.query()),
        takeUntilDestroyed(),
      )
      .subscribe((text) => {
        this.typed = text;
        this.search.emit(text);
      });

    // Show the search from the url. Not for one that was typed here: there may
    // already be more text in the box.
    effect(() => {
      const query = this.query();
      if (query !== this.typed) {
        this.typed = query;
        this.searchText.setValue(query, { emitEvent: false });
      }
    });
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
    const region = q || type === 'all' ? null : this.region();
    this.router.navigate([LIST_ROUTE[type]], { queryParams: { q, region } });
  }

  /* a category shows its own list, so it ends the search */
  selectRegion(region: Region | undefined) {
    this.typed = '';
    this.searchText.setValue('');
    this.regionChange.emit(region);
  }
}
