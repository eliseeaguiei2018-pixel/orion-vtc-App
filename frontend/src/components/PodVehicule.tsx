/**
 * POD VÉHICULE, v2 (Style Verre) — la fiche télémétrie d'un véhicule, la même dans l'app
 * cliente (pendant la course), dans ORION Pro et dans la console, dessinée comme le pod
 * « Bus 4120 » de la console de référence : le nom en grand, l'identifiant avec une icône
 * « copier », la flèche ↗, le plan filaire du véhicule avec ses zones colorées, le badge de
 * ligne posé sur le véhicule, la pastille d'état cerclée, les liaisons GPS / LTE, puis la
 * mini-carte (rues, tracé, épingle ou tuile d'incident), l'adresse et la ligne du temps.
 *
 * Hors du Style Verre, le pod ne s'affiche pas (sauf `toujours`, pour la console).
 */
import { useState, type ReactNode } from 'react';
import { PlanVehiculeV2 } from './PlanVehiculeV2';
import type { ZonesVehicule } from './PlanVehicule';
import { IconSignal, IconWifi } from '../icons';
import { useStyleSur } from '../theme';
import { LigneTemps, MiniCarte } from './verreUi';
import './verre-composants.css';

export type EtatPod = { libelle: string; ton: 'ok' | 'alerte' | 'danger' | 'bleu' | 'neutre' };
type Point = { lat: number; lng: number };

export function PodVehicule({
  titre, sousTitre, hash, date, badge, vehicule = 'berline', zones, etat, gps, reseau, reseauLibelle = 'LTE', gpsLibelle = 'GPS', sansSignal = 'Aucun signal',
  carte, ligneTemps, onOuvrir, enfants, toujours = false, compact = false, classe = '', batterie,
}: {
  titre: string; sousTitre?: ReactNode;
  /** Identifiant à copier (immatriculation, numéro de course) : affiché tronqué, avec « copier ». */
  hash?: string;
  /** Horodatage sous le titre (« 10.03.2026, 11:22:18 »). */
  date?: ReactNode;
  /** Badge de ligne posé sur le véhicule (« L · 45623 ») : lettre dans un disque, numéro à côté. */
  badge?: { lettre: string; numero: string };
  vehicule?: 'berline' | 'scooter' | 'moto' | 'suv'; zones?: ZonesVehicule; etat?: EtatPod;
  /** Liaisons : `true` reliée, `false` perdue, `undefined` inconnue (non affichée). */
  gps?: boolean; reseau?: boolean; reseauLibelle?: string; gpsLibelle?: string; sansSignal?: string;
  /** Batterie du téléphone du chauffeur (%), quand l'app l'a transmise. */
  batterie?: number | null;
  /** Mini-carte : tracé, point, incident, titre (« Position du véhicule ») et adresse. */
  carte?: { trace?: Point[] | null; point?: Point | null; incident?: 'panne' | 'accident' | null; titre?: ReactNode; adresse?: ReactNode; /** Fond satellite réel (sinon trame neutre). */ tuiles?: boolean };
  /** Ligne du temps du service (06h → 23h) et position du moment (0 à 1). */
  ligneTemps?: { debut?: string; fin?: string; position: number; segments?: Array<{ debut: number; fin: number; ton?: 'service' | 'course' | 'livraison' }> };
  onOuvrir?: () => void; enfants?: ReactNode;
  /** Afficher aussi hors du Style Verre (console). */
  toujours?: boolean; compact?: boolean; classe?: string;
}) {
  const verre = useStyleSur() === 'verre';
  const [copie, setCopie] = useState(false);
  if (!verre && !toujours) return null;
  const copier = () => {
    if (!hash) return;
    try { void navigator.clipboard?.writeText(hash).then(() => { setCopie(true); window.setTimeout(() => setCopie(false), 1400); }); } catch { /* presse-papiers indisponible */ }
  };
  const hashCourt = hash && hash.length > 14 ? `${hash.slice(0, 13)}…` : hash;
  return (
    <section className={`v-pod verre-carte${compact ? ' compact' : ''}${carte ? ' a-carte' : ''} ${classe}`} aria-label={titre}>
      <header className="v-pod-tete">
        <div className="v-pod-noms">
          <strong className="v-pod-titre">{titre}</strong>
          {date && <span className="v-pod-date">{date}</span>}
          {(hash || sousTitre) && (
            <span className="v-pod-sous">
              {sousTitre}
              {hash && (
                <button type="button" className={`v-pod-hash${copie ? ' ok' : ''}`} onClick={copier} aria-label={`Copier ${hash}`} title={hash}>
                  <span>{hashCourt}</span>
                  <svg viewBox="0 0 20 20" width="15" height="15" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="3" fill="none" stroke="currentColor" strokeWidth="1.4" /><path d="M13 7V5.5A2.5 2.5 0 0 0 10.5 3h-5A2.5 2.5 0 0 0 3 5.5v5A2.5 2.5 0 0 0 5.5 13H7" fill="none" stroke="currentColor" strokeWidth="1.4" /></svg>
                </button>
              )}
            </span>
          )}
        </div>
        {onOuvrir && (
          <button type="button" className="v-ouvrir v-ouvrir-btn" onClick={onOuvrir} aria-label={titre}>
            <svg viewBox="0 0 18 18" width="18" height="18" aria-hidden="true"><path d="M5 13 L13 5 M7 5 H13 V11" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
        )}
      </header>
      <div className="v-pod-corps">
        <div className="v-pod-plan">
          <PlanVehiculeV2 vehicule={vehicule} zones={zones} />
          {badge && <span className="v-pod-badge"><i>{badge.lettre}</i><b>{badge.numero}</b></span>}
        </div>
        <div className="v-pod-etats">
          {etat && <span className={`v-etat ${etat.ton === 'neutre' ? '' : etat.ton}`}>{etat.libelle}</span>}
          {(gps !== undefined || reseau !== undefined || batterie != null) && (
            <div className="v-liaisons">
              {gps !== undefined && <span className={`v-liaison ${gps ? 'ok' : 'off'}`}><IconSignal size={16} strokeWidth={1.5} /> {gps ? gpsLibelle : sansSignal}</span>}
              {reseau !== undefined && gps !== false && <span className={`v-liaison ${reseau ? 'ok' : 'off'}`}><IconWifi size={16} strokeWidth={1.5} /> {reseauLibelle}</span>}
              {batterie != null && <span className={`v-liaison ${batterie > 20 ? 'ok' : 'off'}`}><IconBatterie niveau={batterie} /> {Math.round(batterie)} %</span>}
            </div>
          )}
        </div>
      </div>
      {carte && (
        <div className="v-pod-carte">
          <MiniCarte trace={carte.trace} point={carte.point} incident={carte.incident} tuiles={carte.tuiles} />
          {(carte.titre || carte.adresse) && (
            <div className="v-pod-adresse">
              {carte.titre && <strong>{carte.titre}</strong>}
              {carte.adresse && <span>{carte.adresse}</span>}
            </div>
          )}
        </div>
      )}
      {ligneTemps && <LigneTemps debut={ligneTemps.debut} fin={ligneTemps.fin} position={ligneTemps.position} segments={ligneTemps.segments} icone={<IconVehiculeMini moto={vehicule === 'scooter' || vehicule === 'moto'} />} />}
      {enfants}
    </section>
  );
}

function IconVehiculeMini({ moto }: { moto: boolean }) {
  return moto
    ? <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="6" cy="17" r="2.5" /><circle cx="18" cy="17" r="2.5" /><path d="M8.5 17h6.5l-2-6H8M14 5h3l1.5 6.5" /></svg>
    : <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M5 16V12l2-5h10l2 5v4M3 16h18M7 19v-3M17 19v-3" /></svg>;
}

/** Batterie au trait : le niveau remplit la pile. */
function IconBatterie({ niveau }: { niveau: number }) {
  const w = Math.max(1, Math.min(12, Math.round((niveau / 100) * 12)));
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
      <rect x="3" y="7" width="16" height="10" rx="2.5" /><path d="M21 10.5v3" />
      <rect x="5.5" y="9.5" width={w} height="5" rx="1" fill="currentColor" stroke="none" />
    </svg>
  );
}
