import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { Auth } from '../../core/auth';
import { MENU } from '../../core/menu';
import { Bienvenue } from '../bienvenue/bienvenue';
import { Cloche } from '../cloche/cloche';
import { Icone } from '../../partage/icone/icone';

const PETIT_ECRAN = '(max-width: 60rem)';

/** Cadre de l'application : barre du haut, menu à gauche, page au centre. */
@Component({
  imports: [Bienvenue, Cloche, Icone, RouterLink, RouterLinkActive, RouterOutlet],
  selector: 'app-espace',
  styleUrl: './espace.scss',
  templateUrl: './espace.html',
  host: { '(document:keydown.escape)': 'fermerTout()' },
})
export class Espace {
  private readonly router = inject(Router);
  protected readonly auth = inject(Auth);

  protected readonly menuVisible = signal(!matchMedia(PETIT_ECRAN).matches);
  protected readonly pageVisible = signal(true);
  protected readonly compteOuvert = signal(false);
  protected readonly ouverts = signal<ReadonlySet<string>>(new Set());

  protected readonly modules = computed(() =>
    MENU.map((module) => ({
      ...module,
      liens: module.liens.filter((lien) => this.auth.peut(lien.permission)),
    })).filter((module) => module.liens.length),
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
        document.querySelector('main')?.scrollTo(0, 0); // chaque page s'ouvre en haut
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

  /** Recharge les données de la page ouverte, sans recharger toute l'application. */
  protected actualiser(): void {
    this.pageVisible.set(false);
    this.auth.rafraichir().subscribe({ error: () => {} });
    setTimeout(() => this.pageVisible.set(true), 400);
  }

  protected pleinEcran(): void {
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else {
      document.documentElement.requestFullscreen?.();
    }
  }

  protected demanderDeconnexion(fenetre: HTMLDialogElement): void {
    this.compteOuvert.set(false);
    fenetre.showModal();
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
