/**
 * PIÈCES DE VERRE « DARK SPATIAL MOBILITY » — carte de verre, pilule de verre, carte KPI flottante.
 * Verre olive dépoli, bordure d'un pixel, reflet sur l'arête haute, flèche ↗ pour ouvrir le détail.
 */
import type { CSSProperties, ReactNode } from 'react';
import '../verre-composants.css';

/** Carte de verre : titre et sous-titre en haut, ↗ dans l'angle, contenu libre. */
export function GlassCard({ titre, sousTitre, onOuvrir, enfants, children, classe = '', style, dense = false }: {
  titre?: ReactNode; sousTitre?: ReactNode; onOuvrir?: () => void; enfants?: ReactNode; children?: ReactNode; classe?: string; style?: CSSProperties;
  /** Verre plus sombre et plus couvrant (sur une zone claire de la carte). */
  dense?: boolean;
}) {
  return (
    <section className={`verre-carte v-glass${dense ? ' dense' : ''} ${classe}`} style={style}>
      {(titre || sousTitre) && (
        <header className="v-glass-tete">
          <div className="v-glass-titres">{titre && <strong>{titre}</strong>}{sousTitre && <span>{sousTitre}</span>}</div>
        </header>
      )}
      {onOuvrir && <FlecheOuvrir onClick={onOuvrir} />}
      {children ?? enfants}
    </section>
  );
}

/** La flèche ↗ dans l'angle : « ouvrir le détail ». */
export function FlecheOuvrir({ onClick, libelle = 'Ouvrir' }: { onClick?: () => void; libelle?: string }) {
  return (
    <button type="button" className="v-ouvrir-btn v-glass-ouvrir" onClick={onClick} aria-label={libelle}>
      <svg viewBox="0 0 18 18" width="18" height="18" aria-hidden="true"><path d="M5 13 L13 5 M7 5 H13 V11" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
    </button>
  );
}

/** Pilule de verre (sélecteur, filtre) : icône à gauche, texte, chevron à droite si c'est un menu. */
export function GlassPillButton({ icone, children, chevron = false, actif = false, onClick, classe = '', libelle, badge }: {
  icone?: ReactNode; children?: ReactNode; chevron?: boolean; actif?: boolean; onClick?: () => void; classe?: string; libelle?: string;
  /** Pastille rouge (nombre) sur la pilule, comme la cloche de notifications. */
  badge?: number;
}) {
  return (
    <button type="button" className={`v-pilule${actif ? ' on' : ''} ${classe}`} onClick={onClick} aria-label={libelle} aria-pressed={actif || undefined}>
      {icone}{children && <span>{children}</span>}
      {chevron && <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>}
      {badge !== undefined && badge > 0 && <b className="v-pilule-badge">{badge > 9 ? '9+' : badge}</b>}
    </button>
  );
}

/** Carte KPI flottante sur la carte : libellé, sous-ligne, grand chiffre fin, ↗. */
export function FloatingKpiCard({ libelle, sousLibelle, valeur, unite, onOuvrir, classe = '', style }: {
  libelle: ReactNode; sousLibelle?: ReactNode; valeur: ReactNode; unite?: ReactNode; onOuvrir?: () => void; classe?: string; style?: CSSProperties;
}) {
  return (
    <section className={`verre-carte v-kpi-flottant ${classe}`} style={style}>
      <div className="v-glass-titres"><strong>{libelle}</strong>{sousLibelle && <span>{sousLibelle}</span>}</div>
      {onOuvrir && <FlecheOuvrir onClick={onOuvrir} />}
      <span className="v-chiffre-2 l v-kpi-flottant-val"><span>{valeur}</span>{unite && <span className="v-unite">{unite}</span>}</span>
    </section>
  );
}
