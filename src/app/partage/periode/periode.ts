import { Component, model } from '@angular/core';

export interface Periode {
  du: string; // 2026-07-01
  au: string;
}

const CHOIX = [
  { cle: '7j', titre: '7 derniers jours' },
  { cle: '30j', titre: '30 derniers jours' },
  { cle: '6m', titre: '6 derniers mois' },
  { cle: '12m', titre: '12 derniers mois' },
] as const;

type Cle = (typeof CHOIX)[number]['cle'];

/** Calcule une période qui finit aujourd'hui. */
export function periode(cle: Cle): Periode {
  const jour = new Date();
  const au = iso(jour);
  if (cle === '7j' || cle === '30j') {
    jour.setDate(jour.getDate() - (cle === '7j' ? 6 : 29));
  } else {
    jour.setMonth(jour.getMonth() - (cle === '6m' ? 5 : 11), 1);
  }
  return { du: iso(jour), au };
}

function iso(jour: Date): string {
  const deux = (n: number) => String(n).padStart(2, '0');
  return `${jour.getFullYear()}-${deux(jour.getMonth() + 1)}-${deux(jour.getDate())}`;
}

/** Filtre par date des tableaux de bord : un choix rapide, ou deux dates précises. */
@Component({
  selector: 'app-periode',
  template: `
    <select
      #rapide
      aria-label="Période"
      [value]="cleActuelle()"
      (change)="valeur.set(calculer($any(rapide.value)))"
    >
      <option value="" disabled>Dates choisies</option>
      @for (choix of liste; track choix.cle) {
        <option [value]="choix.cle" [selected]="choix.cle === cleActuelle()">
          {{ choix.titre }}
        </option>
      }
    </select>
    <label>
      Du
      <input
        #du
        type="date"
        [value]="valeur().du"
        [max]="valeur().au"
        (change)="changer(du.value, valeur().au)"
      />
    </label>
    <label>
      Au
      <input
        #au
        type="date"
        [value]="valeur().au"
        [min]="valeur().du"
        (change)="changer(valeur().du, au.value)"
      />
    </label>
  `,
  host: { class: 'filtres' },
})
export class ChoixPeriode {
  readonly valeur = model.required<Periode>();
  protected readonly liste = CHOIX;
  protected readonly calculer = periode;

  protected cleActuelle(): Cle | '' {
    const { du, au } = this.valeur();
    return (
      CHOIX.find(({ cle }) => {
        const p = periode(cle);
        return p.du === du && p.au === au;
      })?.cle ?? ''
    );
  }

  /** Pendant la frappe, une date incomplète est vide : on attend qu'elle soit complète. */
  protected changer(du: string, au: string): void {
    if (du && au && du <= au) {
      this.valeur.set({ du, au });
    }
  }
}
