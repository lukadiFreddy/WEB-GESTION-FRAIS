import { HttpErrorResponse } from '@angular/common/http';
import { Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Observable } from 'rxjs';
import { ApiOtp } from '../../../core/api-otp';
import { ApiUtilisateurs, Compte } from '../../../core/api-utilisateurs';
import { Auth } from '../../../core/auth';
import { messageErreur } from '../../../core/erreur';
import { Icone } from '../../../partage/icone/icone';

@Component({
  imports: [Icone, ReactiveFormsModule],
  selector: 'app-securite',
  styleUrl: './securite.scss',
  templateUrl: './securite.html',
})
export class Securite {
  private readonly otp = inject(ApiOtp);
  private readonly api = inject(ApiUtilisateurs);
  private readonly router = inject(Router);
  private readonly fenetre = viewChild.required<ElementRef<HTMLDialogElement>>('fenetre');
  protected readonly auth = inject(Auth);

  private readonly comptes = signal<Compte[] | null>(null);
  /** Seuls les comptes qui peuvent entrer dans Paramètres ont besoin d'un code. */
  protected readonly proteges = computed(() =>
    this.comptes()?.filter((c) =>
      c.role.permissions.some((p) => p === 'parametres.gerer' || p === 'utilisateurs.gerer'),
    ),
  );
  /** null : je change mon propre téléphone */
  protected readonly choisi = signal<Compte | null>(null);
  protected readonly password = inject(NonNullableFormBuilder).control('');
  protected readonly enCours = signal(false);
  protected readonly info = signal('');
  protected readonly erreurPage = signal('');
  protected readonly erreur = signal('');

  constructor() {
    this.charger();
  }

  protected estMoi(compte: Compte): boolean {
    return compte.id === this.auth.utilisateur()?.id;
  }

  protected ouvrir(compte: Compte | null): void {
    this.choisi.set(compte && !this.estMoi(compte) ? compte : null);
    this.password.reset();
    this.erreur.set('');
    this.fenetre().nativeElement.showModal();
  }

  protected fermer(): void {
    this.fenetre().nativeElement.close();
  }

  protected verrouiller(): void {
    this.executer(this.otp.fermer(), () => this.router.navigateByUrl('/'));
  }

  protected valider(evenement: Event): void {
    evenement.preventDefault();
    const compte = this.choisi();
    if (compte) {
      this.executer(this.api.reinitialiserOtp(compte.id), () => {
        this.info.set(`Code réinitialisé : ${compte.name}.`);
        this.fermer();
        this.charger();
      });
    } else if (!this.password.value) {
      this.erreur.set('Entrez votre mot de passe.');
    } else {
      // Paramètres se referme : on passe tout de suite au nouveau QR code
      this.executer(this.otp.changer(this.password.value), () =>
        this.router.navigate(['/verrou'], { queryParams: { retour: '/parametres/securite' } }),
      );
    }
  }

  private charger(): void {
    if (!this.auth.peut('utilisateurs.gerer')) {
      return;
    }
    this.api.lister().subscribe({
      next: (comptes) => this.comptes.set(comptes),
      error: (e: HttpErrorResponse) => this.erreurPage.set(messageErreur(e)),
    });
  }

  private executer(operation: Observable<unknown>, suite: () => void): void {
    if (this.enCours()) {
      return;
    }
    this.enCours.set(true);
    this.info.set('');
    this.erreur.set('');
    this.erreurPage.set('');
    operation.subscribe({
      next: () => {
        this.enCours.set(false);
        suite();
      },
      error: (e: HttpErrorResponse) => {
        this.enCours.set(false);
        const ouverte = this.fenetre().nativeElement.open;
        (ouverte ? this.erreur : this.erreurPage).set(messageErreur(e));
      },
    });
  }
}
