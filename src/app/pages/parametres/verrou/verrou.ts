import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Observable } from 'rxjs';
import { ApiOtp } from '../../../core/api-otp';
import { messageErreur } from '../../../core/erreur';

/** Demande le code du téléphone avant d'ouvrir Paramètres. */
@Component({
  imports: [ReactiveFormsModule],
  selector: 'app-verrou',
  styleUrl: './verrou.scss',
  templateUrl: './verrou.html',
})
export class Verrou {
  private readonly api = inject(ApiOtp);
  private readonly router = inject(Router);
  private readonly fb = inject(NonNullableFormBuilder);

  /** Page à rouvrir ensuite, lue dans l'adresse (?retour=…) */
  readonly retour = input<string>();

  protected readonly etape = signal<'chargement' | 'motDePasse' | 'code'>('chargement');
  protected readonly cle = signal<{ secret: string; qr: string } | null>(null);
  protected readonly enCours = signal(false);
  protected readonly erreur = signal('');
  protected readonly password = this.fb.control('', Validators.required);
  protected readonly code = this.fb.control('', [
    Validators.required,
    Validators.pattern(/^\s*\d{3}\s?\d{3}\s*$/),
  ]);

  constructor() {
    this.executer(this.api.etat(), (etat) => this.etape.set(etat.actif ? 'code' : 'motDePasse'));
  }

  protected preparer(): void {
    if (this.password.invalid) {
      this.erreur.set('Entrez votre mot de passe.');
      return;
    }
    this.executer(this.api.preparer(this.password.value), (cle) => {
      this.cle.set(cle);
      this.etape.set('code');
    });
  }

  protected verifier(): void {
    if (this.code.invalid) {
      this.erreur.set('Le code contient 6 chiffres.');
      return;
    }
    this.executer(this.api.verifier(this.code.value.replace(/\s/g, '')), () =>
      this.router.navigateByUrl(this.retour() || '/parametres/tableau-de-bord'),
    );
  }

  private executer<T>(appel: Observable<T>, suite: (resultat: T) => void): void {
    if (this.enCours()) {
      return;
    }
    this.enCours.set(true);
    this.erreur.set('');
    appel.subscribe({
      next: (resultat) => {
        this.enCours.set(false);
        suite(resultat);
      },
      error: (e: HttpErrorResponse) => {
        this.enCours.set(false);
        this.code.reset();
        this.erreur.set(messageErreur(e));
      },
    });
  }
}
