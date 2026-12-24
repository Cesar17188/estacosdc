import { Component } from '@angular/core';

export interface SnowParticle {
  id: number;
  left: string;
  size: string;
  duration: string;
  delay: string;
  opacity: number;
  isGold: boolean;
}

export interface FairyLight {
  id: number;
  left: string;
  top: string;
  color: 'gold' | 'amber' | 'crimson' | 'emerald';
  delay: string;
}

@Component({
  selector: 'app-christmas-ornaments',
  standalone: true,
  imports: [],
  templateUrl: './christmas-ornaments.html',
  styleUrl: './christmas-ornaments.scss',
})
export class ChristmasOrnaments {
  // Partículas sutiles de nieve y destellos dorados (100% deterministas para SSR)
  readonly snowParticles: SnowParticle[] = [
    { id: 1, left: '4%', size: '4px', duration: '16s', delay: '0s', opacity: 0.32, isGold: false },
    { id: 2, left: '11%', size: '3px', duration: '21s', delay: '-4s', opacity: 0.28, isGold: true },
    { id: 3, left: '18%', size: '5px', duration: '18s', delay: '-9s', opacity: 0.25, isGold: false },
    { id: 4, left: '26%', size: '3px', duration: '23s', delay: '-2s', opacity: 0.34, isGold: true },
    { id: 5, left: '34%', size: '4px', duration: '19s', delay: '-12s', opacity: 0.22, isGold: false },
    { id: 6, left: '42%', size: '3px', duration: '17s', delay: '-6s', opacity: 0.3, isGold: true },
    { id: 7, left: '51%', size: '5px', duration: '22s', delay: '-14s', opacity: 0.24, isGold: false },
    { id: 8, left: '59%', size: '3px', duration: '18s', delay: '-3s', opacity: 0.32, isGold: true },
    { id: 9, left: '67%', size: '4px', duration: '20s', delay: '-10s', opacity: 0.26, isGold: false },
    { id: 10, left: '75%', size: '3px', duration: '24s', delay: '-7s', opacity: 0.35, isGold: true },
    { id: 11, left: '83%', size: '5px', duration: '17s', delay: '-15s', opacity: 0.24, isGold: false },
    { id: 12, left: '91%', size: '3px', duration: '21s', delay: '-5s', opacity: 0.3, isGold: true },
    { id: 13, left: '96%', size: '4px', duration: '19s', delay: '-11s', opacity: 0.26, isGold: false },
    { id: 14, left: '47%', size: '4px', duration: '25s', delay: '-1s', opacity: 0.22, isGold: false },
    { id: 15, left: '22%', size: '3px', duration: '20s', delay: '-13s', opacity: 0.28, isGold: true },
    { id: 16, left: '79%', size: '4px', duration: '22s', delay: '-8s', opacity: 0.25, isGold: false },
  ];

  // Luces cálidas de guirnalda bajo la cabecera
  readonly fairyLights: FairyLight[] = [
    { id: 1, left: '6%', top: '12px', color: 'gold', delay: '0s' },
    { id: 2, left: '14%', top: '19px', color: 'crimson', delay: '0.6s' },
    { id: 3, left: '23%', top: '13px', color: 'amber', delay: '1.2s' },
    { id: 4, left: '33%', top: '20px', color: 'emerald', delay: '0.3s' },
    { id: 5, left: '43%', top: '14px', color: 'gold', delay: '1.5s' },
    { id: 6, left: '53%', top: '19px', color: 'crimson', delay: '0.9s' },
    { id: 7, left: '63%', top: '13px', color: 'amber', delay: '1.8s' },
    { id: 8, left: '73%', top: '20px', color: 'emerald', delay: '0.4s' },
    { id: 9, left: '83%', top: '14px', color: 'gold', delay: '1.1s' },
    { id: 10, left: '93%', top: '18px', color: 'crimson', delay: '0.7s' },
  ];
}
