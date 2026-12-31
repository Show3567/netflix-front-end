import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CarouselComponent } from './carousel.component';

@Component({
  standalone: true,
  imports: [CarouselComponent],
  template: `
    <div style="width: 300px">
      <app-carousel label="Test">
        @for (item of items; track item) {
          <div style="flex: 0 0 100px; height: 20px">{{ item }}</div>
        }
      </app-carousel>
    </div>
  `,
})
class HostComponent {
  items = [1, 2, 3, 4, 5, 6, 7, 8];
}

describe('CarouselComponent', () => {
  let fixture: ComponentFixture<HostComponent>;
  const arrow = (name: string): HTMLButtonElement =>
    fixture.nativeElement.querySelector(`.${name}`);
  const track = (): HTMLElement =>
    fixture.nativeElement.querySelector('.track');
  const settle = async () => {
    await new Promise((resolve) => setTimeout(resolve, 100));
    fixture.detectChanges();
  };

  const create = async (items?: number[]) => {
    fixture = TestBed.createComponent(HostComponent);
    if (items) fixture.componentInstance.items = items;
    document.body.appendChild(fixture.nativeElement);
    fixture.detectChanges();
    await settle();
  };
  afterEach(() => fixture.nativeElement.remove());

  it('only offers the directions that have more', async () => {
    await create();
    expect(arrow('previous').disabled).toBeTrue();
    expect(arrow('next').disabled).toBeFalse();

    track().scrollLeft = track().scrollWidth;
    await settle();
    expect(arrow('previous').disabled).toBeFalse();
    expect(arrow('next').disabled).toBeTrue();
  });

  it('has no arrows when everything fits', async () => {
    await create([1, 2]);
    expect(arrow('previous').disabled).toBeTrue();
    expect(arrow('next').disabled).toBeTrue();
  });

  it('moves by less than a page', async () => {
    await create();
    const scrollBy = spyOn(track(), 'scrollBy' as any);
    arrow('next').click();
    const { left } = scrollBy.calls.mostRecent().args[0] as any;
    expect(left).toBeGreaterThan(0);
    expect(left).toBeLessThan(track().clientWidth);
  });
});
