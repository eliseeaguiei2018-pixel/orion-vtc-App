/**
 * PLAN FILAIRE DU VÉHICULE, v2 (Style Verre) — le dessin technique de profil rendu par Blender
 * (traits Freestyle : silhouette, vitres, portes, jantes) posé en blanc, et ses ZONES colorées
 * comme sur une fiche d'atelier : rouge pour un accident, orange pour une panne, vert pour une
 * vérification faite. La zone colore à la fois le remplissage (silhouette) et les traits.
 *
 * Deux images par véhicule dans /rendus/verre : `<nom>-plan` (traits) et `<nom>-plan-masque`
 * (silhouette pleine). Le découpage des zones est un simple rectangle (clip-path) sur l'image.
 * Si les images manquent, le plan SVG dessiné à la main (PlanVehicule.tsx) prend le relais.
 *
 *   <PlanVehiculeV2 zones={{ 'porte-ar': 'accident', arriere: 'accident' }} />
 */
import { useState, type CSSProperties } from 'react';
import { rendu } from './Vehicules';
import { PlanVehicule, type EtatZone, type ZonesVehicule, type ZoneVehicule } from './PlanVehicule';
import './plan-vehicule.css';

type Vehicule = 'berline' | 'suv' | 'scooter' | 'moto';
/** Rectangle d'une zone, en % de l'image : [gauche, haut, droite, bas]. Le nez est à gauche. */
type Rect = [number, number, number, number];

const ZONES: Record<'berline' | 'suv' | 'scooter', Partial<Record<ZoneVehicule, Rect>>> = {
  berline: {
    avant: [2, 34, 40, 80], 'roue-av': [14, 44, 32, 86], 'porte-av': [40, 14, 57, 80], 'porte-ar': [57, 14, 73, 80],
    toit: [36, 12, 78, 40], arriere: [73, 34, 98, 80], 'roue-ar': [68, 44, 86, 86],
  },
  suv: {
    avant: [2, 30, 40, 82], 'roue-av': [14, 44, 32, 88], 'porte-av': [40, 10, 57, 82], 'porte-ar': [57, 10, 73, 82],
    toit: [34, 8, 80, 36], arriere: [73, 30, 98, 82], 'roue-ar': [68, 44, 86, 88],
  },
  scooter: {
    coffre: [70, 4, 98, 42], arriere: [46, 38, 98, 100], avant: [2, 8, 42, 100], 'roue-av': [2, 55, 34, 100], 'roue-ar': [62, 62, 92, 100], toit: [68, 4, 98, 42],
  },
};
const RATIO: Record<'berline' | 'suv' | 'scooter', string> = { berline: '1600 / 640', suv: '1600 / 700', scooter: '1100 / 900' };

export function PlanVehiculeV2({ vehicule = 'berline', zones = {}, largeur, style, classe = '' }: {
  vehicule?: Vehicule; zones?: ZonesVehicule; largeur?: number | string; style?: CSSProperties; classe?: string;
}) {
  const nom = vehicule === 'moto' ? 'scooter' : vehicule;
  const [absent, setAbsent] = useState(false);
  if (absent) return <PlanVehicule vehicule={vehicule} zones={zones} largeur={largeur} style={style} />;
  const plan = rendu(`verre/${nom}-plan`);
  const masque = rendu(`verre/${nom}-plan-masque`);
  const rects = ZONES[nom];
  const inset = ([g, h, d, b]: Rect) => `inset(${h}% ${100 - d}% ${100 - b}% ${g}%)`;
  return (
    <div className={`plan-v2 ${nom} ${classe}`} style={{ width: largeur, aspectRatio: RATIO[nom], ...style }} aria-hidden="true">
      {/* Vérifie que l'image existe (sinon : plan SVG). */}
      <img src={plan} alt="" hidden onError={() => setAbsent(true)} />
      <i className="plan-v2-traits" style={{ maskImage: `url(${plan})`, WebkitMaskImage: `url(${plan})` } as CSSProperties} />
      {(Object.entries(zones) as [ZoneVehicule, EtatZone][]).map(([z, etat]) => {
        const r = rects[z];
        if (!r || !etat) return null;
        const clip = inset(r);
        return (
          <span key={z} className={`plan-v2-zone ${etat}`} data-zone={z}>
            <i className="plan-v2-fond" style={{ maskImage: `url(${masque})`, WebkitMaskImage: `url(${masque})`, clipPath: clip } as CSSProperties} />
            <i className="plan-v2-lignes" style={{ maskImage: `url(${plan})`, WebkitMaskImage: `url(${plan})`, clipPath: clip } as CSSProperties} />
          </span>
        );
      })}
    </div>
  );
}
