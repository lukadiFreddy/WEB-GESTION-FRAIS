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

export type StatutReleve =
  'conforme' | 'montant' | 'non_enregistre' | 'annule' | 'double' | 'absent';

/** Le relevé de la banque comparé aux paiements. */
export interface Releve {
  /** Période couverte par le relevé, vide si aucune date n'est lisible */
  du: string | null;
  au: string | null;
  /** Lignes sans numéro ou sans montant reçu : totaux, retraits… */
  ignorees: number;
  lignes: {
    /** Vide pour un paiement que la banque n'a pas */
    ligne: number | null;
    numero: string;
    montant: number | null;
    date: string | null;
    libelle: string | null;
    statut: StatutReleve;
    paiement: {
      numero: string;
      montant: number;
      date: string;
      etudiant: string;
      matricule: string;
    } | null;
  }[];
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

  verifierReleve(fichier: File): Observable<Releve> {
    const donnees = new FormData();
    donnees.append('releve', fichier);
    return this.http.post<Releve>(`${this.url}/releves/verifier`, donnees);
  }

  annuler(id: number, motif: string): Observable<unknown> {
    return this.http.post(`${this.url}/paiements/${id}/annuler`, { motif_annulation: motif });
  }
}
