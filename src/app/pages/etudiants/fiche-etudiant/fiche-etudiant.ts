import { DatePipe, DecimalPipe, NgTemplateOutlet } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  numberAttribute,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { EMPTY, Observable, catchError } from 'rxjs';
import { ApiEtudiants, Fiche, Statut, TITRES_FRAIS } from '../../../core/api-etudiants';
import { messageErreur } from '../../../core/erreur';
import { Icone } from '../../../partage/icone/icone';
import { Lieu } from '../../../partage/lieu/lieu';
import { TELEPHONE_VALIDE, Telephone } from '../../../partage/telephone/telephone';
import { Peut } from '../../../partage/peut/peut';

@Component({
  imports: [
    DatePipe,
    DecimalPipe,
    Icone,
    Lieu,
    NgTemplateOutlet,
    Peut,
    ReactiveFormsModule,
    RouterLink,
    Telephone,
  ],
  selector: 'app-fiche-etudiant',
  styleUrl: './fiche-etudiant.scss',
  templateUrl: './fiche-etudiant.html',
})
export class FicheEtudiant {
  private readonly api = inject(ApiEtudiants);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly fenetre = viewChild.required<ElementRef<HTMLDialogElement>>('fenetre');

  /** Numéro de l'étudiant, lu dans l'adresse */
  readonly id = input.required({ transform: numberAttribute });

  protected readonly titres = TITRES_FRAIS;
  protected readonly fiche = signal<Fiche | null>(null);
  protected readonly action = signal<'identite' | 'inscription'>('identite');
  protected readonly enCours = signal(false);
  protected readonly info = signal('');
  protected readonly erreurPage = signal('');
  protected readonly erreur = signal('');

  protected readonly identite = this.fb.group({
    nom: ['', [Validators.required, Validators.pattern(/\S/)]],
    postnom: '',
    prenom: '',
    sexe: ['F' as 'M' | 'F', Validators.required],
    telephone: ['', Validators.pattern(TELEPHONE_VALIDE)],
    date_naissance: '',
    residence: '',
    avenue: '',
  });
  protected readonly inscription = this.fb.group({
    annee_academique_id: ['', Validators.required],
    promotion_id: ['', Validators.required],
    statut: ['ancien' as Statut, Validators.required],
  });

  private readonly referentiels = toSignal(
    this.api.referentiels().pipe(
      catchError((e: HttpErrorResponse) => {
        this.erreurPage.set(messageErreur(e));
        return EMPTY;
      }),
    ),
  );
  protected readonly promotions = computed(
    () => this.referentiels()?.promotions.filter((p) => p.active !== false) ?? [],
  );

  protected readonly adresse = computed(() => {
    const e = this.fiche()?.etudiant;
    return [e?.avenue, e?.residence].filter(Boolean).join(', ');
  });

  /** Année active et suivantes, où l'étudiant n'est pas encore inscrit. */
  protected readonly anneesLibres = computed(() => {
    const fiche = this.fiche();
    const annees = this.referentiels()?.annees ?? [];
    const active = annees.find((a) => a.active);
    if (!fiche || !active) {
      return [];
    }
    return annees.filter(
      (a) => a.libelle >= active.libelle && !fiche.solde.annees.some((s) => s.annee === a.libelle),
    );
  });

  constructor() {
    effect(() => this.charger(this.id()));
  }

  protected modifier(): void {
    const e = this.fiche()?.etudiant;
    if (e) {
      this.identite.reset({
        nom: e.nom,
        postnom: e.postnom ?? '',
        prenom: e.prenom ?? '',
        sexe: e.sexe,
        telephone: e.telephone ?? '',
        date_naissance: e.date_naissance ?? '',
        residence: e.residence ?? '',
        avenue: e.avenue ?? '',
      });
      this.ouvrir('identite');
    }
  }

  protected reinscrire(): void {
    this.inscription.reset({ annee_academique_id: String(this.anneesLibres()[0].id) });
    this.ouvrir('inscription');
  }

  protected fermer(): void {
    this.fenetre().nativeElement.close();
  }

  protected enregistrerIdentite(): void {
    if (this.refuse(this.identite)) {
      return;
    }
    const v = this.identite.getRawValue();
    this.executer(
      this.api.modifier(this.id(), {
        nom: v.nom.trim(),
        postnom: v.postnom.trim() || null,
        prenom: v.prenom.trim() || null,
        telephone: v.telephone || null,
        date_naissance: v.date_naissance || null,
        residence: v.residence.trim() || null,
        avenue: v.avenue.trim() || null,
        sexe: v.sexe,
      }),
      'Les informations sont enregistrées.',
    );
  }

  protected enregistrerInscription(): void {
    if (this.refuse(this.inscription)) {
      return;
    }
    const v = this.inscription.getRawValue();
    this.executer(
      this.api.reinscrire(this.id(), {
        annee_academique_id: Number(v.annee_academique_id),
        promotion_id: Number(v.promotion_id),
        statut: v.statut,
      }),
      'L’étudiant est inscrit pour cette année.',
    );
  }

  private ouvrir(action: 'identite' | 'inscription'): void {
    this.action.set(action);
    this.erreur.set('');
    this.fenetre().nativeElement.showModal();
  }

  private refuse(formulaire: { invalid: boolean; markAllAsTouched(): void }): boolean {
    if (formulaire.invalid) {
      formulaire.markAllAsTouched();
      this.erreur.set('Vérifiez les champs en rouge. Le téléphone a 9 chiffres après +243.');
    }
    return formulaire.invalid;
  }

  private charger(id: number): void {
    this.api.fiche(id).subscribe({
      next: (fiche) => {
        // Le plus récent en premier
        fiche.solde.annees.reverse();
        fiche.etudiant.paiements.reverse();
        this.fiche.set(fiche);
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
    operation.subscribe({
      next: () => {
        this.enCours.set(false);
        this.info.set(succes);
        this.fermer();
        this.charger(this.id());
      },
      error: (e: HttpErrorResponse) => {
        this.enCours.set(false);
        this.erreur.set(messageErreur(e));
      },
    });
  }
}
