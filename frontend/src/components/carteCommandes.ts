/**
 * COMMANDES DE LA CARTE (Style Verre) — un petit registre : la carte ouverte à l'écran
 * (MapLibre ou Google) s'y inscrit avec ce qu'elle sait faire ; la rangée de disques de
 * verre (CommandesCarte) l'appelle sans connaître la carte. Une seule carte est active à
 * la fois dans les apps : la dernière inscrite gagne.
 */
export interface ActionsCarte {
  /** Zoom relatif (+1 / −1). */
  zoomer: (delta: number) => void;
  /** Revenir sur le véhicule, sinon sur le départ. */
  recentrer: () => void;
  /** Remettre le nord en haut. */
  nord: () => void;
  /** Alterner vue à plat et vue inclinée (3D). */
  basculerVue: () => void;
}

let active: ActionsCarte | null = null;
const abonnes = new Set<() => void>();

export function enregistrerCarte(a: ActionsCarte | null): void {
  active = a;
  abonnes.forEach((f) => f());
}
export function carteActive(): ActionsCarte | null { return active; }
export function suivreCarte(f: () => void): () => void {
  abonnes.add(f);
  return () => { abonnes.delete(f); };
}
