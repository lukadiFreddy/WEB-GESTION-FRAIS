import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { EMPTY, catchError, debounceTime, switchMap } from 'rxjs';
import { ApiJournal, CriteresOperations, Operation } from '../../../core/api-journal';
import { messageErreur } from '../../../core/erreur';
import { Icone } from '../../../partage/icone/icone';

const MODULES: Record<string, string> = {
  etudiants: 'Étudiants',
  paiements: 'Paiements',
  cartes: 'Cartes',
  parametres: 'Paramètres',
  comptes: 'Comptes et rôles',
  messages: 'Messages',
  connexions: 'Connexions',
};

const ACTIONS: Record<string, string> = {
  ajout: 'Ajout',
  modification: 'Modification',
  annulation: 'Annulation',
  suppression: 'Suppression',
  verification: 'Vérification',
  connexion: 'Connexion',
};

@Component({
  imports: [DatePipe, Icone, ReactiveFormsModule],
  selector: 'app-operations',
  styleUrl: './operations.scss',
  templateUrl: './operations.html',
})
export class Operations {
  private readonly api = inject(ApiJournal);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly fenetre = viewChild.required<ElementRef<HTMLDialogElement>>('fenetre');
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly modules = MODULES;
  protected readonly actions = ACTIONS;
  protected readonly listeModules = Object.entries(MODULES);
  protected readonly listeActions = Object.entries(ACTIONS);
  protected readonly erreur = signal('');
  protected readonly choisie = signal<Operation | null>(null);

  protected readonly filtres = this.fb.group({
    q: '',
    // Déjà choisi quand on vient du tableau de bord d'un module : ?module=cartes
    module: this.route.snapshot.queryParamMap.get('module') ?? '',
    action: '',
    user_id: '',
    du: '',
    au: '',
  });
  private readonly criteres = signal<CriteresOperations>({
    ...this.filtres.getRawValue(),
    page: 1,
  });
  protected readonly filtree = computed(() => {
    const { page, ...filtres } = this.criteres();
    return Object.values(filtres).some(Boolean);
  });

  // switchMap : seule la dernière recherche compte, même si une ancienne répond après
  protected readonly page = toSignal(
    toObservable(this.criteres).pipe(
      switchMap((criteres) => {
        this.erreur.set('');
        return this.api.lister(criteres).pipe(
          catchError((e: HttpErrorResponse) => {
            this.erreur.set(messageErreur(e));
            return EMPTY;
          }),
        );
      }),
    ),
  );

  constructor() {
    // On attend une petite pause dans la frappe avant de chercher
    this.filtres.valueChanges
      .pipe(debounceTime(300), takeUntilDestroyed())
      .subscribe(() => this.criteres.set({ ...this.filtres.getRawValue(), page: 1 }));
  }

  protected effacer(): void {
    this.filtres.setValue({ q: '', module: '', action: '', user_id: '', du: '', au: '' });
    this.router.navigate([], { replaceUrl: true }); // enlève aussi ?module= de l'adresse
  }

  protected allerA(page: number): void {
    this.criteres.update((criteres) => ({ ...criteres, page }));
  }

  protected voir(operation: Operation): void {
    this.choisie.set(operation);
    this.fenetre().nativeElement.showModal();
  }

  protected fermer(): void {
    this.fenetre().nativeElement.close();
  }
}
