/**
 * PLAN FILAIRE DU VÉHICULE (Style Verre) — la berline ORION vue de profil, dessinée au trait
 * blanc comme un plan d'atelier, découpée en ZONES : avant, portière avant, portière arrière,
 * arrière, toit, roues. Une zone touchée se colore : rouge pour un accident, orange pour une
 * panne ou une réparation, vert pour une vérification faite. C'est le dessin que la fiche d'une
 * course, le pod d'un véhicule dans la console et l'écran du chauffeur partagent.
 *
 *   <PlanVehicule zones={{ 'porte-ar': 'accident', arriere: 'accident' }} />
 *   <PlanVehicule vehicule="scooter" zones={{ coffre: 'panne' }} />
 */
import type { CSSProperties } from 'react';
import './plan-vehicule.css';

export type ZoneVehicule = 'avant' | 'porte-av' | 'porte-ar' | 'arriere' | 'toit' | 'roue-av' | 'roue-ar' | 'coffre';
export type EtatZone = 'accident' | 'panne' | 'ok';
export type ZonesVehicule = Partial<Record<ZoneVehicule, EtatZone>>;

/** Zones touchées d'après un motif d'incident (« choc arrière », « portière », « pneu avant »…). */
export function zonesDepuisMotif(motif: string | null | undefined, etat: EtatZone = 'accident'): ZonesVehicule {
  const m = (motif ?? '').toLowerCase();
  const z: ZonesVehicule = {};
  if (/arri[eè]re|coffre|recul/.test(m)) { z.arriere = etat; z['porte-ar'] = etat; }
  if (/avant|capot|pare-?chocs|frontal|face/.test(m)) z.avant = etat;
  if (/porti[eè]re|lat[eé]ral|flanc|c[oô]t[eé]/.test(m)) { z['porte-av'] = etat; z['porte-ar'] = etat; }
  if (/toit|tonneau|retourn/.test(m)) z.toit = etat;
  if (/pneu|roue|crevaison|jante/.test(m)) { z['roue-av'] = etat; z['roue-ar'] = etat; }
  if (/batterie|moteur|panne|électri|electri|recharge/.test(m)) z.avant = 'panne';
  return z;
}

function Zone({ nom, etat, children }: { nom: ZoneVehicule; etat?: EtatZone; children: React.ReactNode }) {
  return <g data-zone={nom} className={etat ? `zone ${etat}` : 'zone'}>{children}</g>;
}

/** Berline de profil, nez à droite. 400 × 140. */
function Berline({ zones }: { zones: ZonesVehicule }) {
  return (
    <svg className="plan-veh berline" viewBox="0 0 400 140" aria-hidden="true">
      {/* Sol : une ligne, et l'ombre des roues. */}
      <line className="sol" x1="14" y1="123" x2="386" y2="123" />
      {/* Caisse : la silhouette d'un seul trait. */}
      <path className="caisse" d="M 30 100 L 30 80 Q 30 66 42 62 L 98 57 L 142 36 Q 150 32 162 32 L 240 32 Q 252 32 262 38 L 300 57 L 356 64 Q 372 67 374 78 L 374 100 Q 374 106 366 106 L 346 106 A 26 26 0 0 1 290 106 L 108 106 A 26 26 0 0 1 52 106 L 38 106 Q 30 106 30 100 Z" />
      <Zone nom="arriere" etat={zones.arriere}>
        <polygon className="zone-fond" points="30,100 30,80 42,62 98,57 98,106 38,106" />
        <path d="M 30 86 L 60 84" /><path d="M 42 62 L 98 57 L 98 92" />
        <path className="feu" d="M 32 70 Q 31 76 36 78 L 46 76 Q 48 70 44 66 Z" />
        <path d="M 30 96 L 98 96" /><path d="M 36 62 L 36 100" strokeOpacity="0.35" />
      </Zone>
      <Zone nom="porte-ar" etat={zones['porte-ar']}>
        <polygon className="zone-fond" points="150,36 150,106 218,106 218,34" />
        <path d="M 150 36 L 150 106" /><path d="M 218 34 L 218 106" />
        <path className="vitre" d="M 154 40 L 154 56 L 214 56 L 214 36 L 164 36 Z" />
        <rect className="poignee" x="168" y="70" width="18" height="5" rx="2.5" />
        <path d="M 150 96 L 218 96" />
      </Zone>
      <Zone nom="porte-av" etat={zones['porte-av']}>
        <polygon className="zone-fond" points="218,34 218,106 266,106 266,42 252,34" />
        <path d="M 266 42 L 266 106" />
        <path className="vitre" d="M 222 36 L 222 56 L 262 56 L 250 40 L 242 36 Z" />
        <rect className="poignee" x="236" y="70" width="18" height="5" rx="2.5" />
        <rect className="retro" x="262" y="56" width="12" height="9" rx="2" />
        <path d="M 218 96 L 266 96" />
      </Zone>
      <Zone nom="toit" etat={zones.toit}>
        <polygon className="zone-fond" points="142,36 162,32 240,32 262,38 254,44 150,44" />
        <path d="M 142 36 Q 150 32 162 32 L 240 32 Q 252 32 262 38" />
        <path className="vitre" d="M 102 57 L 146 38 L 146 56 Z" />
        <path className="vitre" d="M 268 42 L 300 57 L 266 56 Z" />
      </Zone>
      <Zone nom="avant" etat={zones.avant}>
        <polygon className="zone-fond" points="266,42 300,57 356,64 374,78 374,100 366,106 266,106" />
        <path d="M 300 57 L 356 64" /><path d="M 300 62 L 300 100" strokeOpacity="0.35" />
        <path className="feu" d="M 352 66 Q 366 68 370 76 L 356 78 Q 350 74 352 66 Z" />
        <path d="M 338 96 L 374 96" /><path d="M 358 88 L 372 88" />
        <path d="M 266 96 L 338 96" />
      </Zone>
      <Zone nom="roue-ar" etat={zones['roue-ar']}>
        <circle className="zone-fond" cx="80" cy="100" r="24" />
        <circle className="pneu" cx="80" cy="100" r="22" /><circle className="jante" cx="80" cy="100" r="13" />
        <circle cx="80" cy="100" r="3" />
        {[0, 72, 144, 216, 288].map((a) => <line key={a} x1="80" y1="100" x2={80 + 12 * Math.cos((a - 90) * Math.PI / 180)} y2={100 + 12 * Math.sin((a - 90) * Math.PI / 180)} />)}
      </Zone>
      <Zone nom="roue-av" etat={zones['roue-av']}>
        <circle className="zone-fond" cx="318" cy="100" r="24" />
        <circle className="pneu" cx="318" cy="100" r="22" /><circle className="jante" cx="318" cy="100" r="13" />
        <circle cx="318" cy="100" r="3" />
        {[0, 72, 144, 216, 288].map((a) => <line key={a} x1="318" y1="100" x2={318 + 12 * Math.cos((a - 90) * Math.PI / 180)} y2={100 + 12 * Math.sin((a - 90) * Math.PI / 180)} />)}
      </Zone>
    </svg>
  );
}

/** Scooter de livraison de profil, nez à droite, coffre à l'arrière. 400 × 160. */
function Scooter({ zones }: { zones: ZonesVehicule }) {
  return (
    <svg className="plan-veh scooter" viewBox="0 0 400 160" aria-hidden="true">
      <line className="sol" x1="14" y1="143" x2="386" y2="143" />
      <Zone nom="coffre" etat={zones.coffre}>
        <rect className="zone-fond" x="40" y="44" width="76" height="52" rx="10" />
        <rect x="42" y="46" width="72" height="48" rx="10" /><path d="M 42 62 L 114 62" /><rect className="poignee" x="68" y="52" width="20" height="4" rx="2" />
      </Zone>
      <Zone nom="arriere" etat={zones.arriere}>
        <polygon className="zone-fond" points="60,96 150,78 170,112 150,124 70,124" />
        <path d="M 78 96 L 150 78 L 196 82 L 190 112 L 150 124 L 78 124 Q 64 124 64 110 Z" />
        <path className="selle" d="M 112 76 Q 150 62 190 72 L 196 82 L 150 78 Z" />
        <path d="M 96 124 L 96 110 L 120 104" />
      </Zone>
      <Zone nom="avant" etat={zones.avant}>
        <polygon className="zone-fond" points="196,82 250,60 300,56 318,112 220,120 190,112" />
        <path d="M 196 82 Q 214 70 250 60 L 300 56 L 310 70 L 320 110 L 290 120 L 220 120 L 190 112" />
        <path d="M 262 60 L 290 30 L 318 30" /><path d="M 296 28 L 306 24" />
        <path className="feu" d="M 304 60 Q 318 60 320 74 L 308 76 Q 302 68 304 60 Z" />
        <path d="M 236 70 L 240 100" strokeOpacity="0.4" />
      </Zone>
      <Zone nom="roue-ar" etat={zones['roue-ar']}>
        <circle className="zone-fond" cx="86" cy="120" r="24" />
        <circle className="pneu" cx="86" cy="120" r="22" /><circle className="jante" cx="86" cy="120" r="12" /><circle cx="86" cy="120" r="3" />
      </Zone>
      <Zone nom="roue-av" etat={zones['roue-av']}>
        <circle className="zone-fond" cx="316" cy="120" r="24" />
        <circle className="pneu" cx="316" cy="120" r="22" /><circle className="jante" cx="316" cy="120" r="12" /><circle cx="316" cy="120" r="3" />
      </Zone>
    </svg>
  );
}

export function PlanVehicule({ vehicule = 'berline', zones = {}, largeur, style }: {
  vehicule?: 'berline' | 'scooter' | 'moto' | 'suv'; zones?: ZonesVehicule; largeur?: number | string; style?: CSSProperties;
}) {
  const s: CSSProperties = { ...(largeur !== undefined ? { width: largeur } : {}), ...style };
  return (
    <span className="plan-veh-boite" style={s}>
      {vehicule === 'scooter' || vehicule === 'moto' ? <Scooter zones={zones} /> : <Berline zones={zones} />}
    </span>
  );
}
