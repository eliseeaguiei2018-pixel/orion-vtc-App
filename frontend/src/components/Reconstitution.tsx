/**
 * RECONSTITUTION DE LA SCÈNE (Style Verre) — la vignette « caméra de bord » d'un incident :
 * le véhicule ORION rendu en blanc sur l'asphalte noir, le second véhicule en fil de fer
 * rouge (accident), des silhouettes filaires de piétons, les marquages au sol en traits
 * blancs. Un tableau, pas une vidéo : il dit d'un coup d'œil de quel côté le véhicule a été
 * touché, d'après le motif de l'alerte ; la vraie séquence vidéo s'ouvre avec le bouton.
 *
 *   <Reconstitution type="accident" zone="arriere" legende="Riviéra Golf · 10:42" />
 */
import type { ReactNode } from 'react';
import { rendu } from './Vehicules';
import type { ZoneVehicule } from './PlanVehicule';
import './verre-composants.css';

export function Reconstitution({ type = 'accident', zone = 'arriere', vehicule = 'berline', legende, onOuvrir, hauteur, enfants }: {
  type?: 'accident' | 'panne' | 'rien'; zone?: ZoneVehicule; vehicule?: 'berline' | 'scooter' | 'suv';
  legende?: ReactNode; onOuvrir?: () => void; hauteur?: number | string; enfants?: ReactNode;
}) {
  // Le second véhicule se place du côté touché ; sinon, derrière.
  const devant = zone === 'avant' || zone === 'porte-av' || zone === 'roue-av';
  const blanc = vehicule === 'scooter' ? 'verre/scooter-blanc' : vehicule === 'suv' ? 'verre/suv-blanc' : 'verre/berline-blanche-haut';
  return (
    <figure className="v-scene" style={hauteur !== undefined ? { height: hauteur } : undefined}>
      {/* Marquages au sol : passage piéton, voies, pointillés — en perspective, au trait blanc. */}
      <svg className="v-scene-sol" viewBox="0 0 400 225" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <g className="v-scene-traits">
          {Array.from({ length: 9 }, (_, i) => <path key={`z${i}`} d={`M ${40 + i * 24} 28 L ${16 + i * 24} 92`} />)}
          {Array.from({ length: 7 }, (_, i) => <path key={`l${i}`} d={`M ${230 + i * 26} 22 L ${300 + i * 34} 118`} />)}
          {Array.from({ length: 8 }, (_, i) => <path key={`b${i}`} d={`M ${20 + i * 48} 196 L ${44 + i * 48} 168`} />)}
          <path d="M 0 118 L 400 78" strokeDasharray="14 10" />
          <path d="M 0 164 L 400 128" strokeDasharray="14 10" />
          <path d="M 120 10 L 150 60" strokeOpacity="0.5" /><path d="M 158 8 L 186 58" strokeOpacity="0.5" />
        </g>
      </svg>
      {/* Éventail de capteurs de la caméra de bord : des arcs clairs qui balaient devant le véhicule. */}
      <svg className="v-scene-capteurs" viewBox="0 0 400 225" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => <path key={i} d={`M ${150 + i * 14} ${96 - i * 10} A ${60 + i * 22} ${60 + i * 22} 0 0 1 ${150 + i * 14} ${150 + i * 10}`} style={{ opacity: 0.9 - i * 0.18 }} />)}
        {[0, 1, 2].map((i) => <path key={`b${i}`} d={`M ${118 - i * 10} ${130 + i * 12} A ${40 + i * 16} ${40 + i * 16} 0 0 0 ${150 - i * 8} ${175 + i * 8}`} style={{ opacity: 0.7 - i * 0.2 }} />)}
      </svg>
      {/* Le véhicule ORION, blanc ; le second véhicule, filaire rouge, du côté touché. */}
      <img className={`v-scene-vehicule ${devant ? 'recule' : ''}`} src={rendu(blanc)} alt="" draggable={false} />
      {type === 'accident' && <img className={`v-scene-autre ${devant ? 'devant' : 'derriere'}`} src={rendu('verre/berline-filaire-rouge-haut')} alt="" draggable={false} />}
      {type === 'panne' && <span className="v-scene-halo" aria-hidden="true" />}
      {/* Témoins filaires. */}
      <img className="v-scene-pieton p1" src={rendu('verre/pieton-debout')} alt="" draggable={false} />
      <img className="v-scene-pieton p2" src={rendu('verre/pieton-marche')} alt="" draggable={false} />
      {type === 'accident' && <img className="v-scene-pieton p3" src={rendu('verre/pieton-allonge')} alt="" draggable={false} />}
      {onOuvrir && (
        <button type="button" className="v-scene-lire" onClick={onOuvrir} aria-label="Ouvrir la séquence">
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M9 6.5 L17 12 L9 17.5 Z" fill="currentColor" /></svg>
        </button>
      )}
      {legende && <figcaption className="v-scene-legende">{legende}</figcaption>}
      {enfants}
    </figure>
  );
}

/**
 * CARTE « CAMÉRA DE BORD » : la scène dans une carte de verre, avec son titre, l'adresse ou l'heure
 * et la flèche ↗ pour ouvrir la séquence — comme la carte « Live Webcam » de la console de référence.
 */
export function CarteCamera({ titre, sousTitre, onOuvrir, classe = '', ...scene }: {
  titre: ReactNode; sousTitre?: ReactNode; onOuvrir?: () => void; classe?: string;
} & Parameters<typeof Reconstitution>[0]) {
  return (
    <section className={`v-camera verre-carte ${classe}`} aria-label={typeof titre === 'string' ? titre : undefined}>
      <div className="v-camera-tete"><strong>{titre}</strong>{sousTitre && <span>{sousTitre}</span>}</div>
      {onOuvrir && (
        <button type="button" className="v-ouvrir-btn" onClick={onOuvrir} aria-label="Ouvrir la séquence">
          <svg viewBox="0 0 18 18" width="18" height="18" aria-hidden="true"><path d="M5 13 L13 5 M7 5 H13 V11" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
      )}
      <Reconstitution {...scene} />
    </section>
  );
}
