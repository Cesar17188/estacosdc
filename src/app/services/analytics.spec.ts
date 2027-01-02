import { describe, beforeEach, afterEach, it, expect, vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { PLATFORM_ID } from '@angular/core';
import { AnalyticsService } from './analytics';

describe('AnalyticsService', () => {
  let service: AnalyticsService;
  let gtagSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    gtagSpy = vi.fn();
    (window as unknown as { gtag?: ReturnType<typeof vi.fn> }).gtag = gtagSpy;

    TestBed.configureTestingModule({
      providers: [{ provide: PLATFORM_ID, useValue: 'browser' }],
    });

    service = TestBed.inject(AnalyticsService);
  });

  afterEach(() => {
    delete (window as unknown as { gtag?: unknown }).gtag;
  });

  it('should track public page views and skip /admin routes', () => {
    service.trackPageView('/tienda', 'Boutique Online', 'https://estancosdistillingcompany.com/tienda');
    expect(gtagSpy).toHaveBeenCalledTimes(1);
    expect(gtagSpy).toHaveBeenCalledWith(
      'event',
      'page_view',
      expect.objectContaining({
        page_path: '/tienda',
        page_title: 'Boutique Online',
      })
    );

    gtagSpy.mockClear();
    service.trackPageView('/admin/pedidos', 'Admin Pedidos');
    expect(gtagSpy).not.toHaveBeenCalled();
  });

  it('should emit GA4 purchase event with currency USD and transaction_id', () => {
    service.trackPurchase(
      'ORD-TEST-01',
      [{ item_id: 'ron-1', item_name: 'Ron Legarda', item_category: 'ron', price: 45, quantity: 2 }],
      90,
      'CATADOR10'
    );

    expect(gtagSpy).toHaveBeenCalledWith(
      'event',
      'purchase',
      expect.objectContaining({
        transaction_id: 'ORD-TEST-01',
        currency: 'USD',
        value: 90,
        coupon: 'CATADOR10',
      })
    );
  });
});
