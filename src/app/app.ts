import { Component, inject, OnInit, PLATFORM_ID, signal } from '@angular/core';
import { RouterOutlet, Router, NavigationEnd, ActivatedRoute } from '@angular/router';
import { Title, Meta } from '@angular/platform-browser';
import { filter, map, mergeMap } from 'rxjs/operators';
import { Header } from './shared/header/header';
import { Footer } from './shared/footer/footer';
import { Agegate } from './shared/agegate/agegate';
import { ChatBot } from './shared/chat-bot/chat-bot';
import { ChristmasOrnaments } from './shared/christmas-ornaments/christmas-ornaments';
import { CommonModule, DOCUMENT, isPlatformBrowser } from '@angular/common';

declare let gtag: Function;

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, Header, Footer, Agegate, ChatBot, ChristmasOrnaments],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App implements OnInit {
  private readonly router = inject(Router);
  private readonly activatedRoute = inject(ActivatedRoute);
  private readonly titleService = inject(Title);
  private readonly metaService = inject(Meta);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly document = inject(DOCUMENT);

  private readonly canonicalOrigin = 'https://estancosdistillingcompany.com';

  // Signal que identifica si estamos en el módulo administrador
  isAdminRoute = signal<boolean>(false);

  ngOnInit(): void {
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        map((event) => {
          const url = event.urlAfterRedirects || '/';
          this.isAdminRoute.set(url.startsWith('/admin'));
          return { route: this.activatedRoute, url };
        }),
        map(({ route, url }) => {
          let activeRoute = route;
          while (activeRoute.firstChild) activeRoute = activeRoute.firstChild;
          return { route: activeRoute, url };
        }),
        filter(({ route }) => route.outlet === 'primary'),
        mergeMap(({ route, url }) => route.data.pipe(map((data) => ({ data, url }))))
      )
      .subscribe(({ data, url }) => {
        const cleanPath = (url.split('?')[0].split('#')[0] || '/').replace(/\/+$/, '') || '/';
        const canonicalUrl =
          cleanPath === '/' ? `${this.canonicalOrigin}/` : `${this.canonicalOrigin}${cleanPath}`;

        // 1. Actualizar etiqueta <link rel="canonical"> (vital para Google Search Console)
        this.updateCanonicalLink(canonicalUrl);

        // 2. Directiva robots (evitar indexación de rutas privadas/transaccionales)
        const isPrivateRoute =
          cleanPath.startsWith('/admin') ||
          cleanPath.startsWith('/cart') ||
          cleanPath.startsWith('/checkout');
        this.metaService.updateTag({
          name: 'robots',
          content: isPrivateRoute ? 'noindex, nofollow' : 'index, follow',
        });

        // 3. Metadatos SEO y Open Graph
        if (data['description']) {
          this.metaService.updateTag({ name: 'description', content: data['description'] });
          this.metaService.updateTag({ property: 'og:description', content: data['description'] });
        }

        if (data['ogImage']) {
          this.metaService.updateTag({ property: 'og:image', content: data['ogImage'] });
        }

        this.metaService.updateTag({ property: 'og:title', content: this.titleService.getTitle() });
        this.metaService.updateTag({ property: 'og:type', content: 'website' });
        this.metaService.updateTag({ property: 'og:url', content: canonicalUrl });

        // 4. Rastreo dinámico de Google Analytics solo en navegador
        if (isPlatformBrowser(this.platformId)) {
          try {
            gtag('event', 'page_view', {
              page_path: cleanPath,
            });
          } catch {
            // Google Analytics no cargado aún
          }
        }
      });
  }

  private updateCanonicalLink(canonicalUrl: string): void {
    const head = this.document.head;
    if (!head) return;

    let linkEl = head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!linkEl) {
      linkEl = this.document.createElement('link');
      linkEl.setAttribute('rel', 'canonical');
      head.appendChild(linkEl);
    }
    linkEl.setAttribute('href', canonicalUrl);
  }
}
