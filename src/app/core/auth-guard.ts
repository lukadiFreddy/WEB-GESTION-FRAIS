import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { ApiOtp } from './api-otp';
import { Auth } from './auth';

/** Page réservée aux personnes connectées. */
export const authGuard: CanActivateFn = () =>
  inject(Auth).utilisateur() ? true : inject(Router).createUrlTree(['/connexion']);

/** Page de connexion : inutile si on est déjà connecté. */
export const inviteGuard: CanActivateFn = () =>
  inject(Auth).utilisateur() ? inject(Router).createUrlTree(['/']) : true;

/** Page réservée à l'administrateur. */
export const adminGuard: CanActivateFn = () =>
  inject(Auth).estAdmin() ? true : inject(Router).createUrlTree(['/']);

/** Paramètres : demande le code du téléphone, puis revient à la page voulue. */
export const otpGuard: CanActivateFn = (_route, etat) => {
  const router = inject(Router);
  const verrou = router.createUrlTree(['/verrou'], { queryParams: { retour: etat.url } });

  return inject(ApiOtp)
    .etat()
    .pipe(
      map((otp) => otp.ouvert || verrou),
      catchError(() => of(verrou)),
    );
};
