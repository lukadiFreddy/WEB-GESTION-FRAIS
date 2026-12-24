import { DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, effect, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { EMPTY, Subscription, catchError, debounceTime, of, switchMap } from 'rxjs';
import { ApiEtudiants, Fiche } from '../../../core/api-etudiants';
import { ApiPaiements, Lecture } from '../../../core/api-paiements';
import { messageErreur } from '../../../core/erreur';
import { preparerPhoto } from '../../../core/photo';
import { Chiffres } from '../../../partage/chiffres/chiffres';
import { Icone } from '../../../partage/icone/icone';
import { Peut } from '../../../partage/peut/peut';

interface Choix {
  id: number;
  nom: string;
  matricule: string;
}

@Component({
  imports: [Chiffres, DecimalPipe, Icone, Peut, ReactiveFormsModule, RouterLink],
  selector: 'app-nouveau-paiement',
  styleUrl: './nouveau-paiement.scss',
  templateUrl: './nouveau-paiement.html',
})
export class NouveauPaiement {
  private readonly etudiants = inject(ApiEtudiants);
  private readonly paiements = inject(ApiPaiements);
  private readonly fb = inject(NonNullableFormBuilder);
  private lecture?: Subscription;
  private photo: Blob | null = null;

  /** Étudiant déjà choisi, quand on vient de sa fiche (?etudiant=…) */
  readonly etudiant = input<string>();

  protected readonly choisi = signal<Choix | null>(null);
  protected readonly apercu = signal('');
  protected readonly enLecture = signal(false);
  protected readonly remarque = signal('');
  protected readonly enCours = signal(false);
  protected readonly erreur = signal('');
  protected readonly resultat = signal<{ montant: number; solde: Fiche['solde'] } | null>(null);

  protected readonly recherche = this.fb.control('');
  protected readonly formulaire = this.fb.group({
    numero_bordereau: ['', [Validators.required, Validators.pattern(/^\s*[\w/-]{1,30}\s*$/)]],
    montant: ['', [Validators.required, Validators.min(0.01)]],
    date_operation: ['', Validators.required],
    date_valeur: '',
    motif: '',
    remettant: '',
  });

  protected readonly suggestions = toSignal(
    this.recherche.valueChanges.pipe(
      debounceTime(300),
      switchMap((q) =>
        q.trim().length < 2
          ? of(null)
          : this.etudiants.lister({ q, promotion_id: '', page: 1 }).pipe(
              catchError((e: HttpErrorResponse) => {
                this.erreur.set(messageErreur(e));
                return EMPTY;
              }),
            ),
      ),
    ),
  );

  constructor() {
    effect(() => {
      const id = Number(this.etudiant());
      if (id) {
        this.etudiants.fiche(id).subscribe({
          next: ({ etudiant }) => this.choisir(etudiant),
          error: (e: HttpErrorResponse) => this.erreur.set(messageErreur(e)),
        });
      }
    });
    inject(DestroyRef).onDestroy(() => {
      this.lecture?.unsubscribe();
      URL.revokeObjectURL(this.apercu());
    });
    // Le formulaire a changé : l'ancien message d'erreur n'est plus d'actualité
    this.formulaire.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => this.erreur.set(''));
  }

  protected choisir(e: {
    id: number;
    nom: string;
    postnom: string | null;
    prenom: string | null;
    matricule: string;
  }): void {
    const nom = [e.nom, e.postnom, e.prenom].filter(Boolean).join(' ');
    this.choisi.set({ id: e.id, nom, matricule: e.matricule });
    this.recherche.setValue('');
    this.erreur.set('');
  }

  protected deposer(evenement: DragEvent): void {
    evenement.preventDefault();
    this.scanner(evenement.dataTransfer?.files[0]);
  }

  protected async scanner(fichier: File | undefined): Promise<void> {
    if (!fichier) {
      return;
    }
    this.lecture?.unsubscribe();
    this.remarque.set('');
    this.enLecture.set(true);
    try {
      this.photo = await preparerPhoto(fichier);
    } catch {
      this.enLecture.set(false);
      this.remarque.set('Ce fichier n’est pas une photo lisible. Choisissez une image JPG ou PNG.');
      return;
    }
    URL.revokeObjectURL(this.apercu());
    this.apercu.set(URL.createObjectURL(this.photo));

    this.lecture = this.paiements.lire(this.photo).subscribe({
      next: (lecture) => {
        this.enLecture.set(false);
        this.remplir(lecture);
      },
      error: (e: HttpErrorResponse) => {
        this.enLecture.set(false);
        this.remarque.set(
          e.status === 503
            ? 'La lecture automatique ne fonctionne pas. Remplissez le formulaire à la main.'
            : messageErreur(e),
        );
      },
    });
  }

  protected enregistrer(): void {
    const etudiant = this.choisi();
    if (this.enCours()) {
      return;
    }
    if (!etudiant) {
      this.erreur.set('Choisissez d’abord l’étudiant.');
      return;
    }
    if (this.formulaire.invalid) {
      this.formulaire.markAllAsTouched();
      this.erreur.set('Vérifiez les champs en rouge.');
      return;
    }
    const v = this.formulaire.getRawValue();
    if (v.date_operation > this.aujourdhui()) {
      this.erreur.set('La date de l’opération est dans le futur.');
      return;
    }

    this.enCours.set(true);
    this.erreur.set('');
    const valeurs = Object.fromEntries(
      Object.entries(v)
        .map(([champ, valeur]) => [champ, String(valeur).trim()])
        .filter(([, valeur]) => valeur),
    );
    this.paiements
      .enregistrer({ ...valeurs, etudiant_id: String(etudiant.id) }, this.photo)
      .subscribe({
        next: ({ paiement, solde }) => {
          this.enCours.set(false);
          this.resultat.set({ montant: Number(paiement.montant), solde });
        },
        error: (e: HttpErrorResponse) => {
          this.enCours.set(false);
          this.erreur.set(messageErreur(e));
        },
      });
  }

  /** Vide tout pour enregistrer le bordereau suivant. */
  protected recommencer(): void {
    this.lecture?.unsubscribe();
    URL.revokeObjectURL(this.apercu());
    this.photo = null;
    this.apercu.set('');
    this.enLecture.set(false);
    this.remarque.set('');
    this.choisi.set(null);
    this.resultat.set(null);
    this.formulaire.reset();
  }

  /** La date du jour, à l'heure locale, au format AAAA-MM-JJ. */
  protected aujourdhui(): string {
    const date = new Date();
    date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
    return date.toISOString().slice(0, 10);
  }

  private remplir({ champs, deja_utilise }: Lecture): void {
    // Le montant est attendu en dollars : on ne propose pas des francs
    const enFrancs = champs.devise === 'CDF';
    this.formulaire.reset({
      numero_bordereau: champs.numero_bordereau ?? '',
      montant: enFrancs || champs.montant === null ? '' : String(champs.montant),
      date_operation: champs.date_operation ?? '',
      date_valeur: champs.date_valeur ?? '',
      motif: champs.motif ?? '',
      remettant: champs.remettant ?? '',
    });
    // Le remettant est souvent l'étudiant : on lance la recherche avec son nom,
    // sans les petits mots de deux lettres que la lecture ajoute parfois au bord
    if (!this.choisi() && champs.remettant) {
      const mots = champs.remettant.split(/\s+/).filter((mot) => mot.length > 2);
      this.recherche.setValue(mots.join(' '));
    }

    if (deja_utilise) {
      this.remarque.set('Attention : ce bordereau a déjà été enregistré.');
    } else if (enFrancs) {
      this.remarque.set('Ce bordereau est en francs congolais. Entrez le montant en dollars.');
    } else if (!champs.numero_bordereau || !champs.montant || !champs.date_operation) {
      this.remarque.set('Certains champs n’ont pas pu être lus. Complétez-les à la main.');
    } else {
      this.remarque.set('Bordereau lu. Comparez avec la photo avant d’enregistrer.');
    }
  }
}
