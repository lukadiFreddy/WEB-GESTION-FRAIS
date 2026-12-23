import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

@Service()
export class ApiCartes {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/etudiants`;

  photo(etudiant: number): Observable<Blob> {
    return this.http.get(`${this.url}/${etudiant}/photo`, { responseType: 'blob' });
  }

  envoyerPhoto(etudiant: number, photo: Blob): Observable<unknown> {
    const donnees = new FormData();
    donnees.append('photo', photo, 'photo.jpg');
    return this.http.post(`${this.url}/${etudiant}/photo`, donnees);
  }

  /** Première carte ou remplacement. Le PIN n'est donné qu'ici, une seule fois. */
  creer(etudiant: number): Observable<{ pin: string }> {
    return this.http.post<{ pin: string }>(`${this.url}/${etudiant}/carte`, {});
  }

  nouveauPin(etudiant: number): Observable<{ pin: string }> {
    return this.http.post<{ pin: string }>(`${this.url}/${etudiant}/pin`, {});
  }

  pdf(etudiant: number): Observable<Blob> {
    return this.http.get(`${this.url}/${etudiant}/carte.pdf`, { responseType: 'blob' });
  }
}
