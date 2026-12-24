import { HttpErrorResponse } from '@angular/common/http';

/** Traduit une erreur de l'API en une phrase à afficher. */
export function messageErreur(e: HttpErrorResponse): string {
  switch (e.status) {
    case 0:
      return 'Le serveur ne répond pas. Vérifiez que l’API est démarrée.';
    case 403:
      return e.error?.message || 'Vous n’avez pas le droit de faire cette opération.';
    case 404:
      return 'Cet élément n’existe plus. Rechargez la page.';
    case 413:
      return 'Le fichier est trop lourd.';
    case 422:
      return e.error?.message ?? 'Vérifiez les informations saisies.';
    case 429:
      return 'Trop d’essais. Attendez une minute, puis réessayez.';
    default:
      return 'Opération impossible pour le moment. Réessayez.';
  }
}
