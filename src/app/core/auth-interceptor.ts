import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { Auth } from './auth';

/** Ajoute le jeton aux appels de l'API et ferme la session s'il n'est plus valable. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  // Page du QR code : publique, un PIN faux ne doit pas déconnecter l'agent
  const publique = req.url.startsWith(`${environment.apiUrl}/cartes/`);
  if (publique || !req.url.startsWith(environment.apiUrl)) {
    return next(req);
  }

  const auth = inject(Auth);
  const router = inject(Router);
  const token = auth.token();
  const entetes: Record<string, string> = { Accept: 'application/json' };
  if (token) {
    entetes['Authorization'] = `Bearer ${token}`;
  }

  return next(req.clone({ setHeaders: entetes })).pipe(
    catchError((erreur: HttpErrorResponse) => {
      // On compare les jetons : une vieille requête ne doit pas fermer une nouvelle session
      if (erreur.status === 401 && token && token === auth.token()) {
        auth.fermer();
      }
      // Paramètres s'est refermé après 15 minutes sans activité : on redemande le code
      if (erreur.status === 423) {
        router.navigate(['/verrou'], { queryParams: { retour: router.url } });
      }
      return throwError(() => erreur);
    }),
  );
};
