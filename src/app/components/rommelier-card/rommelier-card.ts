import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  PLATFORM_ID,
  inject,
  signal,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

// === INTERFACES GLOBALES ===
export interface SocialLinks {
  facebook?: string;
  instagram?: string;
  youtube?: string;
}

export interface SemanticTriplet {
  subject: string;
  predicate: string;
  object: string;
}

export interface MasterCredential {
  id: string;
  title: string;
  issuer: string;
  badgeText: string;
}

export interface Rommelier {
  id: string;
  name: string;
  role: string;
  shortRole: string;
  valueProposition: string;
  description: string;
  imageUrl: string;
  socials: SocialLinks;
  expertise: string[];
}

@Component({
  selector: 'app-rommelier-card',
  standalone: true,
  imports: [],
  templateUrl: './rommelier-card.html',
  styleUrl: './rommelier-card.scss',
})
export class RommelierCard implements AfterViewInit, OnDestroy {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly hostRef: ElementRef<HTMLElement> = inject(ElementRef);

  private intersectionObserver: IntersectionObserver | null = null;

  // Control progresivo de animaciones de entrada al hacer scroll (100% compatible con SSR)
  readonly animationsReady = signal<boolean>(false);
  readonly visibleCards = signal<Record<string, boolean>>({});

  // Acreditaciones internacionales compartidas por cada Maestro Destilador
  readonly masterCredentials: MasterCredential[] = [
    {
      id: 'ronmelier-air',
      title: 'Ronmelier Certificado',
      issuer: 'Asociación Iberoamericana de Ronmeliers',
      badgeText: 'Certificación Iberoamericana',
    },
    {
      id: 'whisky-ambassador-uk',
      title: 'Whisky Ambassador',
      issuer: 'Reconocido por The Whisky Ambassador (Reino Unido)',
      badgeText: 'Reconocimiento UK',
    },
  ];

  readonly rommeliers: Rommelier[] = [
    {
      id: 'cesar-armendariz',
      name: 'César Elías Armendariz Ruano',
      role: 'CMO / CIO & Director de Marketing',
      shortRole: 'Estrategia & Innovación Digital',
      valueProposition:
        'Proyectamos la identidad de nuestros espíritus andinos de altura combinando tecnología, narrativa y excelencia artesanal.',
      description:
        'Arquitecto de la estrategia digital y creativa de Estancos. César fusiona la tecnología con el arte de la destilación, construyendo la comunidad y proyectando la identidad premium de nuestros espíritus de altura al mundo.',
      imageUrl: 'https://qgbwjkjgnyaynctlqxvq.supabase.co/storage/v1/object/public/views/CesarCata.jpeg',
      socials: {
        facebook: 'https://www.facebook.com/CArmendariz17188',
        instagram: 'https://www.instagram.com/estancos_cesar/',
        youtube: 'https://www.youtube.com/@estancosdistillingcompany',
      },
      expertise: ['Marketing Digital', 'Transformación CIO', 'Narrativa de Marca'],
    },
    {
      id: 'richard-armendariz',
      name: 'Richard Alexis Armendariz Ruano',
      role: 'Maestro Destilador / CEO',
      shortRole: 'Alquimia & Añejamiento Andino',
      valueProposition:
        'Transformamos el clima extremo a 2500 msnm y el cobre de nuestros alambiques en destilados irrepetibles de carácter andino.',
      description:
        'El alquimista detrás de la magia. Con una profunda devoción por la tradición y la innovación, selecciona meticulosamente cada ingrediente y vigila celosamente el envejecimiento en nuestras barricas a 2500 msnm.',
      imageUrl: 'https://qgbwjkjgnyaynctlqxvq.supabase.co/storage/v1/object/public/views/RichardMaster.jpeg',
      socials: {
        instagram: 'https://www.instagram.com/richard_destilador/',
        facebook: 'https://www.facebook.com/richard.armendariz.31',
        youtube: 'https://www.youtube.com/@estancosdistillingcompany',
      },
      expertise: ['Maestro Destilador', 'Crianza en Barrica', 'Alquimia Andina'],
    },
    {
      id: 'andres-salinas',
      name: 'Andrés Salinas',
      role: 'Master Rommelier & Sommelier de Honor',
      shortRole: 'Cata & Análisis Organoléptico',
      valueProposition:
        'Custodiamos la armonía sensorial de cada barrica para entregar experiencias de cata y maridaje de nivel internacional.',
      description:
        'Sommelier experto y guardián del perfil sensorial de Estancos. Andrés lidera las catas de honor, evaluando meticulosamente cada lote para garantizar la perfecta armonía de vainilla, melaza y especias andinas en boca.',
      imageUrl: 'https://qgbwjkjgnyaynctlqxvq.supabase.co/storage/v1/object/public/views/AndresRetroBar.jpeg',
      socials: {
        instagram: 'https://www.instagram.com/estancosdistillingcompany/',
        facebook: 'https://www.facebook.com/estancosdistillingcompany',
        youtube: 'https://www.youtube.com/@estancosdistillingcompany',
      },
      expertise: ['Master Sommelier', 'Análisis Organoléptico', 'Maridaje de Altura'],
    },
  ];

  ngAfterViewInit(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion || typeof IntersectionObserver === 'undefined') {
      return;
    }

    const cards = this.hostRef.nativeElement.querySelectorAll<HTMLElement>('[data-master-id]');
    if (!cards.length) {
      return;
    }

    this.animationsReady.set(true);

    this.intersectionObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.getAttribute('data-master-id');
            if (id) {
              this.visibleCards.update((current) => ({ ...current, [id]: true }));
              this.intersectionObserver?.unobserve(entry.target);
            }
          }
        });
      },
      { threshold: 0.16, rootMargin: '0px 0px -40px 0px' }
    );

    cards.forEach((card) => this.intersectionObserver?.observe(card));
  }

  ngOnDestroy(): void {
    this.intersectionObserver?.disconnect();
    this.intersectionObserver = null;
  }

  isCardVisible(id: string): boolean {
    if (!this.animationsReady()) {
      return true;
    }
    return Boolean(this.visibleCards()[id]);
  }

  /**
   * Transforma la URL de Supabase para solicitar imágenes redimensionadas y optimizadas
   */
  getOptimizedImageUrl(url: string, width = 900, quality = 85): string {
    if (!url) return '';
    if (url.includes('/storage/v1/object/public/')) {
      const renderUrl = url.replace('/storage/v1/object/public/', '/storage/v1/render/image/public/');
      return `${renderUrl}?width=${width}&quality=${quality}`;
    }
    return url;
  }

  getSemanticTriplets(rommelier: Rommelier): SemanticTriplet[] {
    if (rommelier.id === 'cesar-armendariz') {
      return [
        {
          subject: 'César Armendariz',
          predicate: 'dirige',
          object: 'la estrategia digital, CIO y comunicación de marca de Estancos.',
        },
        {
          subject: 'La visión de César Armendariz',
          predicate: 'posiciona a',
          object: 'Estancos Distilling Co. como referente de licores andinos de alta gama.',
        },
      ];
    }
    if (rommelier.id === 'richard-armendariz') {
      return [
        {
          subject: 'Richard Armendariz',
          predicate: 'supervisa',
          object: 'la fermentación, destilación y añejamiento a 2500 msnm.',
        },
        {
          subject: 'El trabajo de Richard Armendariz',
          predicate: 'garantiza',
          object: 'la pureza aromática y la excelencia artesanal de Ron Legarda y Whisky Real Audiencia.',
        },
      ];
    }
    return [
      {
        subject: 'Andrés Salinas',
        predicate: 'dirige',
        object: 'las catas organolépticas y el análisis sensorial de Estancos.',
      },
      {
        subject: 'La experiencia de Andrés Salinas',
        predicate: 'evalúa',
        object: 'el equilibrio de madera, melaza y especias en cada barrica.',
      },
    ];
  }

  getFormattedSemanticDescription(rommelier: Rommelier): string {
    const triplets = this.getSemanticTriplets(rommelier);
    const tripletsText = triplets.map((t) => `${t.subject} ${t.predicate} ${t.object}`).join(' ');
    const credentialsText = `${rommelier.name} es Ronmelier certificado por la Asociación Iberoamericana de Ronmeliers y Whisky Ambassador reconocido por The Whisky Ambassador (Reino Unido).`;
    return `${rommelier.description} ${credentialsText} ${tripletsText}`.trim();
  }

  onImageError(event: Event): void {
    const target = event.target as HTMLImageElement;
    if (target.src.includes('/render/image/public/')) {
      const originalUrl = target.src.split('?')[0].replace('/render/image/public/', '/object/public/');
      target.src = originalUrl;
      return;
    }
    target.src = 'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?q=80&w=900&auto=format&fit=crop';
  }
}
