import { DatePipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiPaiements, Releve as ResultatReleve, StatutReleve } from '../../../core/api-paiements';
import { messageErreur } from '../../../core/erreur';
import { CarteChiffre } from '../../../partage/graphiques/carte-chiffre';
import { Icone } from '../../../partage/icone/icone';

/** Titre de chaque statut et ce qu'il veut dire */
const STATUTS: Record<StatutReleve, { titre: string; aide: string }> = {
  absent: { titre: 'Absent du relevé', aide: 'Enregistré ici, mais la banque ne l’a pas.' },
  montant: { titre: 'Montant différent', aide: 'Le montant n’est pas celui de la banque.' },
  double: { titre: 'En double', aide: 'Ce numéro est déjà plus haut dans le relevé.' },
  annule: { titre: 'Paiement annulé', aide: 'La banque l’a reçu, mais il est annulé ici.' },
  non_enregistre: { titre: 'Pas enregistré', aide: 'La banque l’a reçu, mais il n’est pas ici.' },
  conforme: { titre: 'Conforme', aide: 'Même numéro et même montant.' },
};
const ORDRE = Object.keys(STATUTS) as StatutReleve[];
const PAR_PAGE = 20;

@Component({
  imports: [CarteChiffre, DatePipe, DecimalPipe, Icone, RouterLink],
  selector: 'app-releve',
  styleUrl: './releve.scss',
  templateUrl: './releve.html',
})
export class Releve {
  private readonly api = inject(ApiPaiements);

  protected readonly statuts = STATUTS;
  protected readonly ordre = ORDRE;
  protected readonly enCours = signal(false);
  protected readonly erreur = signal('');
  protected readonly fichier = signal('');
  protected readonly resultat = signal<ResultatReleve | null>(null);

  protected readonly recherche = signal('');
  protected readonly statut = signal<StatutReleve | ''>('');
  protected readonly numeroPage = signal(1);

  /** Les lignes à contrôler d'abord, les conformes à la fin. */
  private readonly lignes = computed(() =>
    [...(this.resultat()?.lignes ?? [])].sort(
      (a, b) => ORDRE.indexOf(a.statut) - ORDRE.indexOf(b.statut),
    ),
  );
  protected readonly nombres = computed(() => {
    const nombres = Object.fromEntries(ORDRE.map((s) => [s, 0])) as Record<StatutReleve, number>;
    this.lignes().forEach((ligne) => nombres[ligne.statut]++);
    return nombres;
  });
  protected readonly trouvees = computed(() => {
    const mots = this.recherche().toLowerCase().split(/\s+/).filter(Boolean);
    return this.lignes().filter((ligne) => {
      const texte = `${ligne.numero} ${ligne.libelle ?? ''} ${ligne.paiement?.etudiant ?? ''} ${ligne.paiement?.matricule ?? ''}`;
      return (
        (!this.statut() || ligne.statut === this.statut()) &&
        mots.every((mot) => texte.toLowerCase().includes(mot))
      );
    });
  });
  protected readonly pages = computed(() =>
    Math.max(1, Math.ceil(this.trouvees().length / PAR_PAGE)),
  );
  protected readonly visibles = computed(() =>
    this.trouvees().slice((this.numeroPage() - 1) * PAR_PAGE, this.numeroPage() * PAR_PAGE),
  );

  protected deposer(evenement: DragEvent): void {
    evenement.preventDefault();
    this.verifier(evenement.dataTransfer?.files[0]);
  }

  protected verifier(fichier: File | undefined): void {
    if (!fichier || this.enCours()) {
      return;
    }
    this.fichier.set(fichier.name);
    this.erreur.set('');
    this.resultat.set(null);
    this.enCours.set(true);
    this.api.verifierReleve(fichier).subscribe({
      next: (resultat) => {
        this.enCours.set(false);
        this.effacer();
        this.resultat.set(resultat);
      },
      error: (e: HttpErrorResponse) => {
        this.enCours.set(false);
        this.erreur.set(messageErreur(e));
      },
    });
  }

  protected chercher(texte: string): void {
    this.recherche.set(texte);
    this.numeroPage.set(1);
  }

  protected choisirStatut(statut: string): void {
    this.statut.set(statut as StatutReleve | '');
    this.numeroPage.set(1);
  }

  protected effacer(): void {
    this.chercher('');
    this.choisirStatut('');
  }
}
