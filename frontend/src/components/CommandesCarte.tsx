/**
 * RANGÉE DE COMMANDES DE LA CARTE (Style Verre) — sept disques de verre alignés sous la barre
 * du haut, comme sur une console de supervision : zoom avant, zoom arrière, itinéraire,
 * boussole (nord), bouclier (SOS ou sécurité), globe (vue 2D / 3D), position.
 * Hors du Style Verre, rien ne s'affiche : les autres dessins gardent leurs boutons.
 */
import { useEffect, useState } from 'react';
import { carteActive, suivreCarte } from './carteCommandes';
import { IconCompass, IconGlobe, IconLocate, IconMinus, IconPlus, IconShield } from '../icons';
import { useStyleSur } from '../theme';

export function CommandesCarte({ onItineraire, onBouclier, onPosition, libelles, classe = '' }: {
  /** Ouvrir la recherche d'itinéraire (destination). */
  onItineraire?: () => void;
  /** Le bouclier : SOS, assurance, sécurité, selon l'écran. */
  onBouclier?: () => void;
  /** Ma position : actualiser le GPS ; sinon la carte se recentre. */
  onPosition?: () => void;
  libelles?: Partial<Record<'plus' | 'moins' | 'itineraire' | 'nord' | 'bouclier' | 'vue' | 'position', string>>;
  classe?: string;
}) {
  const verre = useStyleSur() === 'verre';
  const [, rafraichir] = useState(0);
  useEffect(() => suivreCarte(() => rafraichir((n) => n + 1)), []);
  if (!verre) return null;
  const c = carteActive();
  const L = { plus: 'Zoom avant', moins: 'Zoom arrière', itineraire: 'Itinéraire', nord: 'Nord', bouclier: 'Sécurité', vue: 'Vue 3D', position: 'Ma position', ...libelles };
  const B = ({ nom, onClick, enfant, desactive = false }: { nom: keyof typeof L; onClick?: () => void; enfant: React.ReactNode; desactive?: boolean }) => (
    <button type="button" aria-label={L[nom]} title={L[nom]} onClick={onClick} disabled={desactive || !onClick}>{enfant}</button>
  );
  return (
    <div className={`v-carte-commandes ${classe}`} role="toolbar" aria-label="Commandes de la carte">
      <B nom="plus" onClick={c ? () => c.zoomer(1) : undefined} enfant={<IconPlus size={20} strokeWidth={1.5} />} />
      <B nom="moins" onClick={c ? () => c.zoomer(-1) : undefined} enfant={<IconMinus size={20} strokeWidth={1.5} />} />
      <B nom="itineraire" onClick={onItineraire} enfant={<IconItineraire />} />
      <B nom="nord" onClick={c ? () => c.nord() : undefined} enfant={<IconCompass size={20} strokeWidth={1.5} />} />
      <B nom="bouclier" onClick={onBouclier} enfant={<IconShield size={20} strokeWidth={1.5} />} />
      <B nom="vue" onClick={c ? () => c.basculerVue() : undefined} enfant={<IconGlobe size={20} strokeWidth={1.5} />} />
      <B nom="position" onClick={onPosition ?? (c ? () => c.recentrer() : undefined)} enfant={<IconLocate size={20} strokeWidth={1.5} />} />
    </div>
  );
}

/** Embranchement d'itinéraire (trait fin), comme sur la console de référence. */
function IconItineraire() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 21v-7M12 14c0-3 2.5-4.5 5-6M12 14c0-3-2.5-4.5-5-6" />
      <circle cx="7" cy="6" r="2" /><circle cx="17" cy="6" r="2" /><circle cx="12" cy="21" r="1.6" />
    </svg>
  );
}
