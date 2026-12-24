import { HttpErrorResponse } from '@angular/common/http';
import { Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { ApiUtilisateurs, GroupePermissions, RoleDetaille } from '../../../core/api-utilisateurs';
import { Auth, Permission } from '../../../core/auth';
import { messageErreur } from '../../../core/erreur';
import { Icone } from '../../../partage/icone/icone';

type Operation = 'modifier' | 'desactiver' | 'supprimer';

@Component({
  imports: [Icone, ReactiveFormsModule, RouterLink],
  selector: 'app-roles',
  styleUrl: './roles.scss',
  templateUrl: './roles.html',
})
export class Roles {
  private readonly api = inject(ApiUtilisateurs);
  private readonly auth = inject(Auth);
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly fenetre = viewChild.required<ElementRef<HTMLDialogElement>>('fenetre');

  protected readonly roles = signal<RoleDetaille[] | null>(null);
  protected readonly groupes = signal<GroupePermissions[]>([]);
  protected readonly total = computed(() =>
    this.groupes().reduce((somme, g) => somme + g.permissions.length, 0),
  );
  protected readonly filtres = this.fb.group({ q: '', etat: '' as '' | 'actif' | 'inactif' });
  private readonly recherche = toSignal(this.filtres.valueChanges);
  protected readonly visibles = computed(() => {
    const { q = '', etat = '' } = this.recherche() ?? {};
    const mot = q.trim().toLowerCase();
    return this.roles()?.filter(
      (r) =>
        `${r.nom} ${r.description ?? ''}`.toLowerCase().includes(mot) &&
        (!etat || r.actif === (etat === 'actif')),
    );
  });

  protected readonly operation = signal<Operation>('modifier');
  protected readonly choisi = signal<RoleDetaille | null>(null); // null : on crée un rôle
  protected readonly blocage = computed(() => {
    const role = this.choisi();
    if (role?.acces_total) {
      return this.operation() === 'modifier'
        ? 'L’administrateur a toujours toutes les permissions. Ainsi, personne ne peut bloquer l’application.'
        : 'L’application a toujours besoin d’un administrateur.';
    }
    return this.operation() === 'supprimer' && role?.utilisateurs_count
      ? `Des comptes ont ce rôle (${role.utilisateurs_count}). Donnez-leur d’abord un autre rôle, ou désactivez celui-ci.`
      : '';
  });
  protected readonly cochees = signal<ReadonlySet<Permission>>(new Set());
  protected readonly enCours = signal(false);
  protected readonly info = signal('');
  protected readonly erreurPage = signal('');
  protected readonly erreur = signal('');

  protected readonly formulaire = this.fb.group({
    nom: ['', [Validators.required, Validators.maxLength(50)]],
    description: ['', Validators.maxLength(255)],
  });

  constructor() {
    this.charger();
  }

  protected ouvrir(operation: Operation, role: RoleDetaille | null = null): void {
    this.operation.set(operation);
    this.choisi.set(role);
    this.erreur.set('');
    this.formulaire.reset({ nom: role?.nom, description: role?.description ?? '' });
    this.cochees.set(new Set(role?.permissions));
    this.fenetre().nativeElement.showModal();
  }

  protected fermer(): void {
    this.fenetre().nativeElement.close();
  }

  /** Agir dans un module oblige à le voir : cocher « gérer » coche « voir », décocher « voir » décoche tout. */
  protected cocher(cle: Permission, groupe: GroupePermissions): void {
    const voir = groupe.permissions.find((p) => p.cle.endsWith('.voir'))?.cle;
    this.cochees.update((actuelles) => {
      const suite = new Set(actuelles);
      if (!suite.delete(cle)) {
        suite.add(cle);
        if (voir) {
          suite.add(voir);
        }
      } else if (cle === voir) {
        groupe.permissions.forEach((p) => suite.delete(p.cle));
      }
      return suite;
    });
  }

  protected basculer(role: RoleDetaille): void {
    if (role.acces_total) {
      this.ouvrir('desactiver', role);
      return;
    }
    const actif = !role.actif;
    this.executer(
      this.api.modifierRole(role.id, { actif }),
      actif
        ? `Le rôle ${role.nom} est activé.`
        : `Le rôle ${role.nom} est désactivé : il n’est plus proposé, mais ceux qui l’ont le gardent.`,
    );
  }

  protected enregistrer(): void {
    const role = this.choisi();
    if (this.blocage()) {
      return;
    }
    if (this.operation() === 'supprimer' && role) {
      this.executer(this.api.supprimerRole(role.id), `Le rôle ${role.nom} est supprimé.`);
      return;
    }
    const { nom, description } = this.formulaire.getRawValue();
    if (!nom.trim() || this.formulaire.invalid || !this.cochees().size) {
      this.formulaire.markAllAsTouched();
      this.erreur.set('Entrez un nom et cochez au moins une permission.');
      return;
    }

    const valeurs = {
      nom: nom.trim(),
      description: description.trim() || null,
      permissions: [...this.cochees()],
    };
    this.executer(
      role ? this.api.modifierRole(role.id, valeurs) : this.api.creerRole(valeurs),
      `Le rôle ${valeurs.nom} est ${role ? 'modifié' : 'créé'}.`,
    );
  }

  private charger(): void {
    this.api.listerRoles().subscribe({
      next: ({ roles, permissions }) => {
        this.roles.set(roles);
        this.groupes.set(permissions);
      },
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
        this.fermer();
        this.charger();
        this.auth.rafraichir().subscribe({ error: () => {} }); // c'est peut-être mon rôle
      },
      error: (e: HttpErrorResponse) => {
        this.enCours.set(false);
        const ouverte = this.fenetre().nativeElement.open;
        (ouverte ? this.erreur : this.erreurPage).set(messageErreur(e));
      },
    });
  }
}
