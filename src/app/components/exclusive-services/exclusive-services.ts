import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AnalyticsService } from '../../services/analytics';

export interface SemanticTripletItem {
  subject: string;
  predicate: string;
  object: string;
}

export interface SpiritCaseOption {
  id: string;
  name: string;
  category: string;
  packSize: string;
  tastingNotes: string;
}

@Component({
  selector: 'app-exclusive-services',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './exclusive-services.html',
  styleUrl: './exclusive-services.scss',
})
export class ExclusiveServices {
  private readonly analytics = inject(AnalyticsService);
  private readonly whatsappNumber = '593998581721';

  // Estado reactivo para la modalidad de cata (por defecto: 'destileria')
  readonly selectedTastingLocation = signal<'destileria' | 'externo'>('destileria');

  // Imagen de fondo dinámica según la modalidad seleccionada
  readonly selectedTastingBgImage = computed(() => {
    if (this.selectedTastingLocation() === 'destileria') {
      return 'https://qgbwjkjgnyaynctlqxvq.supabase.co/storage/v1/object/public/views/cataMaestro.jpeg';
    }
    return 'https://qgbwjkjgnyaynctlqxvq.supabase.co/storage/v1/object/public/views/CataFueraDestilria.jpg';
  });

  // Descripción corta dinámica según la modalidad seleccionada
  readonly selectedTastingDescription = computed(() => {
    if (this.selectedTastingLocation() === 'destileria') {
      return 'Recorrido y degustación guiada entre alambiques de cobre y sala de barricas a 2500 msnm, acompañada de maridaje sensorial en nuestra cava.';
    }
    return 'Trasladamos a nuestros Ronmeliers y Whisky Ambassadors, destilados, cristalería y maridaje de autor a tu evento privado, hotel o empresa.';
  });

  // Licores disponibles en formato de caja de 6 botellas (Contenedor 2)
  readonly spiritCases: SpiritCaseOption[] = [
    {
      id: 'ron-legarda',
      name: 'Ron Legarda',
      category: 'Ron Añejo de Altura',
      packSize: 'Caja x 6 Botellas',
      tastingNotes:
        'Notas de cata: Miel de caña, vainilla andina, frutos secos y roble americano ex-bourbon con final cálido y ahumado.',
    },
    {
      id: 'ron-santa-cruz',
      name: 'Ron Santa Cruz',
      category: 'Ron Artesanal Andino',
      packSize: 'Caja x 6 Botellas',
      tastingNotes:
        'Notas de cata: Melaza fresca, cacao fino de aroma, caramelo tostado y especias dulces con entrada sedosa en boca.',
    },
    {
      id: 'whisky-1534',
      name: 'Whisky 1534',
      category: 'Whisky de Altura',
      packSize: 'Caja x 6 Botellas',
      tastingNotes:
        'Notas de cata: Malta tostada, miel de páramo, fruta madura y toques especiados de crianza andina en barrica de roble.',
    },
    {
      id: 'whisky-real-audiencia',
      name: 'Whisky Real Audiencia',
      category: 'Single Malt Andino',
      packSize: 'Caja x 6 Botellas',
      tastingNotes:
        'Notas de cata: Cebada malteada pura, notas florales de altura, humo sutil, nuez moscada y roble tostado.',
    },
    {
      id: 'whiskey-chillos-valley-grain',
      name: 'Whiskey Chillos Valley Grain',
      category: 'Whiskey de Granos Andinos',
      packSize: 'Caja x 6 Botellas',
      tastingNotes:
        'Notas de cata: Maíz andino dulce, caramelo quemado, mantequilla de almendras y fondo cálido de roble oscuro.',
    },
  ];

  // Licor seleccionado para cotizar caja de 6 botellas ('ron-legarda' por defecto)
  readonly selectedSpiritCase = signal<string>('ron-legarda');

  // Notas de cata cortas del licor seleccionado
  readonly selectedSpiritTastingNotes = computed(() => {
    const selected = this.spiritCases.find((s) => s.id === this.selectedSpiritCase());
    return selected ? selected.tastingNotes : this.spiritCases[0].tastingNotes;
  });

  // Tripletas semánticas estructuradas para el Contenedor 1 (Eventos de Cata)
  readonly tastingTriplets: SemanticTripletItem[] = [
    {
      subject: 'Ronmeliers y Whisky Ambassadors',
      predicate: 'dirigen',
      object: 'Eventos de Cata Especializada con Rones y Whiskys de Estancos',
    },
    {
      subject: 'Catas Especializadas en Destilería y Fuera de la Destilería',
      predicate: 'incluyen',
      object: 'Maridajes Dedicados para una Experiencia Sensorial Única',
    },
  ];

  // Tripletas semánticas estructuradas para el Contenedor 2 (Cajas de 6 Botellas)
  readonly casesTriplets: SemanticTripletItem[] = [
    {
      subject: 'Estancos Distilling Company',
      predicate: 'comercializa cajas de 6 botellas de',
      object: 'Ron Legarda, Ron Santa Cruz, Whisky 1534, Whisky Real Audiencia y Whiskey Chillos Valley Grain',
    },
    {
      subject: 'Adquisición de Cajas de 6 Botellas',
      predicate: 'brinda',
      object: 'Abastecimiento Directo de Destilería para Eventos y Coleccionistas',
    },
  ];

  // URL dinámica de WhatsApp para el Contenedor 1 (Cotización de Eventos de Cata)
  readonly tastingWhatsappUrl = computed(() => {
    const modeText =
      this.selectedTastingLocation() === 'destileria'
        ? 'en las instalaciones de la destilería'
        : 'fuera de la destilería (evento privado / corporativo)';

    const message = `Buen día Estancos Distilling Company, deseo solicitar información y cotizar un evento de cata especializada guiado por Maestros Destiladores y Whisky Ambassadors (${modeText}), con sus Rones y Whiskys acompañados de maridaje sensorial.`;
    return `https://wa.me/${this.whatsappNumber}?text=${encodeURIComponent(message)}`;
  });

  // URL dinámica de WhatsApp para el Contenedor 2 (Adquisición de Cajas de 6 Botellas)
  readonly casesWhatsappUrl = computed(() => {
    const selected = this.selectedSpiritCase();
    const spiritObj = this.spiritCases.find((s) => s.id === selected) ?? this.spiritCases[0];
    const spiritLabel = `${spiritObj.name} (Caja de 6 botellas)`;

    const message = `Buen día Estancos Distilling Company, deseo solicitar información y cotización para adquirir ${spiritLabel}.`;
    return `https://wa.me/${this.whatsappNumber}?text=${encodeURIComponent(message)}`;
  });

  selectTastingLocation(location: 'destileria' | 'externo'): void {
    this.selectedTastingLocation.set(location);
  }

  selectSpiritCase(spiritId: string): void {
    this.selectedSpiritCase.set(spiritId);
  }

  onTastingWhatsappClick(): void {
    this.analytics.trackWhatsAppClick('home_catas', this.selectedTastingLocation());
  }

  onCasesWhatsappClick(): void {
    this.analytics.trackWhatsAppClick('home_cajas_6', this.selectedSpiritCase());
  }
}
