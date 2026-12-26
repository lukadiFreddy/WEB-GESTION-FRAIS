import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { EMPTY, catchError } from 'rxjs';
import { ApiEtudiants, Statut, TypeFrais } from '../../../core/api-etudiants';
import { messageErreur } from '../../../core/erreur';
import { Icone } from '../../../partage/icone/icone';
import { Lieu } from '../../../partage/lieu/lieu';
import { TELEPHONE_VALIDE, Telephone } from '../../../partage/telephone/telephone';

const TITRES: Record<TypeFrais, string> = {
  inscription: 'Inscription',
  reinscription: 'Réinscription',
  tranche1: '1re tranche',
  tranche2: '2e tranche',
};

@Component({
  imports: [Icone, Lieu, ReactiveFormsModule, Telephone],
  selector: 'app-nouvel-etudiant',
  styleUrl: './nouvel-etudiant.scss',
  templateUrl: './nouvel-etudiant.html',
})
export class NouvelEtudiant {
  private readonly api = inject(ApiEtudiants);

  protected readonly enCours = signal(false);
  protected readonly info = signal('');
  protected readonly erreur = signal('');
  protected readonly formulaire = inject(NonNullableFormBuilder).group({
    nom: ['', [Validators.required, Validators.pattern(/\S/)]],
    postnom: '',
    prenom: '',
    sexe: ['' as 'M' | 'F' | '', Validators.required],
    telephone: ['', Validators.pattern(TELEPHONE_VALIDE)],
    date_naissance: ['', Validators.required],
    residence: ['', [Validators.required, Validators.pattern(/\S/)]],
    avenue: '',
    promotion_id: ['', Validators.required],
    statut: ['nouveau' as Statut, Validators.required],
  });

  private readonly referentiels = toSignal(
    this.api.referentiels().pipe(
      catchError((e: HttpErrorResponse) => {
        this.erreur.set(messageErreur(e));
        return EMPTY;
      }),
    ),
  );
  private readonly valeurs = toSignal(this.formulaire.valueChanges);

  protected readonly annee = computed(() => this.referentiels()?.annees.find((a) => a.active));
  protected readonly promotions = computed(
    () => this.referentiels()?.promotions.filter((p) => p.active !== false) ?? [],
  );

  /** Ce que l'étudiant devra payer, selon sa promotion et son statut. */
  protected readonly frais = computed(() => {
    const { promotion_id, statut } = this.valeurs() ?? {};
    const entree: TypeFrais = statut === 'ancien' ? 'reinscription' : 'inscription';
    const montants = this.referentiels()?.frais.filter(
      (f) => f.annee_academique_id === this.annee()?.id && f.promotion_id === Number(promotion_id),
    );

    return ([entree, 'tranche1', 'tranche2'] as const).flatMap((type) => {
      const frais = montants?.find((f) => f.type === type);
      return frais ? [{ titre: TITRES[type], montant: Number(frais.montant) }] : [];
    });
  });
  protected readonly total = computed(() => this.frais().reduce((t, f) => t + f.montant, 0));

  protected enregistrer(): void {
    if (this.enCours()) {
      return;
    }
    this.info.set('');
    this.erreur.set('');
    const { sexe, promotion_id, statut, ...textes } = this.formulaire.getRawValue();
    if (this.formulaire.invalid || !sexe) {
      this.formulaire.markAllAsTouched();
      this.erreur.set('Vérifiez les champs en rouge. Le téléphone a 9 chiffres après +243.');
      return;
    }

    this.enCours.set(true);
    this.api
      .creer({
        nom: textes.nom.trim(),
        postnom: textes.postnom.trim() || null,
        prenom: textes.prenom.trim() || null,
        telephone: textes.telephone || null,
        date_naissance: textes.date_naissance,
        residence: textes.residence.trim(),
        avenue: textes.avenue.trim() || null,
        sexe,
        statut,
        promotion_id: Number(promotion_id),
      })
      .subscribe({
        next: (etudiant) => {
          this.enCours.set(false);
          this.info.set(`${etudiant.nom} est inscrit(e). Matricule : ${etudiant.matricule}`);
          // On garde la promotion et le statut : pratique pour inscrire plusieurs étudiants
          this.formulaire.reset({ promotion_id, statut });
        },
        error: (e: HttpErrorResponse) => {
          this.enCours.set(false);
          this.erreur.set(messageErreur(e));
        },
      });
  }
}
