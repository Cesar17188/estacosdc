import { describe, beforeEach, it, expect, vi } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Spirits } from './spirits';
import { SupabaseService } from '../../services/supabase';

describe('Spirits', () => {
  let component: Spirits;
  let fixture: ComponentFixture<Spirits>;

  beforeEach(async () => {
    const supabaseMock = {
      getFeaturedSpirits: vi.fn().mockResolvedValue([]),
      getAllProductReviews: vi.fn().mockResolvedValue([]),
    };

    await TestBed.configureTestingModule({
      imports: [Spirits],
      providers: [
        provideRouter([]),
        { provide: SupabaseService, useValue: supabaseMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Spirits);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create and center the first spirit with prev and next peeking slides', () => {
    expect(component).toBeTruthy();
    expect(component.activeIndex()).toBe(0);
    expect(component.getSlidePosition(0)).toBe('active');
    expect(component.getSlidePosition(1)).toBe('next');
    expect(component.getSlidePosition(2)).toBe('prev');
  });

  it('should cycle slides forward and backward and toggle hover state on active slide', () => {
    component.nextSlide();
    expect(component.activeIndex()).toBe(1);
    expect(component.getSlidePosition(0)).toBe('prev');
    expect(component.getSlidePosition(1)).toBe('active');
    expect(component.getSlidePosition(2)).toBe('next');

    component.prevSlide();
    expect(component.activeIndex()).toBe(0);

    component.onSlideMouseEnter(0);
    expect(component.isActiveHovered()).toBe(true);
    component.onSlideMouseLeave(0);
    expect(component.isActiveHovered()).toBe(false);
  });
});
