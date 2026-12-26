import { HttpClient } from '@angular/common/http';
import { Service, computed, effect, inject, signal, untracked } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';

/** Les mêmes noms que dans l'API (App\Models\Role). */
export type Permission =
  | 'etudiants.voir'
  | 'etudiants.gerer'
  | 'paiements.voir'
  | 'paiements.enregistrer'
  | 'paiements.annuler'
  | 'paiements.verifier'
  | 'cartes.voir'
  | 'cartes.delivrer'
  | 'messages.diffuser'
  | 'historique.voir'
  | 'parametres.gerer'
  | 'utilisateurs.gerer';

export interface Role {
  id: number;
  nom: string;
  description: string | null;
  permissions: Permission[];
  actif: boolean;
  acces_total: boolean;
}

export interface Utilisateur {
  id: number;
  name: string;
  email: string;
  role: Role;
  actif: boolean;
  photo?: string | null;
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
  readonly initiales = computed(() =>
    (this.utilisateur()?.name ?? '')
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((mot) => mot[0].toUpperCase())
      .join(''),
  );

  /** Vrai juste après la connexion : l'espace affiche alors le message de bienvenue. */
  readonly bienvenue = signal(false);

  /** Adresse de la photo du compte, vide s'il n'y en a pas. */
  readonly photo = signal('');
  private readonly fichierPhoto = computed(() => this.utilisateur()?.photo ?? null);

  constructor() {
    // La photo est protégée : on la charge avec le jeton, à la connexion et à chaque changement
    effect((nettoyer) => {
      const requete = this.fichierPhoto()
        ? untracked(() =>
            this.http
              .get(`${environment.apiUrl}/profil/photo`, { responseType: 'blob' })
              .subscribe({ next: (b) => this.photo.set(URL.createObjectURL(b)), error: () => {} }),
          )
        : null;
      nettoyer(() => {
        requete?.unsubscribe();
        URL.revokeObjectURL(untracked(this.photo));
        this.photo.set('');
      });
    });
  }

  /** Vrai si le rôle a cette permission, ou au moins une de la liste. */
  peut(permission: Permission | Permission[]): boolean {
    const permissions = this.utilisateur()?.role.permissions ?? [];
    return [permission].flat().some((p) => permissions.includes(p));
  }

  /** Relit le compte : son rôle a pu changer depuis la connexion. */
  rafraichir(): Observable<Utilisateur> {
    return this.http
      .get<Utilisateur>(`${environment.apiUrl}/profil`)
      .pipe(tap((user) => this.mettreAJour(user)));
  }

  connexion(email: string, password: string): Observable<Session> {
    return this.http.post<Session>(`${environment.apiUrl}/login`, { email, password }).pipe(
      tap((session) => {
        this.garder(session);
        this.bienvenue.set(true);
      }),
    );
  }

  modifierProfil(profil: {
    name: string;
    email: string;
    password: string;
  }): Observable<Utilisateur> {
    return this.http
      .put<Utilisateur>(`${environment.apiUrl}/profil`, profil)
      .pipe(tap((user) => this.mettreAJour(user)));
  }

  changerMotDePasse(valeurs: {
    actuel: string;
    password: string;
    password_confirmation: string;
  }): Observable<unknown> {
    return this.http.put(`${environment.apiUrl}/profil/mot-de-passe`, valeurs);
  }

  envoyerPhoto(photo: Blob): Observable<Utilisateur> {
    const donnees = new FormData();
    donnees.append('photo', photo, 'photo.jpg');
    return this.http
      .post<Utilisateur>(`${environment.apiUrl}/profil/photo`, donnees)
      .pipe(tap((user) => this.mettreAJour(user)));
  }

  deconnexion(): void {
    // La requête part avec le jeton actuel, puis on ferme la session sans attendre la réponse
    this.http.post(`${environment.apiUrl}/logout`, {}).subscribe({ error: () => {} });
    this.fermer();
  }

  fermer(): void {
    sessionStorage.removeItem(CLE);
    this.session.set(null);
    this.bienvenue.set(false);
    this.router.navigateByUrl('/connexion');
  }

  private mettreAJour(user: Utilisateur): void {
    const token = this.token();
    if (token) {
      this.garder({ token, user });
    }
  }

  private garder(session: Session): void {
    // sessionStorage : la session se ferme avec l'onglet, plus sûr sur un poste partagé
    sessionStorage.setItem(CLE, JSON.stringify(session));
    this.session.set(session);
  }

  private lire(): Session | null {
    try {
      const session: Session | null = JSON.parse(sessionStorage.getItem(CLE) ?? 'null');
      // Session ouverte avant l'arrivée des rôles : il faut se reconnecter
      return session?.user.role?.permissions ? session : null;
    } catch {
      return null;
    }
  }
}
