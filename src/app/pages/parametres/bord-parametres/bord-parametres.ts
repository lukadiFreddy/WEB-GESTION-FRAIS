import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { EMPTY, catchError } from 'rxjs';
import { ApiTableaux } from '../../../core/api-tableaux';
import { messageErreur } from '../../../core/erreur';
import { Barres, Serie } from '../../../partage/graphiques/barres';
import { CarteChiffre } from '../../../partage/graphiques/carte-chiffre';
import { Icone } from '../../../partage/icone/icone';
import { Peut } from '../../../partage/peut/peut';

@Component({
  imports: [Barres, CarteChiffre, DatePipe, Icone, Peut, RouterLink],
  selector: 'app-bord-parametres',
  templateUrl: './bord-parametres.html',
})
export class BordParametres {
  protected readonly erreur = signal('');
  protected readonly tableau = toSignal(
    inject(ApiTableaux)
      .parametres()
      .pipe(
        catchError((e: HttpErrorResponse) => {
          this.erreur.set(messageErreur(e));
          return EMPTY;
        }),
      ),
  );

  protected readonly seriesComptes: Serie[] = [
    { nom: 'Actifs', couleur: 'vert' },
    { nom: 'Désactivés', couleur: 'gris' },
  ];
  protected readonly comptes = computed(
    () => this.tableau()?.roles.map((r) => ({ nom: r.nom, valeurs: [r.actifs, r.inactifs] })) ?? [],
  );
  protected readonly seriesMontants: Serie[] = [
    { nom: 'Nouveau', couleur: 'violet' },
    { nom: 'Ancien', couleur: 'bleu' },
  ];
  protected readonly montants = computed(
    () =>
      this.tableau()?.montants.map((m) => ({ nom: m.code, valeurs: [m.nouveau, m.ancien] })) ?? [],
  );
}
