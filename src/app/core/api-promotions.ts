import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface Promotion {
  id: number;
  code: string;
  nom: string | null;
  active: boolean;
  inscriptions_count: number;
  frais: { type: keyof Montants; montant: string }[]; // montants de l'année active
}

export interface Montants {
  inscription: number;
  reinscription: number;
  tranche1: number;
  tranche2: number;
}

/** Les 4 montants à fixer, dans l'ordre où ils s'affichent. */
export const POSTES: { cle: keyof Montants; titre: string }[] = [
  { cle: 'inscription', titre: 'Inscription (nouveau)' },
  { cle: 'reinscription', titre: 'Réinscription (ancien)' },
  { cle: 'tranche1', titre: '1re tranche' },
  { cle: 'tranche2', titre: '2e tranche' },
];

@Service()
export class ApiPromotions {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/promotions`;

  lister(): Observable<Promotion[]> {
    return this.http.get<Promotion[]>(this.url);
  }

  creer(promotion: { code: string; nom: string | null; montants: Montants }): Observable<unknown> {
    return this.http.post(this.url, promotion);
  }

  modifier(
    id: number,
    valeurs: Partial<Pick<Promotion, 'code' | 'nom' | 'active'> & { montants: Montants }>,
  ): Observable<unknown> {
    return this.http.put(`${this.url}/${id}`, valeurs);
  }

  supprimer(id: number): Observable<unknown> {
    return this.http.delete(`${this.url}/${id}`);
  }
}
