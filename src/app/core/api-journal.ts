import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Page } from './api-etudiants';

/** Une ligne de l'historique global. */
export interface Operation {
  id: number;
  auteur: string;
  module: string;
  action: string;
  description: string;
  /** Champ par champ, quand l'opération a modifié quelque chose */
  changements: { champ: string; avant: string; apres: string }[] | null;
  ip: string | null;
  created_at: string;
}

export interface CriteresOperations {
  q: string;
  module: string;
  action: string;
  user_id: string;
  du: string;
  au: string;
  page: number;
}

export type PageOperations = Page<Operation> & { utilisateurs: { id: number; name: string }[] };

@Service()
export class ApiJournal {
  private readonly http = inject(HttpClient);

  lister(criteres: CriteresOperations): Observable<PageOperations> {
    return this.http.get<PageOperations>(`${environment.apiUrl}/journal`, {
      params: { ...criteres },
    });
  }
}
