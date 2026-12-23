import { DatePipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiCartes, Consultation } from '../../core/api-cartes';
import { TITRES_FRAIS } from '../../core/api-etudiants';

/** Page ouverte par le QR code : l'étudiant entre son PIN et consulte ses frais. */
@Component({
  imports: [DatePipe, DecimalPipe, ReactiveFormsModule],
  selector: 'app-carte-etudiant',
  styleUrl: './carte-etudiant.scss',
  templateUrl: './carte-etudiant.html',
})
export class CarteEtudiant {
  private readonly api = inject(ApiCartes);

  /** Code secret de la carte, lu dans l'adresse */
  readonly jeton = input.required<string>();

  protected readonly titres = TITRES_FRAIS;
  protected readonly enCours = signal(false);
  protected readonly erreur = signal('');
  protected readonly consultation = signal<Consultation | null>(null);
  protected readonly formulaire = inject(NonNullableFormBuilder).group({
    pin: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],
  });

  protected readonly nom = computed(() => {
    const e = this.consultation()?.etudiant;
    return e ? [e.nom, e.postnom, e.prenom].filter(Boolean).join(' ') : '';
  });
  /** Le plus récent en premier. */
  protected readonly annees = computed(() =>
    [...(this.consultation()?.solde.annees ?? [])].reverse(),
  );
  protected readonly paiements = computed(() =>
    [...(this.consultation()?.paiements ?? [])].reverse(),
  );

  protected envoyer(): void {
    if (this.enCours()) {
      return;
    }
    if (this.formulaire.invalid) {
      this.erreur.set('Le PIN est composé de 6 chiffres.');
      return;
    }
    this.enCours.set(true);
    this.erreur.set('');
    this.api.consulter(this.jeton(), this.formulaire.getRawValue().pin).subscribe({
      next: (consultation) => {
        this.enCours.set(false);
        this.consultation.set(consultation);
        this.formulaire.reset();
      },
      error: (e: HttpErrorResponse) => {
        this.enCours.set(false);
        this.formulaire.reset();
        this.erreur.set(this.message(e));
      },
    });
  }

  protected fermer(): void {
    this.consultation.set(null);
  }

  private message(e: HttpErrorResponse): string {
    switch (e.status) {
      case 0:
        return 'Le serveur ne répond pas. Vérifiez votre connexion, puis réessayez.';
      case 401:
        return 'PIN incorrect.';
      case 404:
        return 'Cette carte n’est plus valable. Adressez-vous à l’ISIPA.';
      case 429:
        return 'Trop d’essais. Attendez 15 minutes, puis réessayez.';
      default:
        return 'Consultation impossible pour le moment. Réessayez.';
    }
  }
}
