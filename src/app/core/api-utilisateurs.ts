import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Permission, Role, Utilisateur } from './auth';

export interface Compte extends Utilisateur {
  derniere_activite: string | null;
  otp_actif: boolean;
}

export interface RoleDetaille extends Role {
  utilisateurs_count: number;
}

export interface GroupePermissions {
  module: string;
  permissions: { cle: Permission; titre: string }[];
}

export interface ValeursCompte {
  name: string;
  email: string;
  role_id: number;
  password?: string;
  actif?: boolean;
}

export type ValeursRole = Partial<Pick<Role, 'nom' | 'description' | 'permissions' | 'actif'>>;

@Service()
export class ApiUtilisateurs {
  private readonly http = inject(HttpClient);
  private readonly comptes = `${environment.apiUrl}/utilisateurs`;
  private readonly roles = `${environment.apiUrl}/roles`;

  lister(): Observable<Compte[]> {
    return this.http.get<Compte[]>(this.comptes);
  }

  creer(compte: ValeursCompte): Observable<unknown> {
    return this.http.post(this.comptes, compte);
  }

  modifier(id: number, valeurs: Partial<ValeursCompte>): Observable<unknown> {
    return this.http.put(`${this.comptes}/${id}`, valeurs);
  }

  supprimer(id: number): Observable<unknown> {
    return this.http.delete(`${this.comptes}/${id}`);
  }

  /** Téléphone perdu : le compte configurera un nouveau code. */
  reinitialiserOtp(id: number): Observable<unknown> {
    return this.http.delete(`${this.comptes}/${id}/otp`);
  }

  listerRoles(): Observable<{ roles: RoleDetaille[]; permissions: GroupePermissions[] }> {
    return this.http.get<{ roles: RoleDetaille[]; permissions: GroupePermissions[] }>(this.roles);
  }

  creerRole(role: ValeursRole): Observable<unknown> {
    return this.http.post(this.roles, role);
  }

  modifierRole(id: number, valeurs: ValeursRole): Observable<unknown> {
    return this.http.put(`${this.roles}/${id}`, valeurs);
  }

  supprimerRole(id: number): Observable<unknown> {
    return this.http.delete(`${this.roles}/${id}`);
  }
}
