/**
 * STYLE DE L'APPLICATION — « Style Verre » (2.8), design Apple (2.7) ou « Style Orion » (2.6).
 *
 * Chaque dessin est une couche posée par-dessus les feuilles de base : il ne restructure
 * rien. On charge les deux couches (apple.css, verre.css) comme des feuilles à part, qu'on
 * allume ou qu'on éteint à chaud ; « Style Orion » les éteint toutes les deux et l'app
 * retrouve le dessin de la version 2.6.0 avec les tons de la 2.7 (couleurs.css, toujours
 * actif). Le Style Verre est sombre par construction : le thème est forcé en sombre tant
 * qu'il est actif (voir theme.tsx).
 *
 * Le choix est mémorisé sur le téléphone (clé `orion.style`) et appliqué dès le démarrage,
 * avant le premier affichage. Par défaut : le Style Verre.
 */
import cssApple from './apple.css?inline';
import cssVerre from './verre.css?inline';

export type StyleApp = 'verre' | 'apple' | 'orion';
export const STYLES: StyleApp[] = ['verre', 'apple', 'orion'];
const CLE = 'orion.style';
const feuilles: Partial<Record<'apple' | 'verre', HTMLStyleElement>> = {};
let observe = false;

export function styleInitial(): StyleApp {
  try {
    const s = localStorage.getItem(CLE);
    return s === 'orion' || s === 'apple' ? s : 'verre';
  } catch { return 'verre'; }
}

export function memoriserStyle(s: StyleApp): void {
  try { localStorage.setItem(CLE, s); } catch { /* stockage indisponible */ }
}

/** Le Style Verre est-il actif (lu sur la page, hors de React) ? */
export const estVerre = (): boolean => typeof document !== 'undefined' && document.documentElement.getAttribute('data-style') === 'verre';

function feuille(nom: 'apple' | 'verre'): HTMLStyleElement {
  let f = feuilles[nom];
  if (!f) {
    f = document.createElement('style');
    f.id = `style-${nom}`;
    f.textContent = nom === 'apple' ? cssApple : cssVerre;
    document.head.appendChild(f);
    feuilles[nom] = f;
  }
  return f;
}

/** Allume la couche du style choisi (apple.css ou verre.css) et éteint l'autre. */
export function appliquerStyle(s: StyleApp): void {
  if (typeof document === 'undefined') return;
  const apple = feuille('apple');
  const verre = feuille('verre');
  if (!observe) {
    observe = true;
    // Les couches doivent rester les DERNIÈRES feuilles : si une autre est ajoutée ensuite
    // (styles chargés à la demande), on les remet au bout pour qu'elles gardent la priorité.
    const derniere = () => {
      const enfants = [...document.head.children];
      const nos = [apple, verre];
      const dernierStyle = enfants.filter((n) => n.tagName === 'STYLE' || (n.tagName === 'LINK' && (n as HTMLLinkElement).rel === 'stylesheet')).at(-1);
      if (dernierStyle && !nos.includes(dernierStyle as HTMLStyleElement)) { document.head.appendChild(apple); document.head.appendChild(verre); }
    };
    new MutationObserver(derniere).observe(document.head, { childList: true });
    derniere();
  }
  apple.media = s === 'apple' ? 'all' : 'not all';
  verre.media = s === 'verre' ? 'all' : 'not all';
  document.documentElement.setAttribute('data-style', s);
}
