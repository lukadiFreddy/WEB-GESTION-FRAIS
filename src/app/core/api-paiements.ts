import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Fiche, Paiement } from './api-etudiants';

/** Ce que l'API a pu lire sur la photo : null pour un champ illisible. */
export interface Lecture {
  champs: {
    numero_bordereau: string | null;
    montant: number | null;
    devise: 'USD' | 'CDF' | null;
    date_operation: string | null;
    date_valeur: string | null;
    motif: string | null;
    remettant: string | null;
  };
  deja_utilise: boolean;
}

@Service()
export class ApiPaiements {
  private readonly http = inject(HttpClient);
  private readonly url = environment.apiUrl;

  /** Lit la photo du bordereau. Rien n'est enregistré. */
  lire(image: Blob): Observable<Lecture> {
    const donnees = new FormData();
    donnees.append('image', image, 'bordereau.jpg');
    return this.http.post<Lecture>(`${this.url}/bordereaux/lire`, donnees);
  }

  enregistrer(
    valeurs: Record<string, string>,
    image: Blob | null,
  ): Observable<{ paiement: Paiement; solde: Fiche['solde'] }> {
    const donnees = new FormData();
    for (const [champ, valeur] of Object.entries(valeurs)) {
      donnees.append(champ, valeur);
    }
    if (image) {
      donnees.append('image', image, 'bordereau.jpg');
    }
    return this.http.post<{ paiement: Paiement; solde: Fiche['solde'] }>(
      `${this.url}/paiements`,
      donnees,
    );
  }
}
