import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { EMPTY, catchError } from 'rxjs';
import { ApiTableaux } from '../../../core/api-tableaux';
import { messageErreur } from '../../../core/erreur';

@Component({
  imports: [DatePipe, RouterLink],
  selector: 'app-bord-etudiants',
  styleUrl: './bord-etudiants.scss',
  templateUrl: './bord-etudiants.html',
})
export class BordEtudiants {
  protected readonly erreur = signal('');
  protected readonly tableau = toSignal(
    inject(ApiTableaux)
      .etudiants()
      .pipe(
        catchError((e: HttpErrorResponse) => {
          this.erreur.set(messageErreur(e));
          return EMPTY;
        }),
      ),
  );

  /** La plus grande promotion donne la longueur maximale des barres. */
  protected readonly maximum = computed(() =>
    Math.max(1, ...(this.tableau()?.promotions.map((p) => p.total) ?? [])),
  );
}
