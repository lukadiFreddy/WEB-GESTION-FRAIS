import { Routes } from '@angular/router';
import { authGuard, inviteGuard } from './core/auth-guard';
import { Accueil } from './pages/accueil/accueil';
import { Connexion } from './pages/connexion/connexion';

export const routes: Routes = [
  { path: 'connexion', component: Connexion, canActivate: [inviteGuard] },
  { path: '', component: Accueil, pathMatch: 'full', canActivate: [authGuard] },
  { path: '**', redirectTo: '' },
];
