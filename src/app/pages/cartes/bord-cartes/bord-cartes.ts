import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { EMPTY, catchError, switchMap } from 'rxjs';
import { ApiTableaux } from '../../../core/api-tableaux';
import { Auth } from '../../../core/auth';
import { messageErreur } from '../../../core/erreur';
import { Anneau, Part } from '../../../partage/graphiques/anneau';
import { Barres, Serie } from '../../../partage/graphiques/barres';
import { CarteChiffre } from '../../../partage/graphiques/carte-chiffre';
import { Courbe } from '../../../partage/graphiques/courbe';
import { Icone } from '../../../partage/icone/icone';
import { ChoixPeriode, periode } from '../../../partage/periode/periode';
import { Peut } from '../../../partage/peut/peut';

@Component({
  imports: [Anneau, Barres, CarteChiffre, ChoixPeriode, Courbe, DatePipe, Icone, Peut, RouterLink],
  selector: 'app-bord-cartes',
  styleUrl: './bord-cartes.scss',
  templateUrl: './bord-cartes.html',
})
export class BordCartes {
  private readonly api = inject(ApiTableaux);
  protected readonly auth = inject(Auth);

  protected readonly erreur = signal('');
  protected readonly periode = signal(periode('6m'));
  // Pendant un changement de période, les anciens chiffres restent affichés
  protected readonly tableau = toSignal(
    toObservable(this.periode).pipe(
      switchMap((periode) => {
        this.erreur.set('');
        return this.api.cartes(periode).pipe(
          catchError((e: HttpErrorResponse) => {
            this.erreur.set(messageErreur(e));
            return EMPTY;
          }),
        );
      }),
    ),
  );

  protected readonly series: Serie[] = [
    { nom: 'Délivrées', couleur: 'vert' },
    { nom: 'À délivrer', couleur: 'orange' },
    { nom: 'Non autorisées', couleur: 'violet' },
  ];
  protected readonly promotions = computed(
    () =>
      this.tableau()?.promotions.map((p) => ({
        nom: p.code,
        valeurs: [p.delivrees, p.a_delivrer, p.total - p.delivrees - p.a_delivrer],
      })) ?? [],
  );
  protected readonly situation = computed<Part[]>(() => [
    { nom: 'Délivrées', valeur: this.tableau()?.delivrees ?? 0, couleur: 'vert' },
    { nom: 'À délivrer', valeur: this.tableau()?.a_delivrer ?? 0, couleur: 'orange' },
    { nom: 'Non autorisées', valeur: this.tableau()?.non_autorisees ?? 0, couleur: 'violet' },
  ]);
  protected readonly creees = computed(
    () => this.tableau()?.evolution.reduce((total, p) => total + p.valeur, 0) ?? 0,
  );
}
