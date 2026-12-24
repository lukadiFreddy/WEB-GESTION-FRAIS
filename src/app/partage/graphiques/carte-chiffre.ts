import { DecimalPipe } from '@angular/common';
import { Component, input } from '@angular/core';
import { Icone, NomIcone } from '../icone/icone';
import { COULEURS } from './couleurs';

/** Un chiffre important, avec son icône et une courte explication. */
@Component({
  imports: [DecimalPipe, Icone],
  selector: 'app-carte-chiffre',
  template: `
    <div class="haut">
      <span class="titre">{{ titre() }}</span>
      <span class="icone" [style.--teinte]="couleurs[couleur()]"
        ><app-icone [nom]="icone()"
      /></span>
    </div>
    <strong>
      {{ valeur() | number: '1.0-2' }}
      @if (unite()) {
        <span class="unite">{{ unite() }}</span>
      }
    </strong>
    <small>{{ detail() }}</small>
  `,
  styles: `
    :host {
      display: block;
      padding: 1.25rem;
      border: 1px solid var(--trait);
      border-radius: var(--rayon);
      background: var(--blanc);
      box-shadow: var(--ombre);
    }

    .haut {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
    }

    .titre {
      color: var(--gris);
      font-size: 0.85rem;
      font-weight: 700;
      letter-spacing: 0.04em;
      text-transform: uppercase;
    }

    .icone {
      display: grid;
      place-items: center;
      width: 2.5rem;
      height: 2.5rem;
      border-radius: var(--rayon);
      background: color-mix(in srgb, var(--teinte) 12%, white);
      color: var(--teinte);
    }

    strong {
      display: block;
      margin: 0.5rem 0 0.15rem;
      font-size: 2.15rem;
      font-weight: 800;
      letter-spacing: -0.02em;
      line-height: 1.15;
      white-space: nowrap;
    }

    .unite {
      color: var(--gris);
      font-size: 0.65em;
      font-weight: 700;
    }

    small {
      color: var(--gris);
      font-size: 0.95rem;
    }
  `,
})
export class CarteChiffre {
  readonly titre = input.required<string>();
  readonly valeur = input.required<number>();
  readonly icone = input.required<NomIcone>();
  readonly unite = input('');
  readonly detail = input('');
  readonly couleur = input<keyof typeof COULEURS>('vert');
  protected readonly couleurs = COULEURS;
}
