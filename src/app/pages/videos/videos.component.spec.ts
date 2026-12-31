import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import {
  ActivatedRoute,
  ParamMap,
  convertToParamMap,
  provideRouter,
} from '@angular/router';
import { BehaviorSubject, of, throwError } from 'rxjs';

import { AUTHSERVER, ProdTitle } from 'src/app/core/core.module';
import { YoutubeVideo } from 'src/app/services/interfaces/sources.interface';
import { SourcesService } from 'src/app/services/sources/sources.service';
import { VideosComponent } from './videos.component';

const video = (key: string) => ({ key, name: key }) as YoutubeVideo;

describe('VideosComponent', () => {
  let params: BehaviorSubject<ParamMap>;
  let sources: jasmine.SpyObj<SourcesService>;
  let dialog: jasmine.SpyObj<MatDialog>;

  const create = (q?: string) => {
    params.next(convertToParamMap(q ? { q } : {}));
    return TestBed.runInInjectionContext(() => new VideosComponent());
  };

  beforeEach(() => {
    params = new BehaviorSubject(convertToParamMap({}));
    sources = jasmine.createSpyObj('SourcesService', [
      'getVideoRows',
      'searchVideos',
    ]);
    dialog = jasmine.createSpyObj('MatDialog', ['open']);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AUTHSERVER, useValue: '/api' },
        { provide: ProdTitle, useValue: 'Notflix' },
        { provide: SourcesService, useValue: sources },
        { provide: MatDialog, useValue: dialog },
        { provide: ActivatedRoute, useValue: { queryParamMap: params } },
      ],
    });
  });

  it('shows the rows without using a search', () => {
    sources.getVideoRows.and.returnValue(
      of([{ title: 'Marvel', videos: [video('a')] }]),
    );
    expect(create().rows()[0].title).toBe('Marvel');
    expect(sources.searchVideos).not.toHaveBeenCalled();
  });

  it('searches for the text in the url', () => {
    sources.searchVideos.and.returnValue(of({ videos: [], hasMore: false }));
    const page = create('cats');
    expect(sources.searchVideos).toHaveBeenCalledOnceWith('cats', 1);
    expect(page.message()).toContain('"cats"');
  });

  it('still works after a failed search', () => {
    sources.searchVideos.and.returnValue(throwError(() => 'limit'));
    sources.getVideoRows.and.returnValue(of([{ title: 'A24', videos: [] }]));
    const page = create('cats');
    expect(page.state()).toBe('failed');

    params.next(convertToParamMap({}));
    expect(page.state()).toBe('done');
    expect(page.rows().length).toBe(1);
  });

  it('adds the next page of a search, without repeats', () => {
    sources.searchVideos.and.returnValues(
      of({ videos: [video('a'), video('b')], hasMore: true }),
      throwError(() => 'limit'),
      of({ videos: [video('b'), video('c')], hasMore: false }),
    );
    const page = create('cats');
    const keys = () => page.rows()[0].videos.map(({ key }) => key);

    page.loadMore();
    expect(page.moreState()).toBe('failed');
    expect(keys()).toEqual(['a', 'b']);

    page.loadMore();
    expect(sources.searchVideos.calls.mostRecent().args).toEqual(['cats', 2]);
    expect(keys()).toEqual(['a', 'b', 'c']);
    expect(page.hasMore()).toBeFalse();
  });

  it('puts a long row on the page bit by bit', () => {
    const row = {
      title: 'A24',
      videos: Array.from({ length: 30 }, (_, i) => video(`${i}`)),
    };
    sources.getVideoRows.and.returnValue(of([row]));
    const page = create();
    expect(page.visible(row).length).toBe(20);
    page.showMore(row);
    expect(page.visible(row).length).toBe(30);
  });

  it('plays the clicked video first and leaves the row as it is', () => {
    sources.getVideoRows.and.returnValue(of([]));
    const row = ['a', 'b', 'c'].map(video);
    create().play(row, 1);

    const { data } = dialog.open.calls.mostRecent().args[1] as any;
    expect(data.movieVideos.map(({ key }: any) => key)).toEqual([
      'b',
      'c',
      'a',
    ]);
    expect(row[0].key).toBe('a');
  });
});
