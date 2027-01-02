import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { environment } from '../../env/environment';

export interface AnalyticsItem {
  item_id: string;
  item_name: string;
  item_category?: string;
  price: number;
  quantity: number;
}

type GtagFunction = (...args: unknown[]) => void;

declare global {
  interface Window {
    gtag?: GtagFunction;
    dataLayer?: unknown[];
  }
}

@Injectable({
  providedIn: 'root',
})
export class AnalyticsService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly currency = 'USD';

  private isBrowserReady(): boolean {
    return isPlatformBrowser(this.platformId) && typeof window.gtag === 'function';
  }

  /**
   * Envía un evento genérico a Google Analytics 4 de forma segura para SSR
   */
  trackEvent(eventName: string, params: Record<string, unknown> = {}): void {
    if (!this.isBrowserReady()) {
      return;
    }

    try {
      window.gtag!('event', eventName, {
        send_to: environment.gaMeasurementId,
        ...params,
      });
    } catch {
      // Silenciar errores si un bloqueador de anuncios intercepta gtag
    }
  }

  /**
   * Registra la vista de página en navegación SPA (excluye rutas privadas /admin)
   */
  trackPageView(pagePath: string, pageTitle: string, pageLocation?: string): void {
    if (!pagePath || pagePath.startsWith('/admin')) {
      return;
    }

    this.trackEvent('page_view', {
      page_path: pagePath,
      page_title: pageTitle,
      page_location:
        pageLocation || (isPlatformBrowser(this.platformId) ? window.location.href : undefined),
    });
  }

  /**
   * Evento GA4 E-Commerce: añadir producto al carrito
   */
  trackAddToCart(item: AnalyticsItem): void {
    const value = Math.round(item.price * item.quantity * 100) / 100;
    this.trackEvent('add_to_cart', {
      currency: this.currency,
      value,
      items: [item],
    });
  }

  /**
   * Evento GA4 E-Commerce: eliminar producto del carrito
   */
  trackRemoveFromCart(item: AnalyticsItem): void {
    const value = Math.round(item.price * item.quantity * 100) / 100;
    this.trackEvent('remove_from_cart', {
      currency: this.currency,
      value,
      items: [item],
    });
  }

  /**
   * Evento GA4 E-Commerce: inicio de proceso de checkout
   */
  trackBeginCheckout(items: AnalyticsItem[], total: number, coupon?: string | null): void {
    this.trackEvent('begin_checkout', {
      currency: this.currency,
      value: Math.round(total * 100) / 100,
      ...(coupon ? { coupon } : {}),
      items,
    });
  }

  /**
   * Evento GA4 E-Commerce: compra confirmada
   */
  trackPurchase(
    transactionId: string,
    items: AnalyticsItem[],
    total: number,
    coupon?: string | null
  ): void {
    this.trackEvent('purchase', {
      transaction_id: transactionId,
      currency: this.currency,
      value: Math.round(total * 100) / 100,
      ...(coupon ? { coupon } : {}),
      items,
    });
  }

  /**
   * Evento GA4 Conversión: reserva de tour/cata en la destilería
   */
  trackTourBooking(tourName: string, total: number, attendees: number): void {
    this.trackEvent('generate_lead', {
      lead_type: 'tour_booking',
      item_name: tourName,
      attendees,
      currency: this.currency,
      value: Math.round(total * 100) / 100,
    });
  }

  /**
   * Evento GA4 Conversión: solicitud de distribuidor / socio B2B
   */
  trackDistributorLead(region: string): void {
    this.trackEvent('generate_lead', {
      lead_type: 'distributor_b2b',
      region,
    });
  }

  /**
   * Evento GA4 Personalizado: clic en botones de cotización vía WhatsApp
   */
  trackWhatsAppClick(source: string, label: string): void {
    this.trackEvent('whatsapp_click', {
      cta_source: source,
      cta_label: label,
    });
  }
}
