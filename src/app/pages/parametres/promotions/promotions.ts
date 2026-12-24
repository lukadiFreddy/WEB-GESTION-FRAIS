import { HttpErrorResponse } from '@angular/common/http';
import { Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable } from 'rxjs';
import { ApiPromotions, Montants, Promotion } from '../../../core/api-promotions';
import { messageErreur } from '../../../core/erreur';
import { Chiffres } from '../../../partage/chiffres/chiffres';
import { Icone } from '../../../partage/icone/icone';

@Component({
  imports: [Chiffres, Icone, ReactiveFormsModule],
  selector: 'app-promotions',
  styleUrl: './promotions.scss',
  templateUrl: './promotions.html',
})
export class Promotions {
  private readonly api = inject(ApiPromotions);
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly fenetre = viewChild.required<ElementRef<HTMLDialogElement>>('fenetre');

  protected readonly promotions = signal<Promotion[] | null>(null);
  protected readonly filtres = this.fb.group({ q: '', etat: '' as '' | 'active' | 'inactive' });
  private readonly recherche = toSignal(this.filtres.valueChanges);
  /** La liste est courte : on la filtre ici, sans redemander à l'API. */
  protected readonly visibles = computed(() => {
    const { q = '', etat = '' } = this.recherche() ?? {};
    const mot = q.trim().toLowerCase();
    return this.promotions()?.filter(
      (p) =>
        `${p.code} ${p.nom ?? ''}`.toLowerCase().includes(mot) &&
        (!etat || p.active === (etat === 'active')),
    );
  });
  protected readonly choisie = signal<Promotion | null>(null); // null : on crée une promotion
  protected readonly suppression = signal(false);
  /** Une promotion qui a des étudiants ne se supprime pas : on propose de la désactiver. */
  protected readonly bloquee = computed(
    () => this.suppression() && !!this.choisie()?.inscriptions_count,
  );
  protected readonly enCours = signal(false);
  protected readonly info = signal('');
  protected readonly erreurPage = signal('');
  protected readonly erreur = signal('');

  protected readonly postes: { cle: keyof Montants; titre: string }[] = [
    { cle: 'inscription', titre: 'Inscription (nouveau)' },
    { cle: 'reinscription', titre: 'Réinscription (ancien)' },
    { cle: 'tranche1', titre: '1re tranche' },
    { cle: 'tranche2', titre: '2e tranche' },
  ];
  protected readonly formulaire = this.fb.group({
    code: ['', [Validators.required, Validators.pattern(/^\s*[a-z0-9]{1,10}\s*$/i)]],
    nom: ['', Validators.maxLength(100)],
    montants: this.fb.group({
      inscription: this.montant(),
      reinscription: this.montant(),
      tranche1: this.montant(),
      tranche2: this.montant(),
    }),
  });

  constructor() {
    this.charger();
  }

  protected ouvrir(promotion: Promotion | null): void {
    const montants = Object.fromEntries(
      promotion?.frais.map((f) => [f.type, Number(f.montant)]) ?? [],
    );
    this.formulaire.reset({ code: promotion?.code, nom: promotion?.nom ?? '', montants });
    this.afficher(promotion, false);
  }

  protected confirmerSuppression(promotion: Promotion): void {
    this.afficher(promotion, true);
  }

  protected fermer(): void {
    this.fenetre().nativeElement.close();
  }

  protected enregistrer(): void {
    const promotion = this.choisie();
    if (this.bloquee() && promotion) {
      if (promotion.active) {
        this.basculer(promotion);
      }
      return;
    }
    if (this.suppression() && promotion) {
      this.executer(this.api.supprimer(promotion.id), `${promotion.code} est supprimée.`);
      return;
    }
    if (this.formulaire.invalid) {
      this.formulaire.markAllAsTouched();
      this.erreur.set('Vérifiez les champs en rouge : code sans espace, montants supérieurs à 0.');
      return;
    }

    const { code, nom, montants } = this.formulaire.getRawValue();
    const valeurs = {
      code: code.trim().toUpperCase(),
      nom: nom.trim() || null,
      montants: montants as Montants,
    };
    if (promotion) {
      this.executer(this.api.modifier(promotion.id, valeurs), `${valeurs.code} est modifiée.`);
    } else {
      this.executer(this.api.creer(valeurs), `${valeurs.code} est créée.`);
    }
  }

  /** Désactive la promotion pour les nouvelles inscriptions, ou la réactive. */
  protected basculer(promotion: Promotion): void {
    const active = !promotion.active;
    this.executer(
      this.api.modifier(promotion.id, { active }),
      `${promotion.code} est ${active ? 'activée' : 'désactivée'}.`,
    );
  }

  private montant() {
    return this.fb.control<number | null>(null, [Validators.required, Validators.min(0.01)]);
  }

  private afficher(promotion: Promotion | null, suppression: boolean): void {
    this.choisie.set(promotion);
    this.suppression.set(suppression);
    this.erreur.set('');
    this.fenetre().nativeElement.showModal();
  }

  private charger(): void {
    this.api.lister().subscribe({
      next: (promotions) => this.promotions.set(promotions),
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
      },
      error: (e: HttpErrorResponse) => {
        this.enCours.set(false);
        const ouverte = this.fenetre().nativeElement.open;
        (ouverte ? this.erreur : this.erreurPage).set(messageErreur(e));
      },
    });
  }
}
