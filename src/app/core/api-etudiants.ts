import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export type TypeFrais = 'inscription' | 'reinscription' | 'tranche1' | 'tranche2';
export type Statut = 'nouveau' | 'ancien';

export interface Annee {
  id: number;
  libelle: string;
  active: boolean;
}

export interface Referentiels {
  annees: Annee[];
  promotions: { id: number; code: string; active?: boolean }[];
  frais: { annee_academique_id: number; promotion_id: number; type: TypeFrais; montant: string }[];
}

export interface Identite {
  nom: string;
  postnom: string | null;
  prenom: string | null;
  sexe: 'M' | 'F';
  telephone: string | null;
  date_naissance: string | null;
  /** Quartier et commune : « Cliniques, Gombe » */
  residence: string | null;
  avenue: string | null;
}

export interface Etudiant extends Identite {
  id: number;
  matricule: string;
  inscriptions: {
    id: number;
    statut: Statut;
    created_at: string;
    annee: Annee;
    promotion: { code: string };
  }[];
}

export interface Paiement {
  id: number;
  numero_bordereau: string;
  montant: string;
  date_operation: string;
  annule_le: string | null;
  motif_annulation: string | null;
}

export interface SoldeAnnee {
  annee: string;
  promotion: string;
  postes: { type: TypeFrais; du: number; paye: number; reste: number }[];
  reste_total: number;
  carte_imprimable: boolean;
}

export interface Fiche {
  etudiant: Identite & {
    id: number;
    matricule: string;
    photo: string | null;
    paiements: Paiement[];
  };
  solde: { annees: SoldeAnnee[]; excedent: number };
  carte: { id: number; created_at: string } | null;
}

export const TITRES_FRAIS: Record<TypeFrais, string> = {
  inscription: 'Inscription',
  reinscription: 'Réinscription',
  tranche1: '1re tranche',
  tranche2: '2e tranche',
};

export interface Page<T> {
  data: T[];
  current_page: number;
  last_page: number;
  total: number;
}

export interface Criteres {
  q: string;
  promotion_id: string;
  /** Statut et dates de l'inscription dans l'année active */
  statut?: '' | Statut;
  du?: string;
  au?: string;
  page: number;
}

@Service()
export class ApiEtudiants {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/etudiants`;

  /** Années, promotions et montants : ce qu'il faut pour remplir les listes de choix. */
  referentiels(): Observable<Referentiels> {
    return this.http.get<Referentiels>(`${environment.apiUrl}/referentiels`);
  }

  /** Communes et quartiers proposés pour l'adresse. */
  lieux(): Observable<string[]> {
    return this.http.get<string[]>(`${environment.apiUrl}/lieux`);
  }

  lister(criteres: Criteres): Observable<Page<Etudiant>> {
    return this.http.get<Page<Etudiant>>(this.url, { params: { ...criteres } });
  }

  creer(etudiant: Identite & { promotion_id: number; statut: Statut }): Observable<Etudiant> {
    return this.http.post<Etudiant>(this.url, etudiant);
  }

  fiche(id: number): Observable<Fiche> {
    return this.http.get<Fiche>(`${this.url}/${id}`);
  }

  modifier(id: number, identite: Identite): Observable<unknown> {
    return this.http.put(`${this.url}/${id}`, identite);
  }

  reinscrire(
    id: number,
    inscription: { annee_academique_id: number; promotion_id: number; statut: Statut },
  ): Observable<unknown> {
    return this.http.post(`${this.url}/${id}/inscriptions`, inscription);
  }
}
