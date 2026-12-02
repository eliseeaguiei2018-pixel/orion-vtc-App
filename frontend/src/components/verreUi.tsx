/**
 * PIÈCES DU STYLE VERRE partagées par les quatre interfaces : titre en deux tons, grand chiffre
 * à décimale grise, tuile KPI (En ligne / Hors ligne), courbe fine sur grille pointillée,
 * paliers de volume, carte d'alerte teintée, pilule cerclée. Le dessin suit la console de
 * référence : traits de 1,2 px, blanc sur noir, l'orange pour ce qui demande l'attention.
 */
import { satelliteConfig } from '../mapConfig';
import type { ReactNode } from 'react';
import './verre-composants.css';

/** « Télémétrie » en gris, « Pods de suivi » en blanc. */
export function TitreVerre({ gris, blanc, taille = 'm', classe = '' }: { gris?: ReactNode; blanc: ReactNode; taille?: 's' | 'm' | 'l' | 'xl'; classe?: string }) {
  return (
    <h2 className={`v-titre-2 ${taille} ${classe}`}>
      {gris && <span className="v-titre-gris">{gris}</span>}
      <span className="v-titre-blanc">{blanc}</span>
    </h2>
  );
}

/** 78.3 % — la partie entière en blanc, la décimale et l'unité en gris. */
export function ChiffreVerre({ valeur, decimales, unite, taille = 'm', classe = '' }: { valeur: ReactNode; decimales?: ReactNode; unite?: ReactNode; taille?: 's' | 'm' | 'l' | 'xl'; classe?: string }) {
  return (
    <span className={`v-chiffre-2 ${taille} ${classe}`}>
      <span>{valeur}</span>
      {decimales !== undefined && decimales !== null && <span className="v-dec">{decimales}</span>}
      {unite && <span className="v-unite">{unite}</span>}
    </span>
  );
}

/** Formate un nombre en « 142,580 » (entier, séparateur fin) avec la partie basse en gris. */
export function Nombre({ n, unite }: { n: number; unite?: string }) {
  const s = Math.round(n).toLocaleString('fr-FR');
  // Les trois derniers chiffres en gris, comme « 142,580 » sur la console de référence.
  const coupe = s.length > 4 ? s.length - 3 : s.length;
  return <ChiffreVerre valeur={s.slice(0, coupe)} decimales={s.length > 4 ? s.slice(coupe) : undefined} unite={unite} taille="l" />;
}

/** Tuile « En ligne 12 » : une coche verte ou un triangle rouge, le libellé, le chiffre à droite. */
export function TuileKpi({ libelle, valeur, ton = 'neutre', detail, onClick }: { libelle: ReactNode; valeur: ReactNode; ton?: 'ok' | 'danger' | 'alerte' | 'neutre'; detail?: ReactNode; onClick?: () => void }) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag type={onClick ? 'button' : undefined} className={`v-kpi ${ton}`} onClick={onClick}>
      <span className="v-kpi-ico" aria-hidden="true">
        {ton === 'ok' && <svg viewBox="0 0 24 24" width="18" height="18"><circle cx="12" cy="12" r="10" fill="#3ccc6e" /><path d="M7.5 12.3l3 3 6-6.3" fill="none" stroke="#0b0b0c" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>}
        {ton === 'danger' && <svg viewBox="0 0 24 24" width="18" height="18"><path d="M12 3.5 22 20H2z" fill="#ff4036" /><path d="M12 9.5v5M12 17.2v.6" stroke="#0b0b0c" strokeWidth="2" strokeLinecap="round" /></svg>}
        {ton === 'alerte' && <svg viewBox="0 0 24 24" width="18" height="18"><path d="M12 3.5 22 20H2z" fill="#e8893a" /><path d="M12 9.5v5M12 17.2v.6" stroke="#0b0b0c" strokeWidth="2" strokeLinecap="round" /></svg>}
        {ton === 'neutre' && <svg viewBox="0 0 24 24" width="18" height="18"><circle cx="12" cy="12" r="9" fill="none" stroke="#9a9aa1" strokeWidth="1.5" /><circle cx="12" cy="12" r="3" fill="#9a9aa1" /></svg>}
      </span>
      <span className="v-kpi-lib">{libelle}{detail && <small>{detail}</small>}</span>
      <span className="v-kpi-val">{valeur}</span>
    </Tag>
  );
}

/** Pilule cerclée (« Accident », « En ligne », « Réparation »). */
export function Pilule({ ton = 'neutre', children, point = false }: { ton?: 'ok' | 'alerte' | 'danger' | 'bleu' | 'neutre'; children: ReactNode; point?: boolean }) {
  return <span className={`v-etat ${ton === 'neutre' ? '' : ton}`}>{point && <i aria-hidden="true" />}{children}</span>;
}

/* ------------------------------------------------------------------ Courbe fine */

export interface CourbeVerreProps {
  /** Valeurs (une par pas de temps). */
  valeurs: number[];
  /** Étiquettes de l'axe du bas (au plus 7 affichées). */
  libelles?: string[];
  /** Graduations de l'axe de droite (ex. ['25%', '50%', '75%', '100%']), du bas vers le haut. */
  graduations?: string[];
  /** Ligne cible (valeur), tracée en pointillés. */
  cible?: number; libelleCible?: string;
  /** Échelle : par défaut de 0 au maximum. */
  max?: number; min?: number;
  /** Nombre de premiers points tracés en orange (« creux historique »). */
  accentDebut?: number;
  /** Fenêtre mise en avant [i, j] : bande sombre et points blancs aux bornes. */
  fenetre?: [number, number];
  hauteur?: number;
  /** Deuxième série, grise, plus fine (comparaison). */
  secondaire?: number[];
}

export function CourbeVerre({ valeurs, libelles = [], graduations = [], cible, libelleCible, max, min = 0, accentDebut = 0, fenetre, hauteur = 150, secondaire }: CourbeVerreProps) {
  const L = 600, H = hauteur, G = 8, D = graduations.length ? 44 : 8, B = libelles.length ? 22 : 8, T = 10;
  const n = Math.max(2, valeurs.length);
  const maxi = max ?? Math.max(1, ...valeurs, ...(secondaire ?? []), cible ?? 0);
  const mini = min;
  const x = (i: number) => G + (i / (n - 1)) * (L - G - D);
  const y = (v: number) => H - B - ((v - mini) / Math.max(1e-9, maxi - mini)) * (H - B - T);
  const chemin = (vals: number[]) => vals.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  const pasLib = Math.max(1, Math.ceil(libelles.length / 7));
  return (
    <svg className="v-courbe" viewBox={`0 0 ${L} ${H}`} preserveAspectRatio="none" role="img" aria-label="Courbe">
      {/* Grille pointillée et graduations de droite. */}
      {(graduations.length ? graduations : ['', '', '', '']).map((g, i, arr) => {
        const yy = H - B - ((i + 1) / arr.length) * (H - B - T);
        return <g key={i}><line x1={G} x2={L - D} y1={yy} y2={yy} className="v-courbe-grille" />{g && <text x={L - D + 8} y={yy + 4} className="v-courbe-axe">{g}</text>}</g>;
      })}
      {/* Fenêtre mise en avant : deux bandes sombres, comme un intervalle qu'on examine. */}
      {fenetre && (
        <g className="v-courbe-fenetre">
          <rect x={x(fenetre[0]) - 10} y={T} width={20} height={H - B - T} />
          <rect x={x(fenetre[1]) - 10} y={T} width={20} height={H - B - T} />
        </g>
      )}
      {cible !== undefined && (
        <g>
          <line x1={G} x2={L - D} y1={y(cible)} y2={y(cible)} className="v-courbe-cible" />
          {libelleCible && <text x={G} y={y(cible) - 5} className="v-courbe-axe">{libelleCible}</text>}
        </g>
      )}
      {secondaire && secondaire.length > 1 && <path d={chemin(secondaire)} className="v-courbe-trait secondaire" />}
      <path d={chemin(valeurs)} className="v-courbe-trait" />
      {accentDebut > 1 && <path d={chemin(valeurs.slice(0, accentDebut))} className="v-courbe-trait accent" />}
      {fenetre && [fenetre[0], fenetre[1]].map((i) => <circle key={i} cx={x(i)} cy={y(valeurs[i] ?? 0)} r={3} className="v-courbe-point" />)}
      {libelles.map((l, i) => (i % pasLib === 0 ? <text key={i} x={x(i)} y={H - 6} className="v-courbe-axe" textAnchor={i === 0 ? 'start' : i === libelles.length - 1 ? 'end' : 'middle'}>{l}</text> : null))}
    </svg>
  );
}

/* ------------------------------------------------------------------ Paliers (volume par créneau) */

export interface Palier { libelle: string; valeur: number; delta?: number | null; affiche?: string }

/** « 55k −0 % · 57k −8 % · 56k +6 % » : un palier par créneau, l'écart orange quand il est négatif. */
export function PaliersVerre({ paliers, hauteur = 150, graduations = [], libelles }: { paliers: Palier[]; hauteur?: number; graduations?: string[]; libelles?: string[] }) {
  const L = 600, H = hauteur, G = 6, D = graduations.length ? 40 : 6, B = 22, T = 26;
  const n = Math.max(1, paliers.length);
  const maxi = Math.max(1, ...paliers.map((p) => p.valeur)) * 1.08;
  const mini = Math.min(...paliers.map((p) => p.valeur)) * 0.8;
  const y = (v: number) => H - B - ((v - mini) / Math.max(1e-9, maxi - mini)) * (H - B - T);
  const larg = (L - G - D) / n;
  // Un bruit déterministe sous chaque palier : la mesure brute, grise, sous la valeur retenue.
  const bruit: string[] = [];
  let seed = 7;
  const alea = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  paliers.forEach((p, i) => {
    for (let k = 0; k < 10; k += 1) {
      const xx = G + i * larg + (k / 10) * larg;
      const v = p.valeur * (0.86 + alea() * 0.26);
      bruit.push(`${bruit.length ? 'L' : 'M'}${xx.toFixed(1)},${y(Math.min(v, maxi)).toFixed(1)}`);
    }
  });
  return (
    <svg className="v-paliers" viewBox={`0 0 ${L} ${H}`} preserveAspectRatio="none" role="img" aria-label="Volume par créneau">
      {(graduations.length ? graduations : ['', '', '']).map((g, i, arr) => {
        const yy = H - B - ((i + 1) / arr.length) * (H - B - T);
        return <g key={i}><line x1={G} x2={L - D} y1={yy} y2={yy} className="v-courbe-grille" />{g && <text x={L - D + 8} y={yy + 4} className="v-courbe-axe">{g}</text>}</g>;
      })}
      <path d={bruit.join(' ')} className="v-paliers-bruit" />
      {paliers.map((p, i) => {
        const x0 = G + i * larg + 4, x1 = G + (i + 1) * larg - 4;
        const neg = (p.delta ?? 0) < 0;
        return (
          <g key={i} className={neg ? 'neg' : ''}>
            <line x1={x0} x2={x1} y1={y(p.valeur)} y2={y(p.valeur)} className="v-paliers-trait" />
            <text x={x0} y={y(p.valeur) - 6} className="v-paliers-val">{p.affiche ?? abrege(p.valeur)}</text>
            {p.delta !== undefined && p.delta !== null && <text x={x0} y={y(p.valeur) + 14} className="v-paliers-delta">{p.delta > 0 ? '+' : p.delta < 0 ? '−' : '−'}{Math.abs(Math.round(p.delta))}%</text>}
            {(libelles?.[i] ?? p.libelle) && <text x={(x0 + x1) / 2} y={H - 6} className="v-courbe-axe" textAnchor="middle">{libelles?.[i] ?? p.libelle}</text>}
          </g>
        );
      })}
    </svg>
  );
}

export function abrege(n: number): string {
  if (Math.abs(n) >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (Math.abs(n) >= 1000) return `${(n / 1000).toFixed(n >= 10_000 ? 0 : 1).replace(/\.0$/, '')}k`;
  return String(Math.round(n));
}

/* ------------------------------------------------------------------ Carte d'alerte teintée */

/** « Avertissement · Capacité (2 lignes) » : verre teinté de rouge, point rouge, lignes touchées. */
export function CarteAlerte({ titre, sousTitre, icone, ton = 'rouge', lignes, onOuvrir, enfants }: {
  titre: ReactNode; sousTitre?: ReactNode; icone?: ReactNode; ton?: 'rouge' | 'orange';
  lignes?: Array<{ texte: ReactNode; detail?: ReactNode; quand?: ReactNode }>; onOuvrir?: () => void; enfants?: ReactNode;
}) {
  return (
    <section className={`v-alerte verre-carte ${ton}`}>
      <header className="v-alerte-tete">
        <div className="v-alerte-titres">
          <strong>{titre}</strong>
          {sousTitre && <span>{icone}{sousTitre}</span>}
        </div>
        {onOuvrir && <button type="button" className="v-ouvrir-btn" onClick={onOuvrir} aria-label="Ouvrir"><svg viewBox="0 0 18 18" width="18" height="18" aria-hidden="true"><path d="M5 13 L13 5 M7 5 H13 V11" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg></button>}
      </header>
      {lignes?.map((l, i) => (
        <div key={i} className="v-alerte-ligne">
          <i className="v-alerte-point" aria-hidden="true" />
          <div className="v-alerte-corps">
            <strong>{l.texte}</strong>
            {l.quand && <small>{l.quand}</small>}
            {l.detail && <span className="v-alerte-detail">{l.detail}</span>}
          </div>
        </div>
      ))}
      {enfants}
    </section>
  );
}

/* ------------------------------------------------------------------ Mini-carte de pod */

/** Un plan de rues stylisé (grille inclinée), un tracé blanc, une épingle ; l'incident en tuile colorée. */
/** Projection Web Mercator en pixels « monde » au zoom z (tuiles de 256 px). */
function mercator(p: { lat: number; lng: number }, z: number): { x: number; y: number } {
  const n = 256 * 2 ** z;
  const lat = Math.max(-85, Math.min(85, p.lat)) * Math.PI / 180;
  return { x: ((p.lng + 180) / 360) * n, y: ((1 - Math.log(Math.tan(lat) + 1 / Math.cos(lat)) / Math.PI) / 2) * n };
}

/**
 * Mini-carte d'un pod : la VRAIE imagerie satellite autour du véhicule (tuiles du même fond que
 * la grande carte), le tracé en blanc et le repère. Sans tuiles (économie de données, pas de
 * réseau), une trame de rues neutre tient lieu de fond — jamais une fausse carte nommée.
 */
export function MiniCarte({ trace, point, incident, hauteur = 120, tuiles = true }: {
  trace?: Array<{ lat: number; lng: number }> | null; point?: { lat: number; lng: number } | null; incident?: 'panne' | 'accident' | null; hauteur?: number;
  /** Fond satellite réel (sinon trame neutre). */
  tuiles?: boolean;
}) {
  const L = 300, H = 150;
  const pts = (trace && trace.length > 1 ? trace : point ? [point] : []);
  let d = '';
  let pin: { x: number; y: number } | null = null;
  const images: Array<{ cle: string; src: string; x: number; y: number }> = [];
  if (pts.length) {
    const lats = pts.map((p) => p.lat), lngs = pts.map((p) => p.lng);
    const minLat = Math.min(...lats), maxLat = Math.max(...lats), minLng = Math.min(...lngs), maxLng = Math.max(...lngs);
    const centre = point ?? { lat: (minLat + maxLat) / 2, lng: (minLng + maxLng) / 2 };
    // Zoom : le tracé tient dans le cadre (marge 20 %), un point seul se voit au zoom 15.
    let z = 15;
    if (pts.length > 1) {
      for (z = 15; z > 10; z -= 1) {
        const a = mercator({ lat: maxLat, lng: minLng }, z), b = mercator({ lat: minLat, lng: maxLng }, z);
        if (b.x - a.x <= L * 0.8 && b.y - a.y <= H * 0.8) break;
      }
    }
    const c = mercator(centre, z);
    const px = (p: { lat: number; lng: number }) => { const m = mercator(p, z); return { x: m.x - c.x + L / 2, y: m.y - c.y + H / 2 }; };
    const xy = pts.map(px);
    d = pts.length > 1 ? xy.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ') : '';
    pin = point ? px(point) : xy[xy.length - 1]!;
    if (tuiles) {
      const x0 = c.x - L / 2, y0 = c.y - H / 2;
      const n = 2 ** z;
      for (let tx = Math.floor(x0 / 256); tx <= Math.floor((x0 + L) / 256); tx += 1) {
        for (let ty = Math.floor(y0 / 256); ty <= Math.floor((y0 + H) / 256); ty += 1) {
          if (ty < 0 || ty >= n) continue;
          const txm = ((tx % n) + n) % n;
          images.push({ cle: `${z}/${txm}/${ty}`, src: satelliteConfig().tuiles.replace('{z}', String(z)).replace('{x}', String(txm)).replace('{y}', String(ty)), x: tx * 256 - x0, y: ty * 256 - y0 });
        }
      }
    }
  } else pin = { x: L / 2, y: H / 2 };
  return (
    <div className={`v-mini-carte${images.length ? ' reelle' : ''}`} style={{ height: hauteur }} aria-hidden="true">
      {images.length > 0 && (
        <div className="v-mini-tuiles" style={{ aspectRatio: `${L} / ${H}` }}>
          {images.map((im) => <img key={im.cle} src={im.src} alt="" loading="lazy" decoding="async" draggable={false} style={{ left: `${(im.x / L) * 100}%`, top: `${(im.y / H) * 100}%` }} />)}
        </div>
      )}
      <svg viewBox={`0 0 ${L} ${H}`} preserveAspectRatio="xMidYMid slice">
        {images.length === 0 && (
          <g className="v-mini-rues" transform={`rotate(-18 ${L / 2} ${H / 2})`}>
            {Array.from({ length: 9 }, (_, i) => <line key={`h${i}`} x1={-80} x2={L + 80} y1={-30 + i * 28} y2={-30 + i * 28} className={i % 3 === 1 ? 'large' : ''} />)}
            {Array.from({ length: 12 }, (_, i) => <line key={`v${i}`} y1={-80} y2={H + 80} x1={-40 + i * 34} x2={-40 + i * 34} className={i % 4 === 2 ? 'large' : ''} />)}
          </g>
        )}
        {incident && pin && <rect x={pin.x - 26} y={pin.y - 26} width={52} height={52} rx={4} className={`v-mini-incident ${incident}`} transform={`rotate(-18 ${pin.x} ${pin.y})`} />}
        {d && <path d={d} className="v-mini-trace-bord" />}
        {d && <path d={d} className="v-mini-trace" />}
        {pin && !incident && (
          <g transform={`translate(${pin.x} ${pin.y})`} className="v-mini-pin">
            <path d="M0 2c-4-5-6-8-6-11a6 6 0 0 1 12 0c0 3-2 6-6 11z" transform="translate(0 -2)" />
            <circle cx="0" cy="-11" r="2.2" />
          </g>
        )}
        {pin && incident && (
          <g transform={`translate(${pin.x} ${pin.y})`} className={`v-mini-cle ${incident}`}>
            <path d="M-7 7l8-8M3-3a3.5 3.5 0 1 0 4-4l-2 2-2-2 2-2a3.5 3.5 0 0 0-4 4z" fill="none" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="0" cy="12" r="2" />
          </g>
        )}
      </svg>
    </div>
  );
}

/** Ligne du temps « 06AM ─────●───── 11PM » avec le curseur à la position du moment. */
export function LigneTemps({ debut = '06h', fin = '23h', position = 0.5, icone, segments }: {
  debut?: string; fin?: string; position?: number; icone?: ReactNode;
  /** Périodes réelles sur la journée (fractions 0..1) : service en ligne, courses, livraisons. */
  segments?: Array<{ debut: number; fin: number; ton?: 'service' | 'course' | 'livraison' }>;
}) {
  const b = (x: number) => Math.max(0, Math.min(1, x));
  return (
    <div className="v-ligne-temps" aria-hidden="true">
      <span>{debut}</span>
      <div className="v-ligne-piste">
        {segments?.map((s, i) => <i key={i} className={`v-ligne-segment ${s.ton ?? 'course'}`} style={{ left: `${b(s.debut) * 100}%`, width: `${Math.max(0.6, (b(s.fin) - b(s.debut)) * 100)}%` }} />)}
        <i className="v-ligne-curseur" style={{ left: `${b(position) * 100}%` }}>{icone}</i>
      </div>
      <span>{fin}</span>
    </div>
  );
}
