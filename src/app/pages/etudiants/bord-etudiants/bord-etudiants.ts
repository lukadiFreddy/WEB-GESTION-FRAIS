import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { EMPTY, catchError, switchMap } from 'rxjs';
import { ApiTableaux } from '../../../core/api-tableaux';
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
  selector: 'app-bord-etudiants',
  styleUrl: './bord-etudiants.scss',
  templateUrl: './bord-etudiants.html',
})
export class BordEtudiants {
  private readonly api = inject(ApiTableaux);

  protected readonly erreur = signal('');
  protected readonly periode = signal(periode('6m'));
  // Pendant un changement de période, les anciens chiffres restent affichés
  protected readonly tableau = toSignal(
    toObservable(this.periode).pipe(
      switchMap((periode) => {
        this.erreur.set('');
        return this.api.etudiants(periode).pipe(
          catchError((e: HttpErrorResponse) => {
            this.erreur.set(messageErreur(e));
            return EMPTY;
          }),
        );
      }),
    ),
  );

  protected readonly series: Serie[] = [
    { nom: 'Nouveaux', couleur: 'violet' },
    { nom: 'Anciens', couleur: 'bleu' },
  ];
  protected readonly promotions = computed(
    () =>
      this.tableau()?.promotions.map((p) => ({
        nom: p.code,
        valeurs: [p.nouveaux, p.total - p.nouveaux],
      })) ?? [],
  );
  protected readonly situation = computed<Part[]>(() => [
    { nom: 'Tout payé', valeur: this.tableau()?.soldes ?? 0, couleur: 'vert' },
    { nom: 'Payé en partie', valeur: this.tableau()?.partiels ?? 0, couleur: 'orange' },
    { nom: 'Aucun paiement', valeur: this.tableau()?.sans_paiement ?? 0, couleur: 'violet' },
  ]);
  protected readonly inscrits = computed(
    () => this.tableau()?.evolution.reduce((total, p) => total + p.valeur, 0) ?? 0,
  );
}
