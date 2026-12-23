import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Fiche, Page, Paiement } from './api-etudiants';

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

/** Une ligne de l'historique : le paiement, son étudiant et qui l'a enregistré. */
export interface PaiementDetaille extends Paiement {
  date_valeur: string | null;
  motif: string | null;
  remettant: string | null;
  image: string | null;
  created_at: string;
  etudiant: {
    id: number;
    matricule: string;
    nom: string;
    postnom: string | null;
    prenom: string | null;
  };
  agent: { name: string };
  annulateur: { name: string } | null;
}

export interface CriteresPaiements {
  q: string;
  etat: '' | 'valide' | 'annule';
  du: string;
  au: string;
  page: number;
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

  /** `recu` : la somme des paiements valides qui correspondent à la recherche. */
  lister(criteres: CriteresPaiements): Observable<Page<PaiementDetaille> & { recu: number }> {
    return this.http.get<Page<PaiementDetaille> & { recu: number }>(`${this.url}/paiements`, {
      params: { ...criteres },
    });
  }

  /** La photo passe par HttpClient : une balise image n'enverrait pas le jeton de connexion. */
  photo(id: number): Observable<Blob> {
    return this.http.get(`${this.url}/paiements/${id}/image`, { responseType: 'blob' });
  }

  annuler(id: number, motif: string): Observable<unknown> {
    return this.http.post(`${this.url}/paiements/${id}/annuler`, { motif_annulation: motif });
  }
}
