import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { EMPTY, catchError, debounceTime, switchMap } from 'rxjs';
import {
  ApiMessages,
  CriteresMessages,
  Destinataires,
  Message,
  NouveauMessage,
} from '../../core/api-messages';
import { messageErreur } from '../../core/erreur';
import { Icone } from '../../partage/icone/icone';

const NON_VIDE = Validators.pattern(/\S/);

@Component({
  imports: [DatePipe, Icone, ReactiveFormsModule],
  selector: 'app-messages',
  styleUrl: './messages.scss',
  templateUrl: './messages.html',
})
export class Messages {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly fenetre = viewChild.required<ElementRef<HTMLDialogElement>>('fenetre');
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly api = inject(ApiMessages);
  protected readonly info = signal('');
  protected readonly erreurPage = signal('');
  protected readonly erreur = signal('');
  protected readonly enCours = signal(false);

  protected readonly mode = signal<'voir' | 'ecrire' | 'supprimer'>('voir');
  protected readonly choisi = signal<Message | null>(null);
  protected readonly destinataires = signal<Destinataires>({ utilisateurs: [], roles: [] });

  protected readonly formulaire = this.fb.group({
    // « tous », « role-3 » ou « utilisateur-12 »
    vers: ['', Validators.required],
    titre: ['', [Validators.required, NON_VIDE]],
    contenu: ['', [Validators.required, NON_VIDE]],
    important: false,
  });

  protected readonly boite = signal<CriteresMessages['boite']>('recus');
  protected readonly filtres = this.fb.group({
    q: '',
    type: '' as CriteresMessages['type'],
    du: '',
    au: '',
  });
  private readonly criteres = signal<CriteresMessages>({
    ...this.filtres.getRawValue(),
    boite: 'recus',
    page: 1,
  });
  protected readonly filtree = computed(() => {
    const { q, type, du, au } = this.criteres();
    return [q, type, du, au].some(Boolean);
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
    this.filtres.valueChanges.pipe(debounceTime(300), takeUntilDestroyed()).subscribe(() => {
      this.criteres.set({ ...this.filtres.getRawValue(), boite: this.boite(), page: 1 });
    });
    // Message choisi dans la cloche : ?ouvrir=12
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((parametres) => {
      const id = Number(parametres.get('ouvrir'));
      if (id) {
        this.lire(id);
        this.router.navigate([], { replaceUrl: true });
      }
    });
  }

  protected changerBoite(boite: CriteresMessages['boite']): void {
    this.boite.set(boite);
    this.info.set('');
    this.filtres.reset({}, { emitEvent: false });
    this.criteres.set({ ...this.filtres.getRawValue(), boite, page: 1 });
  }

  protected effacer(): void {
    this.filtres.reset();
  }

  protected allerA(page: number): void {
    this.criteres.update((criteres) => ({ ...criteres, page }));
  }

  protected voir(message: Message): void {
    if (this.boite() === 'recus') {
      this.lire(message.id);
    } else {
      this.ouvrir('voir', message);
    }
  }

  protected ecrire(): void {
    this.preparer('', '');
  }

  protected repondre(message: Message): void {
    const titre = message.titre.startsWith('Rép. : ') ? message.titre : `Rép. : ${message.titre}`;
    this.preparer(`utilisateur-${message.auteur_id}`, titre.slice(0, 120));
  }

  protected demanderSuppression(message: Message): void {
    this.ouvrir('supprimer', message);
  }

  protected fermer(): void {
    this.fenetre().nativeElement.close();
  }

  protected suivreLien(lien: string): void {
    this.fermer();
    this.router.navigateByUrl(lien);
  }

  protected toutLire(): void {
    this.api.toutLire().subscribe({
      next: () => {
        this.info.set('Tous les messages sont marqués comme lus.');
        this.relire();
      },
      error: (e: HttpErrorResponse) => this.erreurPage.set(messageErreur(e)),
    });
  }

  protected envoyer(): void {
    if (this.enCours()) {
      return;
    }
    if (this.formulaire.invalid) {
      this.formulaire.markAllAsTouched();
      this.erreur.set('Choisissez un destinataire, puis écrivez l’objet et le message.');
      return;
    }

    const { vers, ...message } = this.formulaire.getRawValue();
    const [type, id] = vers.split('-');
    this.enCours.set(true);
    this.erreur.set('');
    this.api
      .envoyer({
        ...message,
        vers: type as NouveauMessage['vers'],
        destinataire_id: id ? Number(id) : null,
      })
      .subscribe({
        next: ({ destinataires }) => this.reussir(`Message envoyé : ${destinataires}.`),
        error: (e: HttpErrorResponse) => this.echouer(e),
      });
  }

  protected supprimer(): void {
    const message = this.choisi();
    if (!message || this.enCours()) {
      return;
    }
    this.enCours.set(true);
    this.api.supprimer(message.id).subscribe({
      next: () => this.reussir('Le message est supprimé de votre boîte.'),
      error: (e: HttpErrorResponse) => this.echouer(e),
    });
  }

  private lire(id: number): void {
    this.api.lire(id).subscribe({
      next: (message) => {
        this.ouvrir('voir', message);
        this.relire();
      },
      error: (e: HttpErrorResponse) =>
        this.erreurPage.set(
          e.status === 404 ? 'Ce message n’est plus dans votre boîte.' : messageErreur(e),
        ),
    });
  }

  private preparer(vers: string, titre: string): void {
    // La liste arrive avant l'ouverture : le destinataire d'une réponse est déjà choisi
    this.api.destinataires().subscribe({
      next: (destinataires) => {
        this.destinataires.set(destinataires);
        const connu = destinataires.utilisateurs.some((u) => `utilisateur-${u.id}` === vers);
        this.formulaire.reset({ vers: connu ? vers : '', titre });
        this.ouvrir('ecrire', null);
      },
      error: (e: HttpErrorResponse) => this.erreurPage.set(messageErreur(e)),
    });
  }

  private ouvrir(mode: 'voir' | 'ecrire' | 'supprimer', message: Message | null): void {
    this.mode.set(mode);
    this.choisi.set(message);
    this.info.set('');
    this.erreur.set('');
    const fenetre = this.fenetre().nativeElement;
    if (!fenetre.open) {
      fenetre.showModal();
    }
  }

  private reussir(texte: string): void {
    this.enCours.set(false);
    this.fermer();
    this.info.set(texte);
    this.relire();
  }

  private echouer(e: HttpErrorResponse): void {
    this.enCours.set(false);
    this.erreur.set(messageErreur(e));
  }

  /** Même recherche, même page, avec les nouveaux états. */
  private relire(): void {
    this.criteres.update((criteres) => ({ ...criteres }));
  }
}
