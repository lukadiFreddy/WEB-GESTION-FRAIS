import { Component, inject } from '@angular/core';
import { Auth } from '../../core/auth';

@Component({
  imports: [],
  selector: 'app-accueil',
  styleUrl: './accueil.scss',
  templateUrl: './accueil.html',
})
export class Accueil {
  protected readonly auth = inject(Auth);
}
