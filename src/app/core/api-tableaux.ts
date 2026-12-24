import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Periode } from '../partage/periode/periode';
import { TypeFrais } from './api-etudiants';

/** Une valeur par jour ou par mois, selon la longueur de la période. */
interface Evolution {
  periode: Periode & { pas: 'jour' | 'mois' };
  evolution: { date: string; valeur: number }[];
}

export interface TableauEtudiants extends Evolution {
  annee: string;
  total: number;
  nouveaux: number;
  anciens: number;
  femmes: number;
  hommes: number;
  en_regle: number;
  soldes: number;
  partiels: number;
  sans_paiement: number;
  promotions: { code: string; total: number; nouveaux: number }[];
  derniers: { id: number; matricule: string; nom: string; promotion: string; date: string }[];
}

export interface TableauPaiements extends Evolution {
  annee: string;
  attendu: number;
  recu: number;
  promotions: { code: string; attendu: number; recu: number }[];
  frais: { type: TypeFrais; attendu: number; recu: number }[];
  periode: Evolution['periode'] & {
    recu: number;
    nombre: number;
    annules: number;
    montant_annule: number;
  };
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

export interface TableauCartes extends Evolution {
  annee: string;
  total: number;
  delivrees: number;
  a_delivrer: number;
  non_autorisees: number;
  remplacees: number;
  promotions: { code: string; delivrees: number; a_delivrer: number; total: number }[];
  attente: LigneCarte[];
  dernieres: (LigneCarte & { date: string })[];
}

export interface TableauParametres {
  annee: string;
  annees: number;
  promotions_actives: number;
  promotions_inactives: number;
  sans_montants: string[]; // codes des promotions sans leurs 4 montants
  montants: { code: string; nouveau: number; ancien: number }[];
  comptes_actifs: number;
  comptes_inactifs: number;
  connectes: number;
  roles: { nom: string; actifs: number; inactifs: number }[];
  nombre_roles: number;
  telephones: number;
  telephones_attendus: number;
  /** null si on ne gère pas les comptes */
  activites: { id: number; nom: string; role: string; date: string }[] | null;
}

/** Les chiffres des tableaux de bord. */
@Service()
export class ApiTableaux {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/tableau-de-bord`;

  etudiants(periode: Periode): Observable<TableauEtudiants> {
    return this.http.get<TableauEtudiants>(`${this.url}/etudiants`, { params: { ...periode } });
  }

  paiements(periode: Periode): Observable<TableauPaiements> {
    return this.http.get<TableauPaiements>(`${this.url}/paiements`, { params: { ...periode } });
  }

  cartes(periode: Periode): Observable<TableauCartes> {
    return this.http.get<TableauCartes>(`${this.url}/cartes`, { params: { ...periode } });
  }

  parametres(): Observable<TableauParametres> {
    return this.http.get<TableauParametres>(`${this.url}/parametres`);
  }
}
