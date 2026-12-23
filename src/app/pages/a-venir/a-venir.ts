import { Component, input } from '@angular/core';

/** Page provisoire : remplacée par la vraie page à chaque étape. */
@Component({
  imports: [],
  selector: 'app-a-venir',
  styleUrl: './a-venir.scss',
  templateUrl: './a-venir.html',
})
export class AVenir {
  readonly titre = input('');
  readonly description = input('');
}
