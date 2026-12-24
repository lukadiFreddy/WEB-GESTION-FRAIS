import { Component, computed, input } from '@angular/core';

/** Tous les dessins de l'application (tracés SVG, 24 × 24) : ajouter une ligne pour en avoir un nouveau. */
const DESSINS = {
  actualiser: 'M20 11a8 8 0 1 0-.6 4M20 5v6h-6',
  ajouter: 'M12 5v14M5 12h14',
  annuler: 'M6 6l12 12M18 6L6 18',
  cle: 'M15.5 14a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11M11.6 12.4L3 21M6.5 17.5l3 3',
  cadenas: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4',
  carte: 'M3 5h18v14H3zM7 10h4M7 14h4M15 10h2M15 14h2',
  chevron: 'M6 9l6 6 6-6',
  deconnexion: 'M10 4H5v16h5M15 8l4 4-4 4M19 12H9',
  cloche: 'M18 9a6 6 0 1 0-12 0c0 6-2 7-2 8h16c0-1-2-2-2-8M10 20.5h4',
  courbe: 'M4 4v16h16M7 15l4-5 3 3 5-7',
  diplome: 'M2 9l10-5 10 5-10 5zM6 11v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5',
  dollar:
    'M12 3v18M16.5 7.5C16 6 14.3 5.5 12 5.5c-2.5 0-4.3 1.1-4.3 3.1 0 4.5 8.9 2.2 8.9 6.7 0 2.1-2 3.2-4.6 3.2-2.5 0-4.3-.9-4.8-2.6',
  enregistrer: 'M5 12.5l5 5L19.5 7',
  desactiver: 'M12 4v8M7.5 6.5a7.5 7.5 0 1 0 9 0',
  ecran: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
  equipe:
    'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M2.5 20c0-3.5 2.8-5.5 6.5-5.5s6.5 2 6.5 5.5M16 4.5a3.5 3.5 0 0 1 0 6.3M18 14.8c2.2.7 3.5 2.5 3.5 5.2',
  fiche: 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6',
  horloge: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M12 7v5.5l3.5 2',
  historique: 'M4 12a8 8 0 1 0 2.5-5.8M4 4v4h4M12 8v4.5l3 2',
  message: 'M4 5h16v11H11l-4 4v-4H4zM8 9h8M8 12.5h5',
  modifier: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4',
  photo: 'M4 7h4l1.5-2h5L16 7h4v12H4zM12 16a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7',
  precedent: 'M15 6l-6 6 6 6',
  profil: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21c0-4 3.5-6 8-6s8 2 8 6',
  recherche: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14M20 20l-4-4',
  suivant: 'M9 6l6 6-6 6',
  telephone: 'M7 2.5h10v19H7zM11 18.5h2',
  supprimer: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5',
  voir: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6',
};

export type NomIcone = keyof typeof DESSINS;

/** Utilisation : <app-icone nom="ajouter" /> */
@Component({
  selector: 'app-icone',
  template: `<svg viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="dessin()" /></svg>`,
  styles: `
    :host {
      display: inline-flex;
      flex: none;
    }

    svg {
      width: 1.2rem;
      height: 1.2rem;
      fill: none;
      stroke: currentColor;
      stroke-width: 2;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
  `,
})
export class Icone {
  readonly nom = input.required<NomIcone>();
  protected readonly dessin = computed(() => DESSINS[this.nom()]);
}
