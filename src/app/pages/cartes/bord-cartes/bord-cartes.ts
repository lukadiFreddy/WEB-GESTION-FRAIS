import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { EMPTY, catchError } from 'rxjs';
import { ApiTableaux } from '../../../core/api-tableaux';
import { messageErreur } from '../../../core/erreur';

@Component({
  imports: [DatePipe, RouterLink],
  selector: 'app-bord-cartes',
  styleUrl: './bord-cartes.scss',
  templateUrl: './bord-cartes.html',
})
export class BordCartes {
  protected readonly erreur = signal('');
  protected readonly tableau = toSignal(
    inject(ApiTableaux)
      .cartes()
      .pipe(
        catchError((e: HttpErrorResponse) => {
          this.erreur.set(messageErreur(e));
          return EMPTY;
        }),
      ),
  );
}
