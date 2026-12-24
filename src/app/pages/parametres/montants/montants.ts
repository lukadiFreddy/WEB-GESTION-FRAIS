import { DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Annee, ApiAnnees } from '../../../core/api-annees';
import { Montants, POSTES, Promotion } from '../../../core/api-promotions';
import { messageErreur } from '../../../core/erreur';
import { Chiffres } from '../../../partage/chiffres/chiffres';
import { Icone } from '../../../partage/icone/icone';

interface Ligne {
  promotion: Promotion;
  /** null tant que les montants de cette année ne sont pas fixés */
  montants: Montants | null;
}

@Component({
  imports: [Chiffres, DecimalPipe, Icone, ReactiveFormsModule, RouterLink],
  selector: 'app-montants-frais',
  templateUrl: './montants.html',
})
export class MontantsFrais {
  private readonly api = inject(ApiAnnees);
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly fenetre = viewChild.required<ElementRef<HTMLDialogElement>>('fenetre');

  protected readonly postes = POSTES;
  protected readonly annees = signal<Annee[]>([]);
  protected readonly annee = signal<Annee | null>(null);
  private readonly promotions = signal<Promotion[] | null>(null);
  protected readonly recherche = this.fb.control('');
  private readonly mot = toSignal(this.recherche.valueChanges, { initialValue: '' });

  protected readonly lignes = computed<Ligne[] | undefined>(() => {
    const mot = this.mot().trim().toLowerCase();
    return this.promotions()
      ?.filter((p) => `${p.code} ${p.nom ?? ''}`.toLowerCase().includes(mot))
      .map((promotion) => ({
        promotion,
        montants: promotion.frais.length
          ? (Object.fromEntries(
              promotion.frais.map((f) => [f.type, Number(f.montant)]),
            ) as unknown as Montants)
          : null,
      }));
  });

  protected readonly choisie = signal<Promotion | null>(null);
  protected readonly enCours = signal(false);
  protected readonly info = signal('');
  protected readonly erreurPage = signal('');
  protected readonly erreur = signal('');
  protected readonly formulaire = this.fb.group({
    inscription: this.montant(),
    reinscription: this.montant(),
    tranche1: this.montant(),
    tranche2: this.montant(),
  });

  constructor() {
    this.api.lister().subscribe({
      next: (annees) => {
        this.annees.set(annees);
        this.choisirAnnee(annees.find((a) => a.active)?.id ?? annees[0]?.id);
      },
      error: (e: HttpErrorResponse) => this.erreurPage.set(messageErreur(e)),
    });
  }

  protected choisirAnnee(id: number | undefined): void {
    this.annee.set(this.annees().find((a) => a.id === id) ?? null);
    this.promotions.set(null);
    this.info.set('');
    this.charger();
  }

  /** Total de l'année pour un étudiant : son entrée et les deux tranches. */
  protected total(montants: Montants, entree: 'inscription' | 'reinscription'): number {
    return montants[entree] + montants.tranche1 + montants.tranche2;
  }

  protected ouvrir({ promotion, montants }: Ligne): void {
    this.choisie.set(promotion);
    this.formulaire.reset(montants ?? {});
    this.erreur.set('');
    this.fenetre().nativeElement.showModal();
  }

  protected fermer(): void {
    this.fenetre().nativeElement.close();
  }

  protected enregistrer(): void {
    const annee = this.annee();
    const promotion = this.choisie();
    if (this.enCours() || !annee || !promotion) {
      return;
    }
    if (this.formulaire.invalid) {
      this.formulaire.markAllAsTouched();
      this.erreur.set('Écrivez les 4 montants, tous supérieurs à 0.');
      return;
    }

    this.enCours.set(true);
    this.erreur.set('');
    const montants = this.formulaire.getRawValue() as Montants;
    this.api.fixerMontants(annee.id, promotion.id, montants).subscribe({
      next: () => {
        this.enCours.set(false);
        this.info.set(`Les montants de ${promotion.code} sont enregistrés pour ${annee.libelle}.`);
        this.fermer();
        this.charger();
      },
      error: (e: HttpErrorResponse) => {
        this.enCours.set(false);
        this.erreur.set(messageErreur(e));
      },
    });
  }

  private charger(): void {
    const annee = this.annee();
    if (!annee) {
      return;
    }
    this.erreurPage.set('');
    this.api.montants(annee.id).subscribe({
      // Si l'année a changé pendant le chargement, cette réponse ne compte plus
      next: (promotions) => this.annee()?.id === annee.id && this.promotions.set(promotions),
      error: (e: HttpErrorResponse) => this.erreurPage.set(messageErreur(e)),
    });
  }

  private montant() {
    return this.fb.control<number | null>(null, [Validators.required, Validators.min(0.01)]);
  }
}
