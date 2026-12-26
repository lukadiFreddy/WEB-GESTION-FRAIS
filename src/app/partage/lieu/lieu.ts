import { Component, computed, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { catchError, of } from 'rxjs';
import { ApiEtudiants } from '../../core/api-etudiants';

const MAXIMUM = 8;

/**
 * Commune et quartier : la liste se réduit à chaque lettre tapée.
 * Un lieu absent de la liste est accepté tel qu'il est écrit (autre ville, nouveau quartier).
 */
@Component({
  selector: 'app-lieu',
  templateUrl: './lieu.html',
  styleUrl: './lieu.scss',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: Lieu, multi: true }],
})
export class Lieu implements ControlValueAccessor {
  readonly champId = input.required<string>();

  protected readonly texte = signal('');
  protected readonly bloque = signal(false);
  protected readonly ouvert = signal(false);
  /** Proposition visée avec les flèches du clavier, -1 si aucune */
  protected readonly visee = signal(-1);

  // Sans la liste (panne du réseau), le champ reste utilisable à la main
  private readonly lieux = toSignal(
    inject(ApiEtudiants)
      .lieux()
      .pipe(catchError(() => of([]))),
    { initialValue: [] as string[] },
  );
  private readonly index = computed(() =>
    this.lieux().map((lieu) => ({ lieu, cle: simplifier(lieu) })),
  );

  protected readonly propositions = computed(() => {
    const cherche = simplifier(this.texte());
    if (!cherche) {
      return [];
    }
    const mots = cherche.split(' ');
    return this.index()
      .filter(({ cle }) => mots.every((mot) => cle.includes(mot)))
      .map(({ lieu, cle }) => ({ lieu, rang: rang(cle, cherche) }))
      .sort((a, b) => a.rang - b.rang)
      .slice(0, MAXIMUM)
      .map(({ lieu }) => lieu);
  });

  private changer: (valeur: string) => void = () => {};
  private toucher: () => void = () => {};

  protected saisir(texte: string): void {
    this.texte.set(texte);
    this.visee.set(-1);
    this.ouvert.set(true);
    this.changer(texte);
  }

  protected choisir(lieu: string): void {
    this.saisir(lieu);
    this.ouvert.set(false);
  }

  protected clavier(e: KeyboardEvent): void {
    const total = this.propositions().length;
    if (!this.ouvert() || !total) {
      return;
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const pas = e.key === 'ArrowDown' ? 1 : -1;
      this.visee.update((v) => (v < 0 && pas < 0 ? total - 1 : (v + pas + total) % total));
    } else if (e.key === 'Enter' && this.visee() >= 0) {
      e.preventDefault(); // Entrée choisit le lieu, sans envoyer le formulaire
      this.choisir(this.propositions()[this.visee()]);
    } else if (e.key === 'Escape') {
      e.preventDefault(); // ferme la liste, pas la fenêtre
      this.ouvert.set(false);
    }
  }

  protected quitter(): void {
    this.ouvert.set(false);
    this.toucher();
  }

  writeValue(valeur: string | null): void {
    this.texte.set(valeur ?? '');
    this.ouvert.set(false);
  }

  registerOnChange(changer: (valeur: string) => void): void {
    this.changer = changer;
  }

  registerOnTouched(toucher: () => void): void {
    this.toucher = toucher;
  }

  setDisabledState(bloque: boolean): void {
    this.bloque.set(bloque);
  }
}

/** Sans accents, tirets ni majuscules : « mont ngafula » trouve « Mont-Ngafula ». */
function simplifier(texte: string): string {
  return texte
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** D'abord les lieux qui commencent par le texte, puis ceux dont un mot commence par lui. */
function rang(cle: string, cherche: string): number {
  return cle.startsWith(cherche) ? 0 : cle.includes(` ${cherche}`) ? 1 : 2;
}
