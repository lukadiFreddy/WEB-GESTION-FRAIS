import { Directive } from '@angular/core';

/**
 * Le champ refuse tout ce qui n'est pas un chiffre, au clavier comme au collage.
 * Un montant (type number) accepte aussi la virgule et le point.
 */
@Directive({
  selector: 'input[appChiffres]',
  host: { '(beforeinput)': 'filtrer($event)' },
})
export class Chiffres {
  protected filtrer(evenement: InputEvent): void {
    const montant = (evenement.target as HTMLInputElement).type === 'number';
    const refuses = montant ? /[^0-9.,]/ : /[^0-9]/;
    if (evenement.data && refuses.test(evenement.data)) {
      evenement.preventDefault();
    }
  }
}
