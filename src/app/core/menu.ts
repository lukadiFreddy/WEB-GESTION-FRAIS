import { Permission } from './auth';

export interface Lien {
  titre: string;
  chemin: string;
  description: string;
  /** Permission nécessaire pour voir et ouvrir la page (une seule suffit dans une liste) */
  permission: Permission | Permission[];
}

export interface Module {
  titre: string;
  chemin: string;
  /** Dessin de l'icône (tracé SVG, 24 × 24) */
  icone: string;
  /** Demande le code OTP avant d'ouvrir ses pages */
  protege?: boolean;
  liens: Lien[];
}

/** Le menu et les pages de l'application : ajouter une ligne ici suffit pour qu'elle apparaisse. */
export const MENU: Module[] = [
  {
    titre: 'Étudiants',
    chemin: 'etudiants',
    icone: 'M2 9l10-5 10 5-10 5zM6 11v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5M22 9v6',
    liens: [
      {
        titre: 'Tableau de bord',
        chemin: 'tableau-de-bord',
        description: 'Vue d’ensemble des étudiants de l’année.',
        permission: 'etudiants.voir',
      },
      {
        titre: 'Liste des étudiants',
        chemin: 'liste',
        description: 'Rechercher un étudiant et ouvrir sa fiche.',
        permission: 'etudiants.voir',
      },
      {
        titre: 'Nouvel étudiant',
        chemin: 'nouveau',
        description: 'Inscrire ou réinscrire un étudiant.',
        permission: 'etudiants.gerer',
      },
    ],
  },
  {
    titre: 'Paiements',
    chemin: 'paiements',
    icone: 'M3 6h18v12H3zM3 10h18M7 15h4',
    liens: [
      {
        titre: 'Tableau de bord',
        chemin: 'tableau-de-bord',
        description: 'Montants reçus et restes à payer.',
        permission: 'paiements.voir',
      },
      {
        titre: 'Nouveau paiement',
        chemin: 'nouveau',
        description: 'Scanner un bordereau et enregistrer le paiement.',
        permission: 'paiements.enregistrer',
      },
      {
        titre: 'Historique',
        chemin: 'historique',
        description: 'Retrouver un paiement et son bordereau.',
        permission: 'paiements.voir',
      },
      {
        titre: 'Relevé de la banque',
        chemin: 'releve',
        description: 'Comparer le relevé aux paiements enregistrés.',
        permission: 'paiements.verifier',
      },
    ],
  },
  {
    titre: 'Cartes',
    chemin: 'cartes',
    icone:
      'M3 5h18v14H3zM7 15c0-1.7 1-2.5 2.5-2.5S12 13.3 12 15M9.5 10.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3M15 9h3M15 13h3',
    liens: [
      {
        titre: 'Tableau de bord',
        chemin: 'tableau-de-bord',
        description: 'Cartes créées et cartes à délivrer.',
        permission: 'cartes.voir',
      },
      {
        titre: 'Délivrer une carte',
        chemin: 'delivrer',
        description: 'Créer la carte, le PIN et le PDF à imprimer.',
        permission: 'cartes.delivrer',
      },
    ],
  },
  {
    titre: 'Historique',
    chemin: 'historique',
    icone: 'M4 12a8 8 0 1 0 2.5-5.8M4 4v4h4M12 8v4.5l3 2',
    liens: [
      {
        titre: 'Toutes les opérations',
        chemin: 'operations',
        description: 'Qui a fait quoi, et quand, dans toute l’application.',
        permission: 'historique.voir',
      },
    ],
  },
  {
    titre: 'Paramètres',
    chemin: 'parametres',
    icone:
      'M4 7h9M17 7h3M4 17h3M11 17h9M15 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4M9 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4',
    protege: true,
    liens: [
      {
        titre: 'Tableau de bord',
        chemin: 'tableau-de-bord',
        description: 'État général de la configuration.',
        permission: ['parametres.gerer', 'utilisateurs.gerer'],
      },
      {
        titre: 'Années académiques',
        chemin: 'annees',
        description: 'Créer une année et choisir l’année active.',
        permission: 'parametres.gerer',
      },
      {
        titre: 'Promotions',
        chemin: 'promotions',
        description: 'Créer, modifier, désactiver ou supprimer une promotion.',
        permission: 'parametres.gerer',
      },
      {
        titre: 'Montants des frais',
        chemin: 'frais',
        description: 'Fixer les montants par année et par promotion.',
        permission: 'parametres.gerer',
      },
      {
        titre: 'Utilisateurs',
        chemin: 'utilisateurs',
        description: 'Gérer les comptes de l’équipe.',
        permission: 'utilisateurs.gerer',
      },
      {
        titre: 'Rôles et permissions',
        chemin: 'roles',
        description: 'Choisir ce que chaque rôle peut faire.',
        permission: 'utilisateurs.gerer',
      },
      {
        titre: 'Sécurité et code OTP',
        chemin: 'securite',
        description: 'Protéger les opérations sensibles par un code.',
        permission: ['parametres.gerer', 'utilisateurs.gerer'],
      },
    ],
  },
];
