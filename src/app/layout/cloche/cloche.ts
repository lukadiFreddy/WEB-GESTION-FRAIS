import { DatePipe } from '@angular/common';
import { Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter } from 'rxjs';
import { ApiMessages } from '../../core/api-messages';
import { Icone } from '../../partage/icone/icone';

const CHAQUE_MINUTE = 60_000;

/** Cloche de la barre du haut : nombre de messages non lus et les derniers reçus. */
@Component({
  imports: [DatePipe, Icone, RouterLink],
  selector: 'app-cloche',
  styleUrl: './cloche.scss',
  templateUrl: './cloche.html',
})
export class Cloche {
  protected readonly api = inject(ApiMessages);

  constructor() {
    // Au départ, à chaque changement de page, puis chaque minute si l'onglet est visible
    this.api.relever();
    inject(Router)
      .events.pipe(
        filter((e) => e instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.api.relever());
    const minuterie = setInterval(() => {
      if (!document.hidden) {
        this.api.relever();
      }
    }, CHAQUE_MINUTE);
    inject(DestroyRef).onDestroy(() => clearInterval(minuterie));
  }
}
