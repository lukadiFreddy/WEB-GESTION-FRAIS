import { NgTemplateOutlet } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable, finalize } from 'rxjs';
import { Auth } from '../../core/auth';
import { messageErreur } from '../../core/erreur';
import { preparerPhoto } from '../../core/photo';
import { Icone } from '../../partage/icone/icone';
import { Recadrage } from '../cartes/recadrage/recadrage';

type Zone = 'photo' | 'informations' | 'motDePasse';

/** Chacun modifie ici son propre compte. */
@Component({
  imports: [Icone, NgTemplateOutlet, ReactiveFormsModule, Recadrage],
  selector: 'app-profil',
  styleUrl: './profil.scss',
  templateUrl: './profil.html',
})
export class Profil {
  private readonly fb = inject(NonNullableFormBuilder);
  protected readonly auth = inject(Auth);
  private readonly fenetre = viewChild.required<ElementRef<HTMLDialogElement>>('fenetre');

  protected readonly aRecadrer = signal<Blob | null>(null);
  protected readonly enCours = signal(false);
  /** Le message s'affiche dans le bloc concerné */
  protected readonly message = signal<{ zone: Zone; texte: string; erreur: boolean } | null>(null);

  protected readonly informations = this.fb.group({
    name: [this.auth.utilisateur()?.name ?? '', [Validators.required, Validators.maxLength(100)]],
    email: [this.auth.utilisateur()?.email ?? '', [Validators.required, Validators.email]],
    password: '',
  });
  protected readonly motDePasse = this.fb.group({
    actuel: ['', Validators.required],
    password: ['', [Validators.required, Validators.minLength(8)]],
    password_confirmation: ['', Validators.required],
  });

  private readonly saisie = toSignal(this.informations.valueChanges);
  protected readonly emailChange = computed(
    () =>
      (this.saisie()?.email ?? this.auth.utilisateur()?.email) !== this.auth.utilisateur()?.email,
  );

  protected enregistrer(): void {
    if (this.informations.invalid) {
      this.informations.markAllAsTouched();
      this.dire('informations', 'Entrez votre nom et un e-mail valable.', true);
      return;
    }
    this.executer(
      'informations',
      this.auth.modifierProfil(this.informations.getRawValue()),
      'Vos informations sont enregistrées.',
      () => this.informations.controls.password.reset(),
    );
  }

  protected changerMotDePasse(): void {
    const valeurs = this.motDePasse.getRawValue();
    if (this.motDePasse.invalid) {
      this.motDePasse.markAllAsTouched();
      this.dire('motDePasse', 'Remplissez les trois champs, avec 8 caractères au moins.', true);
      return;
    }
    if (valeurs.password !== valeurs.password_confirmation) {
      this.dire('motDePasse', 'Les deux nouveaux mots de passe ne sont pas identiques.', true);
      return;
    }
    this.executer(
      'motDePasse',
      this.auth.changerMotDePasse(valeurs),
      'Votre mot de passe est changé. Vos autres appareils sont déconnectés.',
      () => this.motDePasse.reset(),
    );
  }

  protected async choisirPhoto(fichier: File | undefined): Promise<void> {
    if (!fichier) {
      return;
    }
    this.message.set(null);
    try {
      this.aRecadrer.set(await preparerPhoto(fichier, 1600));
      this.fenetre().nativeElement.showModal();
    } catch {
      this.dire(
        'photo',
        'Ce fichier n’est pas une photo lisible. Choisissez un JPG ou un PNG.',
        true,
      );
    }
  }

  protected envoyerPhoto(photo: Blob): void {
    this.fermer();
    this.executer('photo', this.auth.envoyerPhoto(photo), 'Votre photo est enregistrée.');
  }

  protected fermer(): void {
    this.fenetre().nativeElement.close();
  }

  private executer(
    zone: Zone,
    requete: Observable<unknown>,
    succes: string,
    ensuite: () => void = () => {},
  ): void {
    if (this.enCours()) {
      return;
    }
    this.enCours.set(true);
    this.message.set(null);
    requete.pipe(finalize(() => this.enCours.set(false))).subscribe({
      next: () => {
        ensuite();
        this.dire(zone, succes);
      },
      error: (e: HttpErrorResponse) => this.dire(zone, messageErreur(e), true),
    });
  }

  private dire(zone: Zone, texte: string, erreur = false): void {
    this.message.set({ zone, texte, erreur });
  }
}
