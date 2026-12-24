import { Component, computed, effect, input, output, signal } from '@angular/core';

import { Icone } from '../../../partage/icone/icone';

/** Cadre affiché, aux proportions de la photo sur la carte : 22 × 28 mm. */
const LARGEUR = 220;
const HAUTEUR = 280;
/** La photo finale est 3 fois plus grande que le cadre, pour une impression nette. */
const QUALITE = 3;

/** L'agent glisse et agrandit la photo pour placer le visage dans le cadre. */
@Component({
  imports: [Icone],
  selector: 'app-recadrage',
  styleUrl: './recadrage.scss',
  templateUrl: './recadrage.html',
})
export class Recadrage {
  readonly photo = input.required<Blob>();
  readonly valide = output<Blob>();
  readonly annule = output<void>();

  protected readonly adresse = signal('');
  protected readonly zoom = signal(1);
  private readonly taille = signal({ largeur: 1, hauteur: 1 });
  private readonly centre = signal({ x: 0.5, y: 0.5 }); // point de la photo au milieu du cadre
  private image?: HTMLImageElement;

  /** Taille affichée : au zoom 1, la photo couvre juste le cadre. */
  private readonly echelle = computed(
    () => Math.max(LARGEUR / this.taille().largeur, HAUTEUR / this.taille().hauteur) * this.zoom(),
  );
  protected readonly largeur = computed(() => this.taille().largeur * this.echelle());
  protected readonly hauteur = computed(() => this.taille().hauteur * this.echelle());

  // La photo ne laisse jamais de vide dans le cadre
  protected readonly gauche = computed(() =>
    borner(LARGEUR / 2 - this.centre().x * this.largeur(), LARGEUR - this.largeur(), 0),
  );
  protected readonly haut = computed(() =>
    borner(HAUTEUR / 2 - this.centre().y * this.hauteur(), HAUTEUR - this.hauteur(), 0),
  );

  constructor() {
    effect((nettoyer) => {
      const adresse = URL.createObjectURL(this.photo());
      this.adresse.set(adresse);
      this.zoom.set(1);
      this.centre.set({ x: 0.5, y: 0.5 });
      nettoyer(() => URL.revokeObjectURL(adresse));
    });
  }

  protected chargee(image: HTMLImageElement): void {
    this.image = image;
    this.taille.set({ largeur: image.naturalWidth, hauteur: image.naturalHeight });
  }

  protected saisir(evenement: PointerEvent): void {
    (evenement.currentTarget as HTMLElement).setPointerCapture(evenement.pointerId);
  }

  protected glisser(evenement: PointerEvent): void {
    if (evenement.buttons) {
      this.deplacer(evenement.movementX, evenement.movementY);
    }
  }

  /** Les flèches du clavier déplacent aussi la photo. */
  protected fleche(evenement: KeyboardEvent): void {
    const pas = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] }[
      evenement.key
    ];
    if (pas) {
      evenement.preventDefault();
      this.deplacer(pas[0], pas[1]);
    }
  }

  protected valider(): void {
    if (!this.image) {
      return;
    }
    const toile = document.createElement('canvas');
    toile.width = LARGEUR * QUALITE;
    toile.height = HAUTEUR * QUALITE;
    const dessin = toile.getContext('2d')!;
    dessin.imageSmoothingQuality = 'high';
    dessin.drawImage(
      this.image,
      this.gauche() * QUALITE,
      this.haut() * QUALITE,
      this.largeur() * QUALITE,
      this.hauteur() * QUALITE,
    );
    toile.toBlob((blob) => blob && this.valide.emit(blob), 'image/jpeg', 0.9);
  }

  private deplacer(x: number, y: number): void {
    // On part de la position affichée, déjà limitée aux bords
    this.centre.set({
      x: (LARGEUR / 2 - this.gauche() - x) / this.largeur(),
      y: (HAUTEUR / 2 - this.haut() - y) / this.hauteur(),
    });
  }
}

function borner(valeur: number, minimum: number, maximum: number): number {
  return Math.min(maximum, Math.max(minimum, valeur));
}
