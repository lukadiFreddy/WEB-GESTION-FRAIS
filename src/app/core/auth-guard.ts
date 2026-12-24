import { inject } from '@angular/core';
import { CanActivateChildFn, CanActivateFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { ApiOtp } from './api-otp';
import { Auth } from './auth';
import { MENU } from './menu';

/** Page réservée aux personnes connectées. Au premier chargement, on relit le rôle du compte. */
export const authGuard: CanActivateFn = () => {
  const auth = inject(Auth);
  const connexion = inject(Router).createUrlTree(['/connexion']);
  if (!auth.utilisateur()) {
    return connexion;
  }

  return auth.rafraichir().pipe(
    map(() => true),
    // Sans réponse du serveur, on garde le dernier rôle connu
    catchError(() => of(auth.utilisateur() ? true : connexion)),
  );
};

/** Page de connexion : inutile si on est déjà connecté. */
export const inviteGuard: CanActivateFn = () =>
  inject(Auth).utilisateur() ? inject(Router).createUrlTree(['/']) : true;

/** Chaque page du menu a sa permission (voir menu.ts). Sans elle, on revient à l'accueil. */
export const droitGuard: CanActivateChildFn = (_route, etat) => {
  const [module, page] = etat.url.split(/[?#]/)[0].split('/').filter(Boolean);
  const permission = MENU.find((m) => m.chemin === module)?.liens.find(
    (lien) => lien.chemin === page,
  )?.permission;

  return !permission || inject(Auth).peut(permission) || inject(Router).createUrlTree(['/']);
};

/** Première page que le rôle permet d'ouvrir ; Mon profil est ouvert à tous. */
export function accueil(): string {
  const auth = inject(Auth);
  for (const module of MENU) {
    const lien = module.liens.find((l) => auth.peut(l.permission));
    if (lien) {
      return `/${module.chemin}/${lien.chemin}`;
    }
  }
  return '/profil';
}

/** Page du code OTP : seulement pour ceux qui ont accès à Paramètres. */
export const verrouGuard: CanActivateFn = () =>
  inject(Auth).peut(['parametres.gerer', 'utilisateurs.gerer']) ||
  inject(Router).createUrlTree(['/']);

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
