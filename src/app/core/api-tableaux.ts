import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { TypeFrais } from './api-etudiants';

export interface TableauEtudiants {
  annee: string;
  total: number;
  nouveaux: number;
  anciens: number;
  femmes: number;
  hommes: number;
  en_regle: number;
  promotions: { code: string; total: number }[];
  derniers: { id: number; matricule: string; nom: string; promotion: string; date: string }[];
}

export interface TableauPaiements {
  annee: string;
  attendu: number;
  recu: number;
  promotions: { code: string; attendu: number; recu: number }[];
  frais: { type: TypeFrais; attendu: number; recu: number }[];
  mois: { mois: string; montant: number; nombre: number }[];
  derniers: {
    id: number;
    etudiant_id: number;
    nom: string;
    numero_bordereau: string;
    montant: number;
    date: string;
  }[];
}

interface LigneCarte {
  id: number;
  matricule: string;
  nom: string;
  promotion: string;
}

export interface TableauCartes {
  annee: string;
  total: number;
  delivrees: number;
  a_delivrer: number;
  non_autorisees: number;
  promotions: { code: string; delivrees: number; total: number }[];
  attente: LigneCarte[];
  dernieres: (LigneCarte & { date: string })[];
}

/** Les chiffres des tableaux de bord. */
@Service()
export class ApiTableaux {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/tableau-de-bord`;

  etudiants(): Observable<TableauEtudiants> {
    return this.http.get<TableauEtudiants>(`${this.url}/etudiants`);
  }

  paiements(): Observable<TableauPaiements> {
    return this.http.get<TableauPaiements>(`${this.url}/paiements`);
  }

  cartes(): Observable<TableauCartes> {
    return this.http.get<TableauCartes>(`${this.url}/cartes`);
  }
}
