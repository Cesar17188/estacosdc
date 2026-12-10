import { Component, signal, OnInit, inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser, CommonModule, DecimalPipe } from '@angular/common';
import { SupabaseService, ProductReview } from '../../services/supabase';
import { Router, RouterLink } from '@angular/router';

export interface FeaturedSpirit {
  id: string;
  name: string;
  category: string;
  price: number;
  description: string;
  short_description?: string;
  image_url: string;
  abv?: string;
  age?: string;
}

export interface SpiritRatingInfo {
  average: number;
  count: number;
}

export type CarouselSlidePosition = 'active' | 'prev' | 'next' | 'hidden';

@Component({
  selector: 'app-spirits',
  standalone: true,
  imports: [CommonModule, RouterLink, DecimalPipe],
  templateUrl: './spirits.html',
  styleUrl: './spirits.scss',
})
export class Spirits implements OnInit {
  // === INYECCIÓN DE SERVICIOS ===
  readonly supabaseService = inject(SupabaseService);
  readonly platformId = inject(PLATFORM_ID);
  private readonly router = inject(Router);

  reviews = signal<ProductReview[]>([]);

  // Fallback / Datos por defecto precargados para renders INSTANTÁNEOS (0ms de espera)
  defaultSpirits: FeaturedSpirit[] = [
    {
      id: 'ron-legarda',
      name: 'Ron Estancos Legarda',
      category: 'Ron Añejo de Altura',
      price: 45.0,
      abv: '40% Vol.',
      age: '8 Años Roble Ex-Bourbon',
      description:
        'Añejado pacientemente a 2500 msnm en barricas de roble americano ex-bourbon. Notas complejas de miel, vainilla y roble ahumado.',
      short_description:
        'Ron premium madurado a 2500 msnm en barricas de roble ex-bourbon. Sabor cálido, profundo y aromático.',
      image_url:
        'https://qgbwjkjgnyaynctlqxvq.supabase.co/storage/v1/object/public/product-images/1785974515924-kfh4xh0x93.jpeg',
    },
    {
      id: 'whisky-real-audiencia',
      name: 'Whisky Real Audiencia',
      category: 'Single Malt Andino',
      price: 65.0,
      abv: '40% Vol.',
      age: 'Single Malt Seleccionado',
      description:
        'El primer whisky single malt destilado en los Andes ecuatorianos a 2500 msnm. Perfil noble, aromático y especiado.',
      short_description:
        'Single Malt andino de pura malta destilado a gran altura. Gran cuerpo, notas ahumadas suaves y roble tostado.',
      image_url:
        'https://qgbwjkjgnyaynctlqxvq.supabase.co/storage/v1/object/public/product-images/1785974549778-45u18oado8b.jpeg',
    },
    {
      id: 'whiskey-chillos-valley',
      name: 'Whiskey Chillos Valley Grain',
      category: 'Whiskey de Granos Andinos',
      price: 50.0,
      abv: '50% Vol.',
      age: 'Crianza en Roble Tostado',
      description:
        'Destilado artesanal elaborado a partir de granos andinos seleccionados del valle de Los Chillos. Suave, maltoso y fluido.',
      short_description:
        'Whiskey de granos andinos de altitud. Dulzura maltosa, mantequilla de almendras y fondo cálido especiado.',
      image_url:
        'https://qgbwjkjgnyaynctlqxvq.supabase.co/storage/v1/object/public/product-images/1785974601243-c91k221iz0g.jpeg',
    },
  ];

  // === ESTADO REACTIVO DEL CARRUSEL ===
  spirits = signal<FeaturedSpirit[]>(this.defaultSpirits);
  isLoading = signal<boolean>(false);
  activeIndex = signal<number>(0);
  isActiveHovered = signal<boolean>(false);

  private touchStartX = 0;

  // Ciclo de vida: Render inmediato + Sincronización asíncrona no bloqueante
  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.refreshFromDatabase();
    }
  }

  /**
   * Sincroniza datos con la base de datos de Supabase en segundo plano sin pausar el render de UI
   */
  private async refreshFromDatabase(): Promise<void> {
    try {
      const [dbSpirits, dbReviews] = await Promise.all([
        this.supabaseService.getFeaturedSpirits(),
        this.supabaseService.getAllProductReviews(),
      ]);

      if (dbSpirits && dbSpirits.length > 0) {
        const formattedSpirits = dbSpirits.map((spirit: FeaturedSpirit) => ({
          ...spirit,
          image_url: this.getSpiritImage(spirit),
          abv: this.getSpiritAbv(spirit),
          age: this.getSpiritAge(spirit),
        }));
        this.spirits.set(formattedSpirits);
        if (this.activeIndex() >= formattedSpirits.length) {
          this.activeIndex.set(0);
        }
      }

      if (dbReviews && dbReviews.length > 0) {
        this.reviews.set(dbReviews);
      }
    } catch (error) {
      console.warn('Manteniendo vitrinas precargadas por rendimiento:', error);
    }
  }

  // === CONTROLES DEL CARRUSEL ===
  nextSlide(): void {
    const total = this.spirits().length;
    if (total <= 1) return;
    this.isActiveHovered.set(false);
    this.activeIndex.update((i) => (i + 1) % total);
  }

  prevSlide(): void {
    const total = this.spirits().length;
    if (total <= 1) return;
    this.isActiveHovered.set(false);
    this.activeIndex.update((i) => (i - 1 + total) % total);
  }

  goToSlide(index: number): void {
    const total = this.spirits().length;
    if (index < 0 || index >= total) return;
    if (index !== this.activeIndex()) {
      this.isActiveHovered.set(false);
      this.activeIndex.set(index);
    }
  }

  /**
   * Calcula la posición visual de cada vitrina en el carrusel circular:
   * 'active' (centrada), 'prev' (parcial izquierda), 'next' (parcial derecha) o 'hidden'
   */
  getSlidePosition(index: number): CarouselSlidePosition {
    const total = this.spirits().length;
    const active = this.activeIndex();
    if (total === 0) return 'hidden';
    if (index === active) return 'active';
    if (total === 2) return 'next';

    const prevIndex = (active - 1 + total) % total;
    const nextIndex = (active + 1) % total;

    if (index === prevIndex) return 'prev';
    if (index === nextIndex) return 'next';
    return 'hidden';
  }

  onSlideMouseEnter(index: number): void {
    if (index === this.activeIndex()) {
      this.isActiveHovered.set(true);
    }
  }

  onSlideMouseLeave(index: number): void {
    if (index === this.activeIndex()) {
      this.isActiveHovered.set(false);
    }
  }

  onSlideClick(index: number, spirit: FeaturedSpirit): void {
    if (index !== this.activeIndex()) {
      this.goToSlide(index);
      return;
    }

    // En dispositivos táctiles sin hover real, el primer toque muestra la info; si ya está abierta, navega
    if (isPlatformBrowser(this.platformId) && window.matchMedia('(hover: none)').matches) {
      if (!this.isActiveHovered()) {
        this.isActiveHovered.set(true);
        return;
      }
    }

    this.router.navigate([this.getSpiritRoute(spirit.name)]);
  }

  onCarouselKeydown(event: KeyboardEvent): void {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      this.nextSlide();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      this.prevSlide();
    }
  }

  onTouchStart(event: TouchEvent): void {
    if (event.changedTouches.length > 0) {
      this.touchStartX = event.changedTouches[0].clientX;
    }
  }

  onTouchEnd(event: TouchEvent): void {
    if (event.changedTouches.length === 0) return;
    const deltaX = event.changedTouches[0].clientX - this.touchStartX;
    if (Math.abs(deltaX) > 45) {
      if (deltaX < 0) {
        this.nextSlide();
      } else {
        this.prevSlide();
      }
    }
  }

  getRomanNumeral(index: number): string {
    const numerals = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
    return numerals[index] ?? String(index + 1);
  }

  /**
   * Obtiene la calificación promedio y número de opiniones de un espirituoso
   */
  getSpiritRating(spirit: FeaturedSpirit): SpiritRatingInfo {
    const sName = (spirit.name || '').toLowerCase();
    const sId = (spirit.id || '').toLowerCase();

    const matched = this.reviews().filter((r) => {
      const slug = (r.product_slug || '').toLowerCase();
      if (sId.includes('legarda') || sName.includes('legarda')) {
        return slug.includes('legarda');
      }
      if (sId.includes('audiencia') || sName.includes('audiencia')) {
        return slug.includes('audiencia') || slug.includes('real');
      }
      if (sId.includes('chillos') || sName.includes('chillos')) {
        return slug.includes('chillos') || slug.includes('valley');
      }
      return slug === sId;
    });

    if (matched.length === 0) {
      if (sId.includes('legarda') || sName.includes('legarda')) return { average: 4.9, count: 4 };
      if (sId.includes('audiencia') || sName.includes('audiencia')) return { average: 4.9, count: 4 };
      return { average: 4.8, count: 3 };
    }

    const sum = matched.reduce((acc, r) => acc + (r.rating || 5), 0);
    return {
      average: Math.round((sum / matched.length) * 10) / 10,
      count: matched.length,
    };
  }

  getSpiritAbv(spirit: FeaturedSpirit): string {
    if (spirit.abv) return spirit.abv;
    return '40% Vol.';
  }

  getSpiritAge(spirit: FeaturedSpirit): string {
    if (spirit.age) return spirit.age;
    const nameLower = (spirit.name || '').toLowerCase();
    if (nameLower.includes('legarda')) return '8 Años Roble';
    if (nameLower.includes('audiencia')) return 'Single Malt';
    if (nameLower.includes('chillos')) return 'Granos Andinos';
    return 'Crianza en Roble';
  }

  getSpiritImage(spirit: FeaturedSpirit): string {
    const img = spirit?.image_url;
    if (img && img.trim().length > 0 && !img.includes('unsplash.com')) {
      return img.trim();
    }
    const nameLower = (spirit?.name || '').toLowerCase();
    if (nameLower.includes('legarda')) {
      return 'https://qgbwjkjgnyaynctlqxvq.supabase.co/storage/v1/object/public/product-images/1785974515924-kfh4xh0x93.jpeg';
    }
    if (nameLower.includes('audiencia') || nameLower.includes('real')) {
      return 'https://qgbwjkjgnyaynctlqxvq.supabase.co/storage/v1/object/public/product-images/1785974549778-45u18oado8b.jpeg';
    }
    if (nameLower.includes('chillos') || nameLower.includes('valley')) {
      return 'https://qgbwjkjgnyaynctlqxvq.supabase.co/storage/v1/object/public/product-images/1785974601243-c91k221iz0g.jpeg';
    }
    return (
      img ||
      'https://qgbwjkjgnyaynctlqxvq.supabase.co/storage/v1/object/public/product-images/1785974515924-kfh4xh0x93.jpeg'
    );
  }

  /**
   * Obtiene la descripción corta enriquecida con tripletas semánticas para AEO
   */
  getShortDescription(spirit: FeaturedSpirit): string {
    if (!spirit) return '';
    if (spirit.short_description && spirit.short_description.trim().length > 0) {
      return spirit.short_description.trim();
    }
    const clean = spirit.description ? spirit.description.trim() : '';
    if (clean.length > 0 && clean.length <= 130) {
      return clean;
    }
    const name = spirit.name || 'Destilado Artesanal';
    const baseSemanticSubject = `${name} es producido artesanalmente a 2500 msnm en los Andes ecuatorianos.`;
    if (!clean) return baseSemanticSubject;

    const truncated = clean.substring(0, 85);
    const lastSpace = truncated.lastIndexOf(' ');
    const shortDesc = lastSpace > 40 ? truncated.substring(0, lastSpace) : truncated;
    return `${baseSemanticSubject} ${shortDesc}...`;
  }

  /**
   * Determina la ruta específica basada en el nombre del licor
   */
  getSpiritRoute(spiritName: string): string {
    if (!spiritName) return '/espiritus';
    const nameLower = spiritName.toLowerCase();

    if (nameLower.includes('legarda')) {
      return '/espiritus/ron-legarda';
    }
    if (nameLower.includes('chillos') || nameLower.includes('valley')) {
      return '/espiritus/whiskey-chillos-valley';
    }
    if (nameLower.includes('audiencia') || nameLower.includes('real')) {
      return '/espiritus/whisky-real-audiencia';
    }
    return '/espiritus';
  }

  /**
   * Transforma URLs de Supabase Storage para solicitar imágenes redimensionadas y optimizadas
   */
  getOptimizedImageUrl(url: string | undefined, width = 500, quality = 85): string {
    if (!url) return '';
    if (url.includes('/storage/v1/object/public/')) {
      const renderUrl = url.replace('/storage/v1/object/public/', '/storage/v1/render/image/public/');
      return `${renderUrl}?width=${width}&quality=${quality}&resize=contain`;
    }
    return url;
  }

  onImageError(event: Event, spiritName?: string) {
    const target = event.target as HTMLImageElement;
    if (target.getAttribute('data-failed')) {
      return;
    }
    target.setAttribute('data-failed', 'true');
    target.onerror = null;

    const nameLower = (spiritName || '').toLowerCase();
    if (nameLower.includes('legarda')) {
      target.src = 'https://qgbwjkjgnyaynctlqxvq.supabase.co/storage/v1/object/public/views/RonEcommerce.jpeg';
    } else if (nameLower.includes('audiencia')) {
      target.src = 'https://qgbwjkjgnyaynctlqxvq.supabase.co/storage/v1/object/public/views/whiskyEcommerce.jpeg';
    } else if (nameLower.includes('chillos') || nameLower.includes('valley')) {
      target.src =
        'https://qgbwjkjgnyaynctlqxvq.supabase.co/storage/v1/object/public/espiritus/whiskey-60-ecommerce.jpeg';
    } else {
      target.src = 'https://images.unsplash.com/photo-1527281400683-1aae777175f8?q=80&w=800&auto=format&fit=crop';
    }
  }
}
