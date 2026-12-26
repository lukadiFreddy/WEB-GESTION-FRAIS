import { Component, DestroyRef, inject } from '@angular/core';
import { Auth } from '../../core/auth';
import { Icone } from '../../partage/icone/icone';

const DUREE = 5000; // la même durée que la barre dans bienvenue.scss

/** Message affiché juste après la connexion ; il disparaît tout seul. */
@Component({
  imports: [Icone],
  selector: 'app-bienvenue',
  styleUrl: './bienvenue.scss',
  templateUrl: './bienvenue.html',
  host: { role: 'status' },
})
export class Bienvenue {
  protected readonly auth = inject(Auth);
  protected readonly salut = new Date().getHours() < 18 ? 'Bonjour' : 'Bonsoir';

  constructor() {
    const minuterie = setTimeout(() => this.fermer(), DUREE);
    inject(DestroyRef).onDestroy(() => clearTimeout(minuterie));
  }

  protected fermer(): void {
    this.auth.bienvenue.set(false);
  }
}
