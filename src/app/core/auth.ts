import { HttpClient } from '@angular/common/http';
import { Service, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';

export interface Utilisateur {
  id: number;
  name: string;
  email: string;
  role: 'admin' | 'agent';
  actif: boolean;
}

interface Session {
  token: string;
  user: Utilisateur;
}

const CLE = 'gestion-frais.session';

@Service()
export class Auth {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly session = signal<Session | null>(this.lire());

  readonly utilisateur = computed(() => this.session()?.user ?? null);
  readonly token = computed(() => this.session()?.token ?? null);
  readonly estAdmin = computed(() => this.utilisateur()?.role === 'admin');

  connexion(email: string, password: string): Observable<Session> {
    return this.http.post<Session>(`${environment.apiUrl}/login`, { email, password }).pipe(
      tap((session) => {
        // sessionStorage : la session se ferme avec l'onglet, plus sûr sur un poste partagé
        sessionStorage.setItem(CLE, JSON.stringify(session));
        this.session.set(session);
      }),
    );
  }

  deconnexion(): void {
    // La requête part avec le jeton actuel, puis on ferme la session sans attendre la réponse
    this.http.post(`${environment.apiUrl}/logout`, {}).subscribe({ error: () => {} });
    this.fermer();
  }

  fermer(): void {
    sessionStorage.removeItem(CLE);
    this.session.set(null);
    this.router.navigateByUrl('/connexion');
  }

  private lire(): Session | null {
    try {
      return JSON.parse(sessionStorage.getItem(CLE) ?? 'null');
    } catch {
      return null;
    }
  }
}
