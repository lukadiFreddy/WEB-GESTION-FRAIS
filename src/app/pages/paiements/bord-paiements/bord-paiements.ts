import { DatePipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { EMPTY, catchError, switchMap } from 'rxjs';
import { TITRES_FRAIS, TypeFrais } from '../../../core/api-etudiants';
import { ApiTableaux } from '../../../core/api-tableaux';
import { messageErreur } from '../../../core/erreur';
import { Anneau, Part } from '../../../partage/graphiques/anneau';
import { Barres, Serie } from '../../../partage/graphiques/barres';
import { CarteChiffre } from '../../../partage/graphiques/carte-chiffre';
import { Courbe } from '../../../partage/graphiques/courbe';
import { Icone } from '../../../partage/icone/icone';
import { ChoixPeriode, periode } from '../../../partage/periode/periode';
import { Peut } from '../../../partage/peut/peut';

const COULEURS_FRAIS: Record<TypeFrais, Part['couleur']> = {
  inscription: 'vert',
  reinscription: 'violet',
  tranche1: 'orange',
  tranche2: 'bleu',
};

@Component({
  imports: [
    Anneau,
    Barres,
    CarteChiffre,
    ChoixPeriode,
    Courbe,
    DatePipe,
    DecimalPipe,
    Icone,
    Peut,
    RouterLink,
  ],
  selector: 'app-bord-paiements',
  styleUrl: './bord-paiements.scss',
  templateUrl: './bord-paiements.html',
})
export class BordPaiements {
  private readonly api = inject(ApiTableaux);

  protected readonly erreur = signal('');
  protected readonly periode = signal(periode('6m'));
  // Pendant un changement de période, les anciens chiffres restent affichés
  protected readonly tableau = toSignal(
    toObservable(this.periode).pipe(
      switchMap((periode) => {
        this.erreur.set('');
        return this.api.paiements(periode).pipe(
          catchError((e: HttpErrorResponse) => {
            this.erreur.set(messageErreur(e));
            return EMPTY;
          }),
        );
      }),
    ),
  );

  protected readonly series: Serie[] = [
    { nom: 'Attendu', couleur: 'gris' },
    { nom: 'Reçu', couleur: 'vert' },
  ];
  protected readonly promotions = computed(
    () =>
      this.tableau()?.promotions.map((p) => ({ nom: p.code, valeurs: [p.attendu, p.recu] })) ?? [],
  );
  protected readonly frais = computed<Part[]>(
    () =>
      this.tableau()?.frais.map((f) => ({
        nom: TITRES_FRAIS[f.type],
        valeur: f.recu,
        couleur: COULEURS_FRAIS[f.type],
      })) ?? [],
  );
  protected readonly taux = computed(() => {
    const t = this.tableau();
    return t?.attendu ? Math.round((t.recu / t.attendu) * 100) : 0;
  });
  protected readonly moyenne = computed(() => {
    const p = this.tableau()?.periode;
    return p?.nombre ? p.recu / p.nombre : 0;
  });
}
