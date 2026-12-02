/**
 * POD VÉHICULE (Style Verre) — la fiche télémétrie d'un véhicule, la même dans l'app cliente
 * (pendant la course), dans ORION Pro et dans la console : nom du véhicule, immatriculation
 * et matricule, le plan filaire avec ses zones, la pastille d'état cerclée, les liaisons
 * (GPS, réseau) et la flèche ↗ pour ouvrir le détail.
 *
 * Hors du Style Verre, le pod ne s'affiche pas (les autres dessins gardent leurs fiches).
 */
import type { ReactNode } from 'react';
import { PlanVehicule, type ZonesVehicule } from './PlanVehicule';
import { IconSignal, IconWifi } from '../icons';
import { useStyleSur } from '../theme';
import './verre-composants.css';

export type EtatPod = { libelle: string; ton: 'ok' | 'alerte' | 'danger' | 'bleu' | 'neutre' };

export function PodVehicule({ titre, sousTitre, vehicule = 'berline', zones, etat, gps, reseau, reseauLibelle = 'LTE', gpsLibelle = 'GPS', onOuvrir, enfants, toujours = false, compact = false }: {
  titre: string; sousTitre?: ReactNode; vehicule?: 'berline' | 'scooter' | 'moto' | 'suv'; zones?: ZonesVehicule; etat?: EtatPod;
  /** Liaisons : `true` reliée, `false` perdue, `undefined` inconnue (non affichée). */
  gps?: boolean; reseau?: boolean; reseauLibelle?: string; gpsLibelle?: string;
  onOuvrir?: () => void; enfants?: ReactNode;
  /** Afficher aussi hors du Style Verre (console). */
  toujours?: boolean; compact?: boolean;
}) {
  const verre = useStyleSur() === 'verre';
  if (!verre && !toujours) return null;
  return (
    <section className={`v-pod verre-carte${compact ? ' compact' : ''}`} aria-label={titre}>
      <header className="v-pod-tete">
        <div className="v-pod-noms">
          <strong className="v-pod-titre">{titre}</strong>
          {sousTitre && <span className="v-pod-sous">{sousTitre}</span>}
        </div>
        {onOuvrir && (
          <button type="button" className="v-ouvrir v-ouvrir-btn" onClick={onOuvrir} aria-label={titre}>
            <svg viewBox="0 0 18 18" width="18" height="18" aria-hidden="true"><path d="M5 13 L13 5 M7 5 H13 V11" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
        )}
      </header>
      <div className="v-pod-corps">
        <PlanVehicule vehicule={vehicule} zones={zones} />
        <div className="v-pod-etats">
          {etat && <span className={`v-etat ${etat.ton === 'neutre' ? '' : etat.ton}`}>{etat.libelle}</span>}
          {(gps !== undefined || reseau !== undefined) && (
            <div className="v-liaisons">
              {gps !== undefined && <span className={`v-liaison ${gps ? 'ok' : 'off'}`}><IconSignal size={16} strokeWidth={1.5} /> {gpsLibelle}</span>}
              {reseau !== undefined && <span className={`v-liaison ${reseau ? 'ok' : 'off'}`}><IconWifi size={16} strokeWidth={1.5} /> {reseauLibelle}</span>}
            </div>
          )}
        </div>
      </div>
      {enfants}
    </section>
  );
}
