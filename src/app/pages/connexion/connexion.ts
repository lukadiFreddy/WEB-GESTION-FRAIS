import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Auth } from '../../core/auth';

@Component({
  imports: [ReactiveFormsModule],
  selector: 'app-connexion',
  styleUrl: './connexion.scss',
  templateUrl: './connexion.html',
})
export class Connexion {
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);

  protected readonly enCours = signal(false);
  protected readonly reussie = signal(false);
  protected readonly erreur = signal('');
  protected readonly visible = signal(false);
  protected readonly formulaire = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  protected envoyer(): void {
    if (this.enCours()) {
      return;
    }
    if (this.formulaire.invalid) {
      this.erreur.set('Entrez une adresse e-mail valide et votre mot de passe.');
      return;
    }

    this.enCours.set(true);
    this.erreur.set('');
    const { email, password } = this.formulaire.getRawValue();
    this.auth.connexion(email, password).subscribe({
      next: () => {
        this.reussie.set(true);
        // Le temps de voir la coche avant d'ouvrir l'espace
        setTimeout(() => this.router.navigateByUrl('/'), 700);
      },
      error: (e: HttpErrorResponse) => {
        this.enCours.set(false);
        this.erreur.set(this.message(e));
      },
    });
  }

  private message(e: HttpErrorResponse): string {
    switch (e.status) {
      case 0:
        return 'Le serveur ne répond pas. Vérifiez que l’API est démarrée.';
      case 401:
        return 'E-mail ou mot de passe incorrect.';
      case 403:
        return 'Ce compte est désactivé. Contactez l’administrateur.';
      case 429:
        return 'Trop d’essais. Attendez une minute, puis réessayez.';
      default:
        return 'Connexion impossible pour le moment. Réessayez.';
    }
  }
}
