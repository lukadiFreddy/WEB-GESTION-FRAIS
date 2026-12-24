import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  DestroyRef,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { EMPTY, Observable, Subscription, catchError, debounceTime, of, switchMap } from 'rxjs';
import { ApiCartes } from '../../../core/api-cartes';
import { ApiEtudiants, Fiche } from '../../../core/api-etudiants';
import { messageErreur } from '../../../core/erreur';
import { preparerPhoto } from '../../../core/photo';
import { Icone } from '../../../partage/icone/icone';
import { Recadrage } from '../recadrage/recadrage';
import { Peut } from '../../../partage/peut/peut';

type Fenetre = 'photo' | 'pin' | 'remplacer';

@Component({
  imports: [DatePipe, Icone, Peut, ReactiveFormsModule, Recadrage, RouterLink],
  selector: 'app-delivrer-carte',
  styleUrl: './delivrer-carte.scss',
  templateUrl: './delivrer-carte.html',
})
export class DelivrerCarte {
  private readonly etudiants = inject(ApiEtudiants);
  private readonly cartes = inject(ApiCartes);
  private readonly router = inject(Router);
  private readonly dialogue = viewChild.required<ElementRef<HTMLDialogElement>>('dialogue');
  private chargement?: Subscription;
  private adressePdf = '';

  /** Étudiant choisi, gardé dans l'adresse (?etudiant=…) : la page se recharge sans rien perdre */
  readonly etudiant = input<string>();

  protected readonly fiche = signal<Fiche | null>(null);
  protected readonly photo = signal(''); // adresse de la photo affichée
  protected readonly aRecadrer = signal<Blob | null>(null);
  protected readonly pin = signal('');
  protected readonly fenetre = signal<Fenetre>('pin');
  protected readonly enCours = signal(false);
  protected readonly info = signal('');
  protected readonly erreur = signal('');

  protected readonly recherche = inject(NonNullableFormBuilder).control('');
  protected readonly suggestions = toSignal(
    this.recherche.valueChanges.pipe(
      debounceTime(300),
      switchMap((q) =>
        q.trim().length < 2
          ? of(null)
          : this.etudiants
              .lister({ q, promotion_id: '', page: 1 })
              .pipe(catchError((e: HttpErrorResponse) => this.echec(e))),
      ),
    ),
  );

  private readonly referentiels = toSignal(
    this.etudiants.referentiels().pipe(catchError((e: HttpErrorResponse) => this.echec(e))),
  );
  protected readonly anneeActive = computed(
    () => this.referentiels()?.annees.find((a) => a.active)?.libelle,
  );
  /** Inscription de l'année active : c'est elle qui autorise la carte. */
  protected readonly inscription = computed(() =>
    this.fiche()?.solde.annees.find((a) => a.annee === this.anneeActive()),
  );
  protected readonly nom = computed(() => {
    const e = this.fiche()?.etudiant;
    return e ? [e.nom, e.postnom, e.prenom].filter(Boolean).join(' ') : '';
  });

  constructor() {
    effect(() => this.charger(Number(this.etudiant()) || null));
    inject(DestroyRef).onDestroy(() => {
      this.chargement?.unsubscribe();
      URL.revokeObjectURL(this.photo());
      URL.revokeObjectURL(this.adressePdf);
    });
  }

  protected choisir(etudiant: number | null): void {
    this.recherche.setValue('');
    this.router.navigate([], { queryParams: { etudiant } });
  }

  protected async choisirPhoto(fichier: File | undefined): Promise<void> {
    if (!fichier) {
      return;
    }
    this.erreur.set('');
    this.info.set('');
    try {
      this.aRecadrer.set(await preparerPhoto(fichier, 1600));
      this.ouvrir('photo');
    } catch {
      this.erreur.set('Ce fichier n’est pas une photo lisible. Choisissez une image JPG ou PNG.');
    }
  }

  protected envoyerPhoto(photo: Blob): void {
    this.executer(
      (id) => this.cartes.envoyerPhoto(id, photo),
      () => {
        this.fermer();
        this.afficherPhoto(photo);
        this.info.set('La photo est enregistrée.');
      },
    );
  }

  protected creer(): void {
    this.executer(
      (id) => this.cartes.creer(id),
      ({ pin }) => {
        this.montrerPin(pin);
        this.actualiser();
      },
    );
  }

  protected nouveauPin(): void {
    this.executer(
      (id) => this.cartes.nouveauPin(id),
      ({ pin }) => this.montrerPin(pin),
    );
  }

  protected ouvrirPdf(): void {
    this.executer(
      (id) => this.cartes.pdf(id),
      (pdf) => {
        URL.revokeObjectURL(this.adressePdf);
        this.adressePdf = URL.createObjectURL(pdf);
        if (!window.open(this.adressePdf)) {
          this.erreur.set(
            'Le navigateur a bloqué l’ouverture du PDF. Autorisez-la, puis réessayez.',
          );
        }
      },
    );
  }

  protected ouvrir(fenetre: Fenetre): void {
    this.fenetre.set(fenetre);
    if (!this.dialogue().nativeElement.open) {
      this.dialogue().nativeElement.showModal();
    }
  }

  protected fermer(): void {
    this.dialogue().nativeElement.close();
  }

  /** Appelée à chaque fermeture, y compris avec la touche Échap : le PIN ne reste pas en mémoire. */
  protected vider(): void {
    this.pin.set('');
    this.aRecadrer.set(null);
  }

  private montrerPin(pin: string): void {
    this.pin.set(pin);
    this.ouvrir('pin');
  }

  private charger(id: number | null): void {
    this.chargement?.unsubscribe();
    this.fiche.set(null);
    this.afficherPhoto(null);
    this.info.set('');
    this.erreur.set('');
    if (id) {
      this.chargement = this.etudiants
        .fiche(id)
        .pipe(
          switchMap((fiche) => {
            this.fiche.set(fiche);
            return fiche.etudiant.photo ? this.cartes.photo(id) : EMPTY;
          }),
        )
        .subscribe({
          next: (photo) => this.afficherPhoto(photo),
          error: (e: HttpErrorResponse) => {
            // Une photo effacée du disque n'empêche pas de travailler : on la redemande
            if (!this.fiche()) {
              this.erreur.set(messageErreur(e));
            }
          },
        });
    }
  }

  /** Relit la fiche sans vider la page, pour afficher la nouvelle carte. */
  private actualiser(): void {
    const id = this.fiche()?.etudiant.id;
    if (id) {
      this.chargement = this.etudiants.fiche(id).subscribe({
        next: (fiche) => this.fiche.set(fiche),
        error: (e: HttpErrorResponse) => this.erreur.set(messageErreur(e)),
      });
    }
  }

  private afficherPhoto(photo: Blob | null): void {
    this.photo.update((ancienne) => {
      URL.revokeObjectURL(ancienne);
      return photo ? URL.createObjectURL(photo) : '';
    });
  }

  private executer<T>(operation: (id: number) => Observable<T>, succes: (reponse: T) => void) {
    const id = this.fiche()?.etudiant.id;
    if (!id || this.enCours()) {
      return;
    }
    this.enCours.set(true);
    this.info.set('');
    this.erreur.set('');
    operation(id).subscribe({
      next: (reponse) => {
        this.enCours.set(false);
        succes(reponse);
      },
      error: (e: HttpErrorResponse) => {
        this.enCours.set(false);
        this.fermer();
        this.erreur.set(messageErreur(e));
      },
    });
  }

  private echec(e: HttpErrorResponse) {
    this.erreur.set(messageErreur(e));
    return EMPTY;
  }
}
