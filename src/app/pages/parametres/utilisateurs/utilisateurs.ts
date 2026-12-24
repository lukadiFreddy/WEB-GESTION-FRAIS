import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { ApiUtilisateurs, Compte, RoleDetaille } from '../../../core/api-utilisateurs';
import { Auth } from '../../../core/auth';
import { messageErreur } from '../../../core/erreur';
import { Icone } from '../../../partage/icone/icone';

@Component({
  imports: [DatePipe, Icone, ReactiveFormsModule, RouterLink],
  selector: 'app-utilisateurs',
  templateUrl: './utilisateurs.html',
})
export class Utilisateurs {
  private readonly api = inject(ApiUtilisateurs);
  private readonly auth = inject(Auth);
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly fenetre = viewChild.required<ElementRef<HTMLDialogElement>>('fenetre');

  protected readonly comptes = signal<Compte[] | null>(null);
  protected readonly roles = signal<RoleDetaille[]>([]);
  protected readonly filtres = this.fb.group({
    q: '',
    role: 0,
    etat: '' as '' | 'actif' | 'inactif',
  });
  private readonly recherche = toSignal(this.filtres.valueChanges);
  protected readonly visibles = computed(() => {
    const { q = '', role = 0, etat = '' } = this.recherche() ?? {};
    const mot = q.trim().toLowerCase();
    return this.comptes()?.filter(
      (c) =>
        `${c.name} ${c.email}`.toLowerCase().includes(mot) &&
        (!+role || c.role.id === +role) &&
        (!etat || c.actif === (etat === 'actif')),
    );
  });

  protected readonly choisi = signal<Compte | null>(null); // null : on crée un compte
  protected readonly suppression = signal(false);
  protected readonly motDePasseVisible = signal(false);
  /** Un rôle désactivé reste proposé seulement à celui qui l'a déjà. */
  protected readonly rolesProposes = computed(() =>
    this.roles().filter((r) => r.actif || r.id === this.choisi()?.role.id),
  );
  protected readonly enCours = signal(false);
  protected readonly info = signal('');
  protected readonly erreurPage = signal('');
  protected readonly erreur = signal('');

  protected readonly formulaire = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(100)]],
    email: ['', [Validators.required, Validators.email]],
    role_id: [0, Validators.min(1)],
    password: '',
  });
  private readonly roleChoisi = toSignal(this.formulaire.controls.role_id.valueChanges);
  protected readonly description = computed(
    () => this.roles().find((r) => r.id === Number(this.roleChoisi()))?.description,
  );

  constructor() {
    this.charger();
    this.api.listerRoles().subscribe({
      next: ({ roles }) => this.roles.set(roles),
      error: (e: HttpErrorResponse) => this.erreurPage.set(messageErreur(e)),
    });
  }

  protected estMoi(compte: Compte | null): boolean {
    return !!compte && compte.id === this.auth.utilisateur()?.id;
  }

  protected ouvrir(compte: Compte | null): void {
    const { password, role_id } = this.formulaire.controls;
    // À la création le mot de passe est obligatoire ; ensuite, vide veut dire « ne pas changer »
    password.setValidators([
      Validators.minLength(8),
      Validators.maxLength(72),
      ...(compte ? [] : [Validators.required]),
    ]);
    this.formulaire.reset({ name: compte?.name, email: compte?.email, role_id: compte?.role.id });
    if (this.estMoi(compte)) {
      role_id.disable();
    } else {
      role_id.enable();
    }
    this.motDePasseVisible.set(false);
    this.afficher(compte, false);
  }

  protected confirmerSuppression(compte: Compte): void {
    this.afficher(compte, true);
  }

  protected fermer(): void {
    this.fenetre().nativeElement.close();
  }

  protected basculer(compte: Compte): void {
    const actif = !compte.actif;
    this.executer(
      this.api.modifier(compte.id, { actif }),
      `Compte ${actif ? 'activé' : 'désactivé'} : ${compte.name}.`,
    );
  }

  protected enregistrer(): void {
    const compte = this.choisi();
    if (this.suppression() && compte) {
      this.executer(this.api.supprimer(compte.id), `Compte supprimé : ${compte.name}.`);
      return;
    }
    if (this.formulaire.invalid) {
      this.formulaire.markAllAsTouched();
      this.erreur.set(
        'Vérifiez le nom, l’e-mail, le rôle et le mot de passe (8 caractères au minimum).',
      );
      return;
    }

    const { password, role_id, ...identite } = this.formulaire.getRawValue();
    const valeurs = {
      ...identite,
      role_id: Number(role_id),
      ...(password ? { password } : {}),
    };
    this.executer(
      compte ? this.api.modifier(compte.id, valeurs) : this.api.creer(valeurs),
      `Compte ${compte ? 'modifié' : 'créé'} : ${valeurs.name}.`,
    );
  }

  private afficher(compte: Compte | null, suppression: boolean): void {
    this.choisi.set(compte);
    this.suppression.set(suppression);
    this.erreur.set('');
    this.fenetre().nativeElement.showModal();
  }

  private charger(): void {
    this.api.lister().subscribe({
      next: (comptes) => this.comptes.set(comptes),
      error: (e: HttpErrorResponse) => this.erreurPage.set(messageErreur(e)),
    });
  }

  private executer(operation: Observable<unknown>, succes: string): void {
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
        this.info.set(succes);
        if (this.estMoi(this.choisi())) {
          this.auth.rafraichir().subscribe({ error: () => {} }); // mon nom, en haut de la page
        }
        this.fermer();
        this.charger();
      },
      error: (e: HttpErrorResponse) => {
        this.enCours.set(false);
        const ouverte = this.fenetre().nativeElement.open;
        (ouverte ? this.erreur : this.erreurPage).set(messageErreur(e));
      },
    });
  }
}
