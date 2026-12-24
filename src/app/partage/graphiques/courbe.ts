import { DecimalPipe } from '@angular/common';
import { Component, computed, input, signal } from '@angular/core';
import { COULEURS, reperes } from './couleurs';

export interface PointCourbe {
  date: string; // 2026-12-24
  valeur: number;
}

/** Évolution dans le temps. Le point le plus proche de la souris affiche sa valeur. */
@Component({
  imports: [DecimalPipe],
  selector: 'app-courbe',
  template: `
    <div class="axe-y" aria-hidden="true">
      @for (repere of graduations(); track repere) {
        <span [style.bottom.%]="hauteur(repere)">{{ repere | number: '1.0-1' }}</span>
      }
    </div>

    <div
      class="zone"
      tabindex="0"
      role="group"
      [attr.aria-label]="titre() + '. Flèches gauche et droite pour lire les valeurs.'"
      (pointermove)="viser($event)"
      (pointerdown)="viser($event)"
      (pointerleave)="actif.set(null)"
      (blur)="actif.set(null)"
      (keydown.arrowleft)="deplacer(-1, $event)"
      (keydown.arrowright)="deplacer(1, $event)"
    >
      @for (repere of graduations(); track repere) {
        <span class="ligne" [style.bottom.%]="hauteur(repere)"></span>
      }

      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <polygon [attr.points]="surface()" [attr.fill]="teinte()" opacity="0.12" />
        <polyline [attr.points]="trace()" [attr.stroke]="teinte()" />
      </svg>

      @if (visible(); as v) {
        <span class="repere" [style.left.%]="v.x"></span>
        <span
          class="point"
          [style.left.%]="v.x"
          [style.bottom.%]="v.y"
          [style.background]="teinte()"
        >
        </span>
        <span
          class="bulle"
          role="status"
          [class.a-gauche]="v.x > 60"
          [style.left.%]="v.x"
          [style.bottom.%]="v.y > 65 ? 45 : v.y"
        >
          <strong>{{ v.valeur | number: '1.0-2' }} {{ unite() }}</strong>
          {{ v.nom }}
        </span>
      } @else if (rien()) {
        <span class="rien">Aucune donnée sur cette période.</span>
      }
    </div>

    <div class="axe-x" aria-hidden="true">
      @for (point of affiches(); track point.nom) {
        <span [style.left.%]="point.x">{{ point.court }}</span>
      }
    </div>
  `,
  styles: `
    :host {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr);
      gap: 0.6rem 0.75rem;
      margin-top: 1.5rem;
      color: var(--gris);
      font-size: 0.9rem;
    }

    .axe-y {
      position: relative;
      min-width: 3.2rem;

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
      height: 15rem;
      border-radius: 4px;
      touch-action: pan-y;

      &:focus-visible {
        outline: 2px solid var(--bordure);
        outline-offset: 4px;
      }
    }

    .ligne {
      position: absolute;
      inset-inline: 0;
      height: 1px;
      background: var(--trait);
    }

    svg {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      overflow: visible;
    }

    polyline {
      fill: none;
      stroke-width: 2.5;
      stroke-linejoin: round;
      stroke-linecap: round;
      vector-effect: non-scaling-stroke;
    }

    .rien {
      position: absolute;
      inset: 0;
      display: grid;
      place-items: center;
      text-align: center;
    }

    .repere {
      position: absolute;
      inset-block: 0;
      width: 1px;
      background: var(--bordure);
    }

    .point {
      position: absolute;
      width: 12px;
      height: 12px;
      border: 2px solid var(--blanc);
      border-radius: 50%;
      transform: translate(-50%, 50%);
    }

    .bulle {
      position: absolute;
      z-index: 1;
      margin: 0 0 0.75rem 0.75rem;
      padding: 0.5rem 0.8rem;
      border: 1px solid var(--trait);
      border-radius: var(--rayon);
      background: var(--blanc);
      box-shadow: 0 0.5rem 1.5rem rgb(17 24 39 / 12%);
      line-height: 1.3;
      pointer-events: none;
      white-space: nowrap;

      &.a-gauche {
        margin: 0 0.75rem 0.75rem 0;
        transform: translateX(-100%) translateX(-0.75rem);
      }

      strong {
        display: block;
        color: var(--noir);
        font-size: 1.15rem;
      }
    }

    .axe-x {
      position: relative;
      grid-column: 2;
      height: 1.3rem;

      span {
        position: absolute;
        white-space: nowrap;
        transform: translateX(-50%);

        &:first-child {
          transform: none;
        }

        &:last-child:not(:first-child) {
          transform: translateX(-100%);
        }
      }

      // Sur un téléphone, moins de dates pour qu'elles ne se touchent pas
      @media (max-width: 48rem) {
        span:nth-child(2):not(:last-child),
        span:nth-child(5):not(:last-child) {
          display: none;
        }
      }
    }
  `,
})
export class Courbe {
  readonly titre = input.required<string>();
  readonly points = input.required<PointCourbe[]>();
  readonly parMois = input(false);
  readonly unite = input('');
  readonly couleur = input<keyof typeof COULEURS>('vert');

  protected readonly actif = signal<number | null>(null);
  protected readonly teinte = computed(() => COULEURS[this.couleur()]);
  protected readonly rien = computed(() => this.points().every((p) => !p.valeur));
  protected readonly graduations = computed(() =>
    reperes(Math.max(0, ...this.points().map((p) => p.valeur))),
  );

  private readonly places = computed(() => {
    const points = this.points();
    const long = new Intl.DateTimeFormat(
      'fr',
      this.parMois() ? { month: 'long', year: 'numeric' } : { day: 'numeric', month: 'long' },
    );
    const court = new Intl.DateTimeFormat(
      'fr',
      this.parMois() ? { month: 'short', year: '2-digit' } : { day: '2-digit', month: '2-digit' },
    );
    return points.map((p, i) => {
      const jour = new Date(`${p.date}T00:00`);
      return {
        x: points.length > 1 ? (i / (points.length - 1)) * 100 : 50,
        y: this.hauteur(p.valeur),
        valeur: p.valeur,
        nom: long.format(jour),
        court: court.format(jour),
      };
    });
  });

  protected readonly trace = computed(() => {
    const places = this.places();
    // Un seul point : une ligne plate, sinon rien ne serait visible
    const ligne = places.length === 1 ? [0, 100].map((x) => ({ ...places[0], x })) : places;
    return ligne.map((p) => `${p.x},${100 - p.y}`).join(' ');
  });
  protected readonly surface = computed(() => `0,100 ${this.trace()} 100,100`);
  protected readonly visible = computed(() => this.places()[this.actif() ?? -1]);

  /** Pas plus de 7 dates sous la courbe, pour qu'elles restent lisibles. */
  protected readonly affiches = computed(() => {
    const places = this.places();
    const nombre = Math.min(6, places.length);
    if (nombre < 2) {
      return places;
    }
    return Array.from(
      { length: nombre },
      (_, i) => places[Math.round((i * (places.length - 1)) / (nombre - 1))],
    );
  });

  protected hauteur(valeur: number): number {
    return (valeur / this.graduations().at(-1)!) * 100;
  }

  protected viser(evenement: PointerEvent): void {
    const zone = (evenement.currentTarget as HTMLElement).getBoundingClientRect();
    const part = (evenement.clientX - zone.left) / zone.width;
    this.choisir(Math.round(part * (this.points().length - 1)));
  }

  protected deplacer(sens: number, evenement: Event): void {
    evenement.preventDefault();
    this.choisir((this.actif() ?? (sens > 0 ? -1 : this.points().length)) + sens);
  }

  private choisir(rang: number): void {
    this.actif.set(Math.max(0, Math.min(this.points().length - 1, rang)));
  }
}
