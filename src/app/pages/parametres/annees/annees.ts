import { DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { Annee, ApiAnnees } from '../../../core/api-annees';
import { messageErreur } from '../../../core/erreur';
import { Chiffres } from '../../../partage/chiffres/chiffres';
import { Icone } from '../../../partage/icone/icone';

type Operation = 'creer' | 'modifier' | 'activer' | 'desactiver' | 'supprimer';

@Component({
  imports: [Chiffres, DecimalPipe, Icone, ReactiveFormsModule, RouterLink],
  selector: 'app-annees',
  templateUrl: './annees.html',
})
export class Annees {
  private readonly api = inject(ApiAnnees);
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly fenetre = viewChild.required<ElementRef<HTMLDialogElement>>('fenetre');

  protected readonly annees = signal<Annee[] | null>(null);
  protected readonly filtres = this.fb.group({ q: '', etat: '' as '' | 'active' | 'inactive' });
  private readonly recherche = toSignal(this.filtres.valueChanges);
  protected readonly visibles = computed(() => {
    const { q = '', etat = '' } = this.recherche() ?? {};
    return this.annees()?.filter(
      (a) => a.libelle.includes(q.trim()) && (!etat || a.active === (etat === 'active')),
    );
  });

  protected readonly operation = signal<Operation>('creer');
  protected readonly choisie = signal<Annee | null>(null);
  /** Pourquoi l'opération est impossible : la fenêtre l'explique au lieu de la proposer. */
  protected readonly blocage = computed(() => {
    const annee = this.choisie();
    const inscrits = annee?.inscriptions_count;
    switch (this.operation()) {
      case 'modifier':
        return inscrits
          ? `Des étudiants y sont inscrits (${inscrits}). L’ordre des années décide où va l’argent : son nom ne change plus.`
          : '';
      case 'supprimer':
        if (inscrits) {
          return `Des étudiants y sont inscrits (${inscrits}). Leurs inscriptions et leurs paiements en dépendent.`;
        }
        return annee?.active ? 'C’est l’année active. Activez d’abord une autre année.' : '';
      case 'desactiver':
        return 'Il faut toujours une année active. Activez une autre année : celle-ci se désactivera toute seule.';
      default:
        return '';
    }
  });
  protected readonly titre = computed(() => {
    const nom = this.choisie()?.libelle;
    const impossible = !!this.blocage();
    switch (this.operation()) {
      case 'creer':
        return 'Nouvelle année';
      case 'modifier':
        return impossible ? `${nom} ne peut plus être modifiée` : `Modifier ${nom}`;
      case 'activer':
        return `Activer ${nom} ?`;
      case 'desactiver':
        return `${nom} ne peut pas être désactivée`;
      case 'supprimer':
        return impossible ? `${nom} ne peut pas être supprimée` : `Supprimer ${nom} ?`;
    }
  });

  protected readonly enCours = signal(false);
  protected readonly info = signal('');
  protected readonly erreurPage = signal('');
  protected readonly erreur = signal('');

  /** On tape seulement la première année : la deuxième se calcule. */
  protected readonly debut = this.fb.control('', [
    Validators.required,
    Validators.pattern(/^20\d{2}$/),
  ]);
  private readonly saisie = toSignal(this.debut.valueChanges, { initialValue: '' });
  protected readonly libelle = computed(() =>
    /^20\d{2}$/.test(this.saisie()) ? `${this.saisie()}-${Number(this.saisie()) + 1}` : '',
  );

  constructor() {
    this.charger();
  }

  protected ouvrir(operation: Operation, annee: Annee | null = null): void {
    this.operation.set(operation);
    this.choisie.set(annee);
    this.erreur.set('');
    if (operation === 'creer') {
      const derniere = this.annees()?.[0]?.libelle; // la plus récente est en premier
      this.debut.reset(derniere?.slice(5) ?? String(new Date().getFullYear()));
    } else {
      this.debut.reset(annee?.libelle.slice(0, 4));
    }
    this.fenetre().nativeElement.showModal();
  }

  protected fermer(): void {
    this.fenetre().nativeElement.close();
  }

  protected valider(evenement: Event): void {
    evenement.preventDefault();
    const annee = this.choisie();
    const libelle = this.libelle();
    if (this.blocage()) {
      return;
    }
    switch (this.operation()) {
      case 'creer':
      case 'modifier':
        if (!libelle) {
          this.debut.markAsTouched();
          this.erreur.set('Écrivez une année en 4 chiffres, par exemple 2027.');
        } else if (annee) {
          this.executer(
            this.api.modifier(annee.id, libelle),
            `${annee.libelle} devient ${libelle}.`,
          );
        } else {
          this.executer(this.api.creer(libelle), `${libelle} est créée.`);
        }
        break;
      case 'activer':
        this.executer(this.api.activer(annee!.id), `${annee!.libelle} est l’année active.`);
        break;
      case 'supprimer':
        this.executer(this.api.supprimer(annee!.id), `${annee!.libelle} est supprimée.`);
    }
  }

  private charger(): void {
    this.api.lister().subscribe({
      next: (annees) => this.annees.set(annees),
      error: (e: HttpErrorResponse) => this.erreurPage.set(messageErreur(e)),
    });
  }

  private executer(requete: Observable<unknown>, succes: string): void {
    if (this.enCours()) {
      return;
    }
    this.enCours.set(true);
    this.info.set('');
    this.erreur.set('');
    this.erreurPage.set('');
    requete.subscribe({
      next: () => {
        this.enCours.set(false);
        this.info.set(succes);
        this.fermer();
        this.charger();
      },
      error: (e: HttpErrorResponse) => {
        this.enCours.set(false);
        this.erreur.set(messageErreur(e));
      },
    });
  }
}
