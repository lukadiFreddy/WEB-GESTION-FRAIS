import { DecimalPipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { COULEURS } from './couleurs';

export interface Part {
  nom: string;
  valeur: number;
  couleur: keyof typeof COULEURS;
}

/** Répartition d'un total, avec la valeur et le pourcentage de chaque partie. */
@Component({
  imports: [DecimalPipe],
  selector: 'app-anneau',
  template: `
    <div class="cercle">
      <svg viewBox="0 0 42 42" aria-hidden="true">
        <circle class="fond" cx="21" cy="21" r="16" pathLength="100" />
        @for (arc of arcs(); track arc.nom) {
          <circle
            cx="21"
            cy="21"
            r="16"
            pathLength="100"
            [attr.stroke]="couleurs[arc.couleur]"
            [attr.stroke-dasharray]="arc.longueur + ' 100'"
            [attr.stroke-dashoffset]="-arc.debut"
          />
        }
      </svg>
      <span>
        <strong>{{ total() | number: '1.0-0' }}</strong>
        {{ unite() }}
      </span>
    </div>

    <ul>
      @for (part of parts(); track part.nom) {
        <li>
          <i [style.background]="couleurs[part.couleur]"></i>
          <span>{{ part.nom }}</span>
          <strong>{{ part.valeur | number: '1.0-2' }}</strong>
          <small>{{ (total() ? (part.valeur / total()) * 100 : 0) | number: '1.0-0' }} %</small>
        </li>
      }
    </ul>
  `,
  styles: `
    :host {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      gap: 1.25rem 2rem;
      margin-top: 1.25rem;
    }

    .cercle {
      position: relative;
      flex: none;
      width: 12rem;

      > span {
        position: absolute;
        inset: 0;
        display: grid;
        place-content: center;
        color: var(--gris);
        font-size: 0.9rem;
        line-height: 1.2;
        text-align: center;
      }

      strong {
        display: block;
        color: var(--noir);
        font-size: 1.9rem;
        font-weight: 800;
      }
    }

    svg {
      display: block;
      transform: rotate(-90deg);
    }

    circle {
      fill: none;
      stroke-width: 5;
    }

    .fond {
      stroke: var(--trait);
    }

    ul {
      flex: 1 1 13rem;
      margin: 0;
      padding: 0;
      list-style: none;
    }

    li {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr) auto 3rem;
      align-items: center;
      gap: 0.6rem;
      padding: 0.55rem 0;

      & + li {
        border-top: 1px solid var(--trait);
      }
    }

    li strong,
    li small {
      font-variant-numeric: tabular-nums;
      text-align: right;
    }

    small {
      color: var(--gris);
    }

    i {
      width: 0.75rem;
      height: 0.75rem;
      border-radius: 3px;
    }
  `,
})
export class Anneau {
  readonly parts = input.required<Part[]>();
  readonly unite = input('');

  protected readonly couleurs = COULEURS;
  protected readonly total = computed(() => this.parts().reduce((t, p) => t + p.valeur, 0));

  /** Chaque arc commence où le précédent finit, avec un petit espace blanc entre deux. */
  protected readonly arcs = computed(() => {
    const presentes = this.parts().filter((p) => p.valeur > 0);
    const espace = presentes.length > 1 ? 1 : 0;
    let debut = 0;
    return presentes.map((p) => {
      const longueur = (p.valeur / this.total()) * 100;
      const arc = { ...p, debut, longueur: Math.max(0.5, longueur - espace) };
      debut += longueur;
      return arc;
    });
  });
}
