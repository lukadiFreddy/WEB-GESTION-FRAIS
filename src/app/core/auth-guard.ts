import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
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
