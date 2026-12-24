import { Component, input, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

/** À mettre sur le champ du formulaire : vide, ou +243 suivi de 9 chiffres. */
export const TELEPHONE_VALIDE = /^\+243\d{9}$/;

/** Numéro congolais : +243 est déjà écrit, on tape seulement les 9 chiffres. */
@Component({
  selector: 'app-telephone',
  template: `
    <span class="prefixe">+243</span>
    <input
      #champ
      type="tel"
      inputmode="numeric"
      autocomplete="off"
      placeholder="812 345 678"
      [id]="champId()"
      [value]="affiche()"
      [disabled]="bloque()"
      (input)="saisir(champ)"
      (blur)="quitter()"
    />
  `,
  styles: `
    :host {
      display: flex;
    }

    .prefixe {
      display: grid;
      place-items: center;
      padding: 0.15rem 0.9rem 0;
      border: 1px solid var(--bordure);
      border-right: 0;
      border-radius: var(--rayon) 0 0 var(--rayon);
      background: var(--survol);
      font-weight: 600;
    }

    input {
      flex: 1;
      min-width: 0;
      border-radius: 0 var(--rayon) var(--rayon) 0;
      font-variant-numeric: tabular-nums;
    }

    :host(.ng-invalid.ng-touched) :is(input, .prefixe) {
      border-color: var(--rouge);
    }
  `,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: Telephone, multi: true }],
})
export class Telephone implements ControlValueAccessor {
  readonly champId = input.required<string>();

  protected readonly affiche = signal('');
  protected readonly bloque = signal(false);
  protected quitter: () => void = () => {};
  private changer: (valeur: string) => void = () => {};

  protected saisir(champ: HTMLInputElement): void {
    const chiffres = nettoyer(champ.value);
    champ.value = grouper(chiffres);
    this.affiche.set(champ.value);
    this.changer(chiffres && `+243${chiffres}`);
  }

  writeValue(valeur: string | null): void {
    this.affiche.set(grouper(nettoyer(valeur ?? '')));
  }

  registerOnChange(changer: (valeur: string) => void): void {
    this.changer = changer;
  }

  registerOnTouched(quitter: () => void): void {
    this.quitter = quitter;
  }

  setDisabledState(bloque: boolean): void {
    this.bloque.set(bloque);
  }
}

/** Garde les 9 chiffres utiles : 0812…, 243812… et +243 812… donnent le même numéro. */
function nettoyer(texte: string): string {
  return texte
    .replace(/\D/g, '')
    .replace(/^(00)?243/, '')
    .replace(/^0+/, '')
    .slice(0, 9);
}

/** 812345678 devient 812 345 678 */
function grouper(chiffres: string): string {
  return chiffres.replace(/(\d{3})(?=\d)/g, '$1 ');
}
