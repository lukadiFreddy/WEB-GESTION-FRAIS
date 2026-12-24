/** Couleurs des graphiques, choisies pour rester différentes même pour un daltonien. */
export const COULEURS = {
  vert: '#138c3f',
  violet: '#6366f1',
  orange: '#e08a00',
  bleu: '#0891b2',
  gris: '#cbd5e1',
} as const;

/** Trois ou quatre repères ronds au-dessus du maximum : 0, 500, 1 000, 1 500. */
export function reperes(maximum: number): number[] {
  if (maximum <= 0) {
    return [0, 1];
  }
  const brut = maximum / 3;
  const puissance = 10 ** Math.floor(Math.log10(brut));
  const pas = Math.max(1, [1, 2, 5, 10].find((n) => n * puissance >= brut)! * puissance);
  const liste = [0];
  while (liste.at(-1)! < maximum) {
    liste.push(liste.at(-1)! + pas);
  }
  return liste;
}
