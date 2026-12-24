import { DatePipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  DestroyRef,
  ElementRef,
  inject,
  computed,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { EMPTY, Subscription, catchError, debounceTime, switchMap } from 'rxjs';
import { ApiPaiements, CriteresPaiements, PaiementDetaille } from '../../../core/api-paiements';
import { Auth } from '../../../core/auth';
import { messageErreur } from '../../../core/erreur';
import { Icone } from '../../../partage/icone/icone';
import { Peut } from '../../../partage/peut/peut';

@Component({
  imports: [DatePipe, DecimalPipe, Icone, Peut, ReactiveFormsModule, RouterLink],
  selector: 'app-historique',
  styleUrl: './historique.scss',
  templateUrl: './historique.html',
})
export class Historique {
  private readonly api = inject(ApiPaiements);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly fenetre = viewChild.required<ElementRef<HTMLDialogElement>>('fenetre');
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private chargementPhoto?: Subscription;

  protected readonly auth = inject(Auth);
  protected readonly info = signal('');
  protected readonly erreurPage = signal('');
  protected readonly erreur = signal('');
  protected readonly enCours = signal(false);

  protected readonly choisi = signal<PaiementDetaille | null>(null);
  protected readonly annulation = signal(false); // false : la fenêtre montre le bordereau
  protected readonly photo = signal('');
  protected readonly erreurPhoto = signal('');
  protected readonly formulaire = this.fb.group({
    motif: ['', [Validators.required, Validators.pattern(/^\s*\S.{3,}\S\s*$/)]],
  });

  protected readonly filtres = this.fb.group({
    // Recherche déjà remplie quand on vient de la fiche d'un étudiant : ?q=matricule
    q: this.route.snapshot.queryParamMap.get('q') ?? '',
    etat: '' as CriteresPaiements['etat'],
    du: '',
    au: '',
  });
  private readonly criteres = signal<CriteresPaiements>({
    ...this.filtres.getRawValue(),
    page: 1,
  });
  protected readonly filtree = computed(() => {
    const { page, ...filtres } = this.criteres();
    return Object.values(filtres).some(Boolean);
  });

  // switchMap : seule la dernière recherche compte, même si une ancienne répond après
  protected readonly page = toSignal(
    toObservable(this.criteres).pipe(
      switchMap((criteres) => {
        this.erreurPage.set('');
        return this.api.lister(criteres).pipe(
          catchError((e: HttpErrorResponse) => {
            this.erreurPage.set(messageErreur(e));
            return EMPTY;
          }),
        );
      }),
    ),
  );

  constructor() {
    // On attend une petite pause dans la frappe avant de chercher
    this.filtres.valueChanges.pipe(debounceTime(300), takeUntilDestroyed()).subscribe(() => {
      this.info.set('');
      this.criteres.set({ ...this.filtres.getRawValue(), page: 1 });
    });
    inject(DestroyRef).onDestroy(() => this.viderPhoto());
  }

  protected effacer(): void {
    this.filtres.setValue({ q: '', etat: '', du: '', au: '' });
    this.router.navigate([], { replaceUrl: true }); // enlève aussi ?q= de l'adresse
  }

  protected allerA(page: number): void {
    this.criteres.update((criteres) => ({ ...criteres, page }));
  }

  protected nom({ etudiant: e }: PaiementDetaille): string {
    return [e.nom, e.postnom, e.prenom].filter(Boolean).join(' ');
  }

  protected voir(paiement: PaiementDetaille): void {
    this.ouvrir(paiement, false);
    if (paiement.image) {
      this.chargementPhoto = this.api.photo(paiement.id).subscribe({
        next: (image) => this.photo.set(URL.createObjectURL(image)),
        error: () => this.erreurPhoto.set('La photo n’a pas pu être chargée.'),
      });
    }
  }

  protected demanderAnnulation(paiement: PaiementDetaille): void {
    this.formulaire.reset();
    this.ouvrir(paiement, true);
  }

  protected fermer(): void {
    this.fenetre().nativeElement.close();
  }

  /** Appelée à chaque fermeture, y compris avec la touche Échap. */
  protected viderPhoto(): void {
    this.chargementPhoto?.unsubscribe();
    URL.revokeObjectURL(this.photo());
    this.photo.set('');
  }

  protected annuler(): void {
    const paiement = this.choisi();
    if (!paiement || this.enCours()) {
      return;
    }
    if (this.formulaire.invalid) {
      this.formulaire.markAllAsTouched();
      this.erreur.set('Expliquez la raison en 5 caractères au moins.');
      return;
    }

    this.enCours.set(true);
    this.erreur.set('');
    this.api.annuler(paiement.id, this.formulaire.getRawValue().motif.trim()).subscribe({
      next: () => {
        this.enCours.set(false);
        this.info.set(
          `Le paiement ${paiement.numero_bordereau} est annulé. Le solde de l’étudiant est recalculé.`,
        );
        this.fermer();
        // Même recherche, même page, avec le nouvel état
        this.criteres.update((criteres) => ({ ...criteres }));
      },
      error: (e: HttpErrorResponse) => {
        this.enCours.set(false);
        this.erreur.set(messageErreur(e));
      },
    });
  }

  private ouvrir(paiement: PaiementDetaille, annulation: boolean): void {
    this.choisi.set(paiement);
    this.annulation.set(annulation);
    this.info.set('');
    this.erreur.set('');
    this.erreurPhoto.set('');
    this.fenetre().nativeElement.showModal();
  }
}
