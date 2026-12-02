/**
 * ÉCONOMIE DE DONNÉES — à Abidjan, l'internet mobile se paie au mégaoctet. En mode économie,
 * la carte du Style Verre renonce à l'imagerie satellite, au relief et aux bâtiments en volume
 * (plusieurs mégaoctets par session) et garde le fond vectoriel, léger et déjà en cache.
 *
 * Réglage de l'utilisateur (clé `orion.economie` : « 1 » / « 0 »), sinon détection : le
 * téléphone annonce un mode « données réduites » ou un réseau 2G/3G.
 */
import { useEffect, useState } from 'react';

const CLE = 'orion.economie';
const EVENEMENT = 'orion:economie';

interface Connexion { saveData?: boolean; effectiveType?: string }

function detectee(): boolean {
  const c = (navigator as Navigator & { connection?: Connexion }).connection;
  if (!c) return false;
  return Boolean(c.saveData) || /^(slow-2g|2g|3g)$/.test(c.effectiveType ?? '');
}

/** Réglage explicite de l'utilisateur (`null` : automatique). */
export function reglageEconomie(): boolean | null {
  try {
    const v = localStorage.getItem(CLE);
    return v === '1' ? true : v === '0' ? false : null;
  } catch { return null; }
}

/** Mode économie effectif : réglage de l'utilisateur, sinon détection du réseau. */
export function lireEconomie(): boolean {
  return reglageEconomie() ?? detectee();
}

export function definirEconomie(v: boolean | null): void {
  try { if (v === null) localStorage.removeItem(CLE); else localStorage.setItem(CLE, v ? '1' : '0'); } catch { /* stockage indisponible */ }
  window.dispatchEvent(new Event(EVENEMENT));
}

/** Le mode économie, suivi en direct (réglage changé ou réseau qui change). */
export function useEconomie(): boolean {
  const [v, setV] = useState(lireEconomie);
  useEffect(() => {
    const maj = () => setV(lireEconomie());
    window.addEventListener(EVENEMENT, maj);
    window.addEventListener('storage', maj);
    const c = (navigator as Navigator & { connection?: EventTarget }).connection;
    c?.addEventListener?.('change', maj);
    return () => { window.removeEventListener(EVENEMENT, maj); window.removeEventListener('storage', maj); c?.removeEventListener?.('change', maj); };
  }, []);
  return v;
}
