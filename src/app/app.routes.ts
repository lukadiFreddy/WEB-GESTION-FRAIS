import { Routes } from '@angular/router';
import { adminGuard, authGuard, inviteGuard } from './core/auth-guard';
import { MENU } from './core/menu';
import { Espace } from './layout/espace/espace';
import { AVenir } from './pages/a-venir/a-venir';
import { Connexion } from './pages/connexion/connexion';

/** Chaque ligne du menu a une page provisoire, tant que sa vraie page n'est pas faite. */
const pagesAVenir: Routes = MENU.flatMap((module) =>
  module.liens.map((lien) => ({
    path: `${module.chemin}/${lien.chemin}`,
    component: AVenir,
    data: { titre: lien.titre, description: lien.description },
    canActivate: module.adminSeulement ? [adminGuard] : [],
  })),
);

export const routes: Routes = [
  { path: 'connexion', component: Connexion, canActivate: [inviteGuard] },
  {
    path: '',
    component: Espace,
    canActivate: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'etudiants/tableau-de-bord' },
      // Les vraies pages s'ajoutent ici, avant les pages provisoires
      ...pagesAVenir,
    ],
  },
  { path: '**', redirectTo: '' },
];
