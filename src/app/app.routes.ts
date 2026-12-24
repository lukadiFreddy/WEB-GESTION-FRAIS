import { Routes } from '@angular/router';
import {
  accueil,
  authGuard,
  droitGuard,
  inviteGuard,
  otpGuard,
  verrouGuard,
} from './core/auth-guard';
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
    canActivate: module.protege ? [otpGuard] : [],
  })),
);

export const routes: Routes = [
  { path: 'connexion', component: Connexion, canActivate: [inviteGuard] },
  // Page publique ouverte par le QR code de la carte
  {
    path: 'carte/:jeton',
    loadComponent: () =>
      import('./pages/carte-etudiant/carte-etudiant').then((m) => m.CarteEtudiant),
  },
  {
    path: '',
    component: Espace,
    canActivate: [authGuard],
    canActivateChild: [droitGuard], // permission de chaque page : voir menu.ts
    children: [
      { path: '', pathMatch: 'full', redirectTo: accueil },
      // Les vraies pages s'ajoutent ici, avant les pages provisoires
      {
        path: 'etudiants/tableau-de-bord',
        loadComponent: () =>
          import('./pages/etudiants/bord-etudiants/bord-etudiants').then((m) => m.BordEtudiants),
      },
      {
        path: 'etudiants/liste',
        loadComponent: () =>
          import('./pages/etudiants/liste-etudiants/liste-etudiants').then((m) => m.ListeEtudiants),
      },
      {
        path: 'etudiants/liste/:id',
        loadComponent: () =>
          import('./pages/etudiants/fiche-etudiant/fiche-etudiant').then((m) => m.FicheEtudiant),
      },
      {
        path: 'etudiants/nouveau',
        loadComponent: () =>
          import('./pages/etudiants/nouvel-etudiant/nouvel-etudiant').then((m) => m.NouvelEtudiant),
      },
      {
        path: 'paiements/tableau-de-bord',
        loadComponent: () =>
          import('./pages/paiements/bord-paiements/bord-paiements').then((m) => m.BordPaiements),
      },
      {
        path: 'paiements/nouveau',
        loadComponent: () =>
          import('./pages/paiements/nouveau-paiement/nouveau-paiement').then(
            (m) => m.NouveauPaiement,
          ),
      },
      {
        path: 'paiements/historique',
        loadComponent: () =>
          import('./pages/paiements/historique/historique').then((m) => m.Historique),
      },
      {
        path: 'paiements/releve',
        loadComponent: () => import('./pages/paiements/releve/releve').then((m) => m.Releve),
      },
      {
        path: 'cartes/tableau-de-bord',
        loadComponent: () =>
          import('./pages/cartes/bord-cartes/bord-cartes').then((m) => m.BordCartes),
      },
      {
        path: 'cartes/delivrer',
        loadComponent: () =>
          import('./pages/cartes/delivrer-carte/delivrer-carte').then((m) => m.DelivrerCarte),
      },
      {
        path: 'historique/operations',
        loadComponent: () =>
          import('./pages/historique/operations/operations').then((m) => m.Operations),
      },
      {
        path: 'messages', // ouverte à tous les rôles, par la cloche
        loadComponent: () => import('./pages/messages/messages').then((m) => m.Messages),
      },
      {
        path: 'profil',
        loadComponent: () => import('./pages/profil/profil').then((m) => m.Profil),
      },
      {
        path: 'verrou',
        canActivate: [verrouGuard],
        loadComponent: () => import('./pages/parametres/verrou/verrou').then((m) => m.Verrou),
      },
      {
        path: 'parametres/promotions',
        canActivate: [otpGuard],
        loadComponent: () =>
          import('./pages/parametres/promotions/promotions').then((m) => m.Promotions),
      },
      {
        path: 'parametres/annees',
        canActivate: [otpGuard],
        loadComponent: () => import('./pages/parametres/annees/annees').then((m) => m.Annees),
      },
      {
        path: 'parametres/frais',
        canActivate: [otpGuard],
        loadComponent: () =>
          import('./pages/parametres/montants/montants').then((m) => m.MontantsFrais),
      },
      {
        path: 'parametres/utilisateurs',
        canActivate: [otpGuard],
        loadComponent: () =>
          import('./pages/parametres/utilisateurs/utilisateurs').then((m) => m.Utilisateurs),
      },
      {
        path: 'parametres/roles',
        canActivate: [otpGuard],
        loadComponent: () => import('./pages/parametres/roles/roles').then((m) => m.Roles),
      },
      {
        path: 'parametres/tableau-de-bord',
        canActivate: [otpGuard],
        loadComponent: () =>
          import('./pages/parametres/bord-parametres/bord-parametres').then(
            (m) => m.BordParametres,
          ),
      },
      {
        path: 'parametres/securite',
        canActivate: [otpGuard],
        loadComponent: () => import('./pages/parametres/securite/securite').then((m) => m.Securite),
      },
      // Toujours en dernier
      ...pagesAVenir,
    ],
  },
  { path: '**', redirectTo: '' },
];
