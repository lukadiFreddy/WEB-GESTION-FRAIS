import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Montants, Promotion } from './api-promotions';

export interface Annee {
  id: number;
  libelle: string; // 2026-2027
  active: boolean;
  inscriptions_count: number;
  recu: number;
}

@Service()
export class ApiAnnees {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/annees`;

  lister(): Observable<Annee[]> {
    return this.http.get<Annee[]>(this.url);
  }

  creer(libelle: string): Observable<unknown> {
    return this.http.post(this.url, { libelle });
  }

  modifier(id: number, libelle: string): Observable<unknown> {
    return this.http.put(`${this.url}/${id}`, { libelle });
  }

  activer(id: number): Observable<unknown> {
    return this.http.put(`${this.url}/${id}/activer`, {});
  }

  supprimer(id: number): Observable<unknown> {
    return this.http.delete(`${this.url}/${id}`);
  }

  /** Les promotions, avec leurs montants et leurs étudiants de cette année. */
  montants(annee: number): Observable<Promotion[]> {
    return this.http.get<Promotion[]>(`${this.url}/${annee}/frais`);
  }

  fixerMontants(annee: number, promotion: number, montants: Montants): Observable<unknown> {
    return this.http.put(`${this.url}/${annee}/frais/${promotion}`, { montants });
  }
}
