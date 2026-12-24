import { DecimalPipe } from '@angular/common';
import { Component, booleanAttribute, computed, input } from '@angular/core';
import { COULEURS, reperes } from './couleurs';

export interface Serie {
  nom: string;
  couleur: keyof typeof COULEURS;
}

export interface Groupe {
  nom: string;
  /** Une valeur par série, dans le même ordre */
  valeurs: number[];
}

/** Compare des groupes : barres côte à côte, ou empilées quand les parties font un total. */
@Component({
  imports: [DecimalPipe],
  selector: 'app-barres',
  template: `
    <ul class="legende">
      @for (serie of series(); track serie.nom) {
        <li><i [style.background]="couleurs[serie.couleur]"></i>{{ serie.nom }}</li>
      }
    </ul>

    <div class="graphique">
      <div class="axe-y" aria-hidden="true">
        @for (repere of graduations(); track repere) {
          <span [style.bottom.%]="hauteur(repere)">{{ repere | number: '1.0-1' }}</span>
        }
      </div>
      <div class="zone">
        @for (repere of graduations(); track repere) {
          <span class="ligne" [style.bottom.%]="hauteur(repere)"></span>
        }
        @for (groupe of groupes(); track groupe.nom) {
          <div class="groupe" tabindex="0" role="img" [attr.aria-label]="lire(groupe)">
            <div class="barres" [class.empile]="empile()">
              @for (serie of series(); track serie.nom; let i = $index) {
                @if (groupe.valeurs[i] > 0) {
                  <span
                    [style.height.%]="hauteur(groupe.valeurs[i])"
                    [style.background]="couleurs[serie.couleur]"
                  ></span>
                }
              }
            </div>
            <span class="nom">{{ groupe.nom }}</span>
            <div class="bulle" aria-hidden="true">
              <b>{{ groupe.nom }}</b>
              @for (serie of series(); track serie.nom; let i = $index) {
                <span>
                  <i [style.background]="couleurs[serie.couleur]"></i>
                  <strong>{{ groupe.valeurs[i] | number: '1.0-2' }} {{ unite() }}</strong>
                  {{ serie.nom }}
                </span>
              }
            </div>
          </div>
        }
        @if (rien()) {
          <span class="rien">Aucune donnée.</span>
        }
      </div>
    </div>
  `,
  styles: `
    :host {
      display: block;
      margin-top: 1rem;
      color: var(--gris);
      font-size: 0.9rem;
    }

    .legende {
      display: flex;
      flex-wrap: wrap;
      gap: 0.25rem 1.25rem;
      margin: 0 0 1.25rem;
      padding: 0;
      list-style: none;

      li {
        display: flex;
        align-items: center;
        gap: 0.45rem;
      }
    }

    i {
      flex: none;
      width: 0.75rem;
      height: 0.75rem;
      border-radius: 3px;
    }

    .graphique {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr);
      gap: 0.75rem;
      padding-bottom: 1.75rem;
    }

    .axe-y {
      position: relative;
      min-width: 2.4rem;

      span {
        position: absolute;
        right: 0;
        line-height: 1;
        transform: translateY(45%);
        font-variant-numeric: tabular-nums;
      }
    }

    .zone {
      position: relative;
      display: flex;
      justify-content: space-around;
      height: 14rem;
    }

    .ligne {
      position: absolute;
      inset-inline: 0;
      height: 1px;
      background: var(--trait);
    }

    .rien {
      position: absolute;
      inset: 0;
      display: grid;
      place-items: center;
      pointer-events: none;
    }

    .groupe {
      position: relative;
      flex: 1;
      min-width: 0;
      border-radius: 4px;
      transition: background 0.3s;

      &:hover,
      &:focus-visible {
        background: rgb(17 24 39 / 4%);
      }

      &:focus-visible {
        outline: 2px solid var(--bordure);
      }

      &:hover .bulle,
      &:focus-visible .bulle {
        opacity: 1;
      }

      // Aux deux bouts, la bulle reste dans la carte
      &:nth-last-child(-n + 2) .bulle {
        right: 0;
        left: auto;
        transform: none;
      }
    }

    .barres {
      display: flex;
      align-items: flex-end;
      justify-content: center;
      gap: 2px;
      height: 100%;

      span {
        flex: 0 1 1.5rem;
        border-radius: 4px 4px 0 0;
        transform-origin: bottom;
        animation: pousser 0.6s ease-out;
      }

      &.empile {
        flex-direction: column-reverse;
        align-items: center;
        justify-content: flex-start;
        gap: 0;

        span {
          flex: none;
          width: min(1.7rem, 70%);
          border-top: 2px solid var(--blanc);
          border-radius: 0;
        }

        span:last-child {
          border-top: 0;
          border-radius: 4px 4px 0 0;
        }
      }
    }

    @keyframes pousser {
      from {
        transform: scaleY(0);
      }
    }

    .nom {
      position: absolute;
      top: calc(100% + 0.5rem);
      left: 50%;
      overflow: hidden;
      max-width: 100%;
      color: var(--noir);
      font-weight: 600;
      text-overflow: ellipsis;
      transform: translateX(-50%);
      white-space: nowrap;
    }

    .bulle {
      position: absolute;
      z-index: 1;
      bottom: 55%;
      left: 50%;
      display: grid;
      gap: 0.2rem;
      padding: 0.5rem 0.8rem;
      border: 1px solid var(--trait);
      border-radius: var(--rayon);
      background: var(--blanc);
      box-shadow: 0 0.5rem 1.5rem rgb(17 24 39 / 12%);
      opacity: 0;
      pointer-events: none;
      transform: translateX(-50%);
      transition: opacity 0.2s;
      white-space: nowrap;

      b,
      strong {
        color: var(--noir);
      }

      span {
        display: flex;
        align-items: center;
        gap: 0.4rem;
      }
    }
  `,
})
export class Barres {
  readonly groupes = input.required<Groupe[]>();
  readonly series = input.required<Serie[]>();
  readonly empile = input(false, { transform: booleanAttribute });
  readonly unite = input('');

  protected readonly couleurs = COULEURS;
  protected readonly rien = computed(() =>
    this.groupes().every(({ valeurs }) => valeurs.every((v) => !v)),
  );
  protected readonly graduations = computed(() =>
    reperes(
      Math.max(
        0,
        ...this.groupes().map(({ valeurs }) =>
          this.empile() ? valeurs.reduce((t, v) => t + v, 0) : Math.max(...valeurs),
        ),
      ),
    ),
  );

  protected hauteur(valeur: number): number {
    return (valeur / this.graduations().at(-1)!) * 100;
  }

  protected lire(groupe: Groupe): string {
    const valeurs = this.series().map((s, i) => `${s.nom} ${groupe.valeurs[i]} ${this.unite()}`);
    return `${groupe.nom} : ${valeurs.join(', ')}`;
  }
}
