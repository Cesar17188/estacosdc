import { describe, beforeEach, it, expect } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ExclusiveServices } from './exclusive-services';

describe('ExclusiveServices', () => {
  let component: ExclusiveServices;
  let fixture: ComponentFixture<ExclusiveServices>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ExclusiveServices],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(ExclusiveServices);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create with "destileria" and "ron-legarda" as defaults and expose 5 spirits', () => {
    expect(component).toBeTruthy();
    expect(component.selectedTastingLocation()).toBe('destileria');
    expect(component.selectedTastingBgImage()).toContain('cataMaestro.jpeg');
    expect(component.selectedTastingDescription()).toContain('alambiques de cobre');
    expect(component.selectedSpiritCase()).toBe('ron-legarda');
    expect(component.selectedSpiritTastingNotes()).toContain('Miel de caña');
    expect(component.spiritCases.length).toBe(5);
  });

  it('should update short descriptions and WhatsApp URLs reactively when selecting modality or spirit case', () => {
    component.selectTastingLocation('externo');
    expect(component.selectedTastingBgImage()).toContain('CataFueraDestilria.jpg');
    expect(component.selectedTastingDescription()).toContain('evento privado, hotel o empresa');
    expect(component.tastingWhatsappUrl()).toContain('fuera%20de%20la%20destiler%C3%ADa');

    component.selectSpiritCase('whisky-1534');
    expect(component.selectedSpiritTastingNotes()).toContain('Malta tostada');
    expect(component.casesWhatsappUrl()).toContain('Whisky%201534');
  });
});
