import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { EMPTY, catchError, debounceTime, switchMap } from 'rxjs';
import { ApiEtudiants, Criteres, Etudiant, Statut } from '../../../core/api-etudiants';
import { messageErreur } from '../../../core/erreur';
import { Icone } from '../../../partage/icone/icone';
import { Peut } from '../../../partage/peut/peut';

@Component({
  imports: [DatePipe, Icone, Peut, ReactiveFormsModule, RouterLink],
  selector: 'app-liste-etudiants',
  styleUrl: './liste-etudiants.scss',
  templateUrl: './liste-etudiants.html',
})
export class ListeEtudiants {
  private readonly api = inject(ApiEtudiants);

  protected readonly erreur = signal('');
  protected readonly filtres = inject(NonNullableFormBuilder).group({
    q: '',
    promotion_id: '',
    statut: '' as '' | Statut,
    du: '',
    au: '',
  });
  private readonly criteres = signal<Criteres>({ ...this.filtres.getRawValue(), page: 1 });
  protected readonly filtree = computed(() => {
    const { page, ...filtres } = this.criteres();
    return Object.values(filtres).some(Boolean);
  });

  private readonly referentiels = toSignal(
    this.api.referentiels().pipe(catchError((e: HttpErrorResponse) => this.echec(e))),
  );
  protected readonly promotions = computed(() => this.referentiels()?.promotions ?? []);

  // switchMap : seule la dernière recherche compte, même si une ancienne répond après
  protected readonly page = toSignal(
    toObservable(this.criteres).pipe(
      switchMap((criteres) => {
        this.erreur.set('');
        return this.api.lister(criteres).pipe(catchError((e: HttpErrorResponse) => this.echec(e)));
      }),
    ),
  );

  constructor() {
    // On attend une petite pause dans la frappe avant de chercher
    this.filtres.valueChanges
      .pipe(debounceTime(300), takeUntilDestroyed())
      .subscribe(() => this.criteres.set({ ...this.filtres.getRawValue(), page: 1 }));
  }

  protected allerA(page: number): void {
    this.criteres.update((criteres) => ({ ...criteres, page }));
  }

  /** L'inscription de l'année active, sinon la plus récente. */
  protected inscription(etudiant: Etudiant) {
    const recentes = [...etudiant.inscriptions].sort((a, b) =>
      b.annee.libelle.localeCompare(a.annee.libelle),
    );
    return recentes.find((i) => i.annee.active) ?? recentes[0];
  }

  private echec(e: HttpErrorResponse) {
    this.erreur.set(messageErreur(e));
    return EMPTY;
  }
}
