import { HttpClient } from '@angular/common/http';
import { Service, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { Page } from './api-etudiants';

export interface Message {
  id: number;
  /** Vide pour une alerte de l'application */
  auteur_id: number | null;
  auteur: string;
  alerte: boolean;
  important: boolean;
  destinataires: string;
  titre: string;
  contenu: string;
  /** Page de l'application à ouvrir */
  lien: string | null;
  created_at: string;
  /** Messages reçus */
  lu?: boolean;
  /** Messages envoyés : combien de personnes l'ont lu, sur combien */
  lus?: number;
  total?: number;
}

export interface CriteresMessages {
  boite: 'recus' | 'envoyes';
  q: string;
  type: '' | 'alerte' | 'message' | 'non_lu';
  du: string;
  au: string;
  page: number;
}

export interface NouveauMessage {
  vers: 'utilisateur' | 'role' | 'tous';
  destinataire_id: number | null;
  titre: string;
  contenu: string;
  important: boolean;
}

export interface Destinataires {
  utilisateurs: { id: number; name: string }[];
  /** Vide si le rôle ne permet pas d'écrire à plusieurs personnes */
  roles: { id: number; nom: string }[];
}

@Service()
export class ApiMessages {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/messages`;

  /** Ce que montre la cloche */
  readonly nonLus = signal(0);
  readonly derniers = signal<Message[]>([]);

  /** Relit la cloche. Une coupure du réseau ne dérange pas : on réessaie à la prochaine fois. */
  relever(): void {
    this.http.get<{ non_lus: number; derniers: Message[] }>(`${this.url}/resume`).subscribe({
      next: (resume) => {
        this.nonLus.set(resume.non_lus);
        this.derniers.set(resume.derniers);
      },
      error: () => {},
    });
  }

  lister(criteres: CriteresMessages): Observable<Page<Message>> {
    return this.http.get<Page<Message>>(this.url, { params: { ...criteres } });
  }

  destinataires(): Observable<Destinataires> {
    return this.http.get<Destinataires>(`${this.url}/destinataires`);
  }

  envoyer(message: NouveauMessage): Observable<{ destinataires: string }> {
    return this.http.post<{ destinataires: string }>(this.url, message);
  }

  /** Ouvre un message reçu et le marque comme lu. */
  lire(id: number): Observable<Message> {
    return this.http.put<Message>(`${this.url}/${id}/lu`, {}).pipe(tap(() => this.relever()));
  }

  toutLire(): Observable<unknown> {
    return this.http.put(`${this.url}/lus`, {}).pipe(tap(() => this.relever()));
  }

  supprimer(id: number): Observable<unknown> {
    return this.http.delete(`${this.url}/${id}`).pipe(tap(() => this.relever()));
  }
}
