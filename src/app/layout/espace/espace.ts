import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { Auth } from '../../core/auth';
import { MENU } from '../../core/menu';

const PETIT_ECRAN = '(max-width: 60rem)';

/** Cadre de l'application : barre du haut, menu à gauche, page au centre. */
@Component({
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  selector: 'app-espace',
  styleUrl: './espace.scss',
  templateUrl: './espace.html',
  host: { '(document:keydown.escape)': 'fermerTout()' },
})
export class Espace {
  private readonly router = inject(Router);
  protected readonly auth = inject(Auth);

  protected readonly menuVisible = signal(!matchMedia(PETIT_ECRAN).matches);
  protected readonly compteOuvert = signal(false);
  protected readonly ouverts = signal<ReadonlySet<string>>(new Set());

  protected readonly modules = computed(() =>
    MENU.filter((module) => !module.adminSeulement || this.auth.estAdmin()),
  );
  protected readonly initiales = computed(() =>
    (this.auth.utilisateur()?.name ?? '')
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((mot) => mot[0].toUpperCase())
      .join(''),
  );

  constructor() {
    this.ouvrirModuleActuel();
    this.router.events
      .pipe(
        filter((e) => e instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => {
        this.ouvrirModuleActuel();
        this.fermerTout();
      });
  }

  protected basculer(chemin: string): void {
    this.ouverts.update((ouverts) => {
      const suite = new Set(ouverts);
      if (!suite.delete(chemin)) {
        suite.add(chemin);
      }
      return suite;
    });
  }

  /** Ferme le menu du compte et, sur téléphone, le menu qui recouvre la page. */
  protected fermerTout(): void {
    this.compteOuvert.set(false);
    if (matchMedia(PETIT_ECRAN).matches) {
      this.menuVisible.set(false);
    }
  }

  private ouvrirModuleActuel(): void {
    const chemin = this.router.url.split('/')[1];
    if (chemin) {
      this.ouverts.update((ouverts) => new Set(ouverts).add(chemin));
    }
  }
}
