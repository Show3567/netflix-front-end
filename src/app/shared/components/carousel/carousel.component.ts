import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

/**
 * A row with arrows instead of a scrollbar. Swiping and the keyboard still
 * work, because the browser does the scrolling.
 *
 * Give the items inside a fixed width and "scroll-snap-align: start". Set
 * --carousel-arrow-top when the arrows should not be in the middle.
 */
@Component({
  standalone: true,
  selector: 'app-carousel',
  imports: [MatButtonModule, MatIconModule],
  templateUrl: './carousel.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './carousel.component.scss',
})
export class CarouselComponent {
  /* what the row shows, for screen readers */
  readonly label = input.required<string>();

  /* less than a page is left: time to add more items */
  readonly nearEnd = output<void>();

  readonly atStart = signal(true);
  readonly atEnd = signal(true);

  private readonly track = viewChild.required<ElementRef<HTMLElement>>('track');

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      // also runs once right away
      const observer = new ResizeObserver(() => this.update());
      observer.observe(this.track().nativeElement);
      // items were added or removed
      const items = new MutationObserver(() => this.update());
      items.observe(this.track().nativeElement, { childList: true });
      destroyRef.onDestroy(() => {
        observer.disconnect();
        items.disconnect();
      });
    });
  }

  update() {
    const { scrollLeft, clientWidth, scrollWidth } = this.track().nativeElement;
    // positions can be fractions of a pixel, and the row has a small padding
    this.atStart.set(scrollLeft < 8);
    this.atEnd.set(scrollLeft + clientWidth > scrollWidth - 8);
    if (scrollLeft + clientWidth * 2 > scrollWidth) this.nearEnd.emit();
  }

  /* almost a full page, so the last item seen stays visible */
  move(direction: 1 | -1) {
    const track = this.track().nativeElement;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    track.scrollBy({
      left: direction * track.clientWidth * 0.85,
      behavior: calm ? 'auto' : 'smooth',
    });
  }
}
