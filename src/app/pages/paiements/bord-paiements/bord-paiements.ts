import { DatePipe, DecimalPipe, NgTemplateOutlet } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { EMPTY, catchError } from 'rxjs';
import { TITRES_FRAIS } from '../../../core/api-etudiants';
import { ApiTableaux } from '../../../core/api-tableaux';
import { messageErreur } from '../../../core/erreur';

@Component({
  imports: [DatePipe, DecimalPipe, NgTemplateOutlet, RouterLink],
  selector: 'app-bord-paiements',
  styleUrl: './bord-paiements.scss',
  templateUrl: './bord-paiements.html',
})
export class BordPaiements {
  protected readonly titres = TITRES_FRAIS;
  protected readonly nomsMois = new Intl.DateTimeFormat('fr', { month: 'short', year: 'numeric' });
  protected readonly erreur = signal('');
  protected readonly tableau = toSignal(
    inject(ApiTableaux)
      .paiements()
      .pipe(
        catchError((e: HttpErrorResponse) => {
          this.erreur.set(messageErreur(e));
          return EMPTY;
        }),
      ),
  );

  /** Le meilleur mois donne la longueur maximale des barres. */
  protected readonly maximum = computed(() =>
    Math.max(1, ...(this.tableau()?.mois.map((m) => m.montant) ?? [])),
  );

  protected readonly moisActuel = computed(() => this.tableau()?.mois.at(-1));

  protected pourcentage(recu: number, attendu: number): number {
    return attendu > 0 ? (recu / attendu) * 100 : 0;
  }

  protected nomMois(date: string): string {
    return this.nomsMois.format(new Date(`${date}T00:00`));
  }
}
