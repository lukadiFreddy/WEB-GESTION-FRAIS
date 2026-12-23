import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface EtatOtp {
  actif: boolean; // un téléphone est configuré
  ouvert: boolean; // le code a été entré il y a moins de 15 minutes
}

@Service()
export class ApiOtp {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/otp`;

  etat(): Observable<EtatOtp> {
    return this.http.get<EtatOtp>(this.url);
  }

  preparer(password: string): Observable<{ secret: string; qr: string }> {
    return this.http.post<{ secret: string; qr: string }>(`${this.url}/preparer`, { password });
  }

  verifier(code: string): Observable<EtatOtp> {
    return this.http.post<EtatOtp>(`${this.url}/verifier`, { code });
  }
}
