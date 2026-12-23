/**
 * Prépare une photo avant l'envoi : redressée, réduite et convertie en JPEG.
 * Une photo de téléphone pèse souvent plus que ce que PHP accepte.
 */
export async function preparerPhoto(fichier: Blob, taille = 2400): Promise<Blob> {
  const image = await createImageBitmap(fichier);
  const echelle = Math.min(1, taille / Math.max(image.width, image.height));
  const toile = document.createElement('canvas');
  toile.width = Math.round(image.width * echelle);
  toile.height = Math.round(image.height * echelle);
  toile.getContext('2d')!.drawImage(image, 0, 0, toile.width, toile.height);
  image.close();

  return new Promise((resoudre, rejeter) =>
    toile.toBlob((blob) => (blob ? resoudre(blob) : rejeter()), 'image/jpeg', 0.85),
  );
}
