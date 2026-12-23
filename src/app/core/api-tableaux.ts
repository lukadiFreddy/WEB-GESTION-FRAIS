import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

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

/** Les chiffres des tableaux de bord. */
@Service()
export class ApiTableaux {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/tableau-de-bord`;

  etudiants(): Observable<TableauEtudiants> {
    return this.http.get<TableauEtudiants>(`${this.url}/etudiants`);
  }
}
