/**
 * LE PRIX DU SERVEUR, DANS L'APPLICATION.
 *
 * Sans serveur relié, l'application calcule elle-même le prix. Ce fichier reproduit, règle
 * pour règle, le calcul du serveur ORION avec ses réglages d'origine : barème, facteur de la
 * commune de départ, frais de prise en charge des secteurs résidentiels, forfaits entre
 * zones, supplément de retour à vide, prix plancher, trafic selon l'heure et la densité des
 * zones traversées. Le prix affiché hors serveur est donc celui que le serveur annoncerait.
 *
 * Ce que seul un serveur relié connaît, et qui ne peut pas figurer ici :
 *  - la majoration de forte demande (plafonnée à 1,3 par défaut), qui dépend des commandes
 *    en cours dans le quartier ;
 *  - les réglages modifiés depuis la console (barème, zones, forfaits) ;
 *  - les codes promo.
 *
 * Sources recopiées : backend/src/modules/services/ride/pricing.ts (estimatePrice),
 * backend/src/modules/settings/service.ts (DEFAULT_ZONES, tripPricing),
 * backend/src/modules/geo-ci/zones.ts (ALL_ZONES, trafficInfo),
 * backend/src/modules/services/delivery/deliveryModule.ts (DELIVERY_TARIFF).
 * Le test backend/tests/prix-application.test.ts compare les deux calculs trajet par trajet :
 * il échoue dès qu'un côté change sans l'autre.
 *
 * Fichier sans dépendance (ni navigateur, ni réglages de build) : le test du serveur l'importe tel quel.
 */

import { PEAGES, dansDistrictAbidjan, sortDAbidjan, type Peage } from './routesAbidjan';
import { brancherDensite, reglesTrafic, traficTrajet, type ReglesTrafic, type TraficTrajet } from './traficItineraire';

export interface Pt { lat: number; lng: number }
export type NiveauTrafic = 'fluid' | 'dense' | 'jam';

/** Distance à vol d'oiseau en mètres (même formule que le serveur). */
export function distanceVol(a: Pt, b: Pt): number {
  const R = 6_371_000;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.sin(dLng / 2) ** 2 * Math.cos(rad(a.lat)) * Math.cos(rad(b.lat));
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Barème des courses (DEFAULT_PRICING du serveur). */
export const BAREME = {
  // Grille 2.8.4 : 20 % sous Yango à tout moment, le temps facturé étant la durée réelle avec
  // trafic, et DEUX PALIERS au kilomètre (115 F jusqu'à 12 km, 30 F au-delà), calée sur cinq
  // relevés Yango (23/11, 02/12, 03/12 en pointe, 05/12 fluide) : voir DEFAULT_PRICING du serveur.
  baseFare: 200, perKm: 115, perMinute: 29, minFare: 700, avgSpeedKmh: 24,
  perKmAuDela: 30, seuilKm: 12,
  tvaRate: 0.05, feeRate: 0.1, insuranceRate: 0.04, trafficWeight: 0.6, stopFee: 250,
  bodySurcharge: { berline: 1, suv: 1.08 } as Record<string, number>,
  /** Majoration de chaque gamme par rapport à l'Argent, en pour cent du prix de la course. */
  majorationsPct: { argent: 0, or: 5, diamant: 15 } as Record<Gamme, number>,
  /** Même majoration quand la course sort du district d'Abidjan : 10 % entre les gammes. */
  majorationsPctHorsAbidjan: { argent: 0, or: 10, diamant: 20 } as Record<Gamme, number>,
  /** Hors du district d'Abidjan : la remise sous Yango est annulée (+25 % sur toutes les gammes). */
  horsAbidjanPct: 25,
  /** Plafond des majorations du moment (trafic × demande), en % du prix au compteur : la course reste sous le prix de base de Yango. */
  plafondMajorationsPct: 15,
  /** Mise à disposition à l'heure (Abidjan) : prix TTC d'une heure en Argent, durée permise. */
  miseADisposition: { tarifHeure: 5000, minHeures: 2, maxHeures: 12 } as const,
};
/** Postes de péage et montants (DEFAULT_PRICING.peages du serveur). */
export const PEAGES_TARIF: readonly Peage[] = PEAGES;

export type Gamme = 'argent' | 'or' | 'diamant';
const ORDRE_GAMMES: readonly Gamme[] = ['argent', 'or', 'diamant'];

/**
 * Supplément TTC d'une gamme quand l'Argent coûte `montantArgent`, comme `supplementGamme`
 * du serveur : le pourcentage de la gamme (Or 5 %, Diamant 15 %) arrondi à 50 F, avec au
 * moins 50 F d'écart entre deux gammes ; une course gratuite le reste.
 */
/**
 * GRILLE DE LA DIRECTION reçue du serveur (config publique, en direct) : ajustement général des
 * prix et écarts entre gammes réglés par le PDG dans la console. Les aperçus de l'app suivent
 * le serveur sans nouvelle version de l'application.
 */
export interface GrillePrixServeur {
  ajustementPct: number;
  majorationsPct: { or: number; diamant: number };
  majorationsPctHorsAbidjan: { or: number; diamant: number };
  /** Hors du district d'Abidjan : majoration générale, toutes gammes (%). */
  horsAbidjanPct: number;
  /** Plafond des majorations du moment (trafic × demande), en % du prix au compteur. */
  plafondMajorationsPct?: number;
  /** Coefficient de chaque gamme réglé en console (Tarification). */
  multipliers: Record<Gamme, number>;
  /** Barème hors taxes en vigueur (courses, puis livraisons à moto). */
  bareme: BaremeHT;
  livraison: BaremeHT;
  /** Règle du temps d'approche (vitesse moyenne réglée en console, détours de la route). */
  approche: { vitesseKmh: number; facteurRoute: number };
  /** Trafic sur l'itinéraire (heures de pointe, points de blocage) réglé en console. */
  trafic?: Partial<ReglesTrafic>;
}

/** Règles du trafic en vigueur (celles du serveur, reçues avec la grille). */
let REGLES_TRAFIC: ReglesTrafic = reglesTrafic();

/** Temps d'approche : même règle que le serveur ORION (40 km/h par défaut, détours × 1,35). */
const APPROCHE = { vitesseKmh: 40, facteurRoute: 1.35 };
const FACTEUR_TRAFIC: Record<string, number> = { fluid: 1, dense: 1.15, jam: 1.35 };
/** Minutes d'approche d'un chauffeur à `metres` (vol d'oiseau) du client, trafic compris. */
export function minutesApproche(metres: number, trafic?: string): number {
  const km = (metres / 1000) * APPROCHE.facteurRoute;
  const vitesse = APPROCHE.vitesseKmh / (FACTEUR_TRAFIC[trafic ?? 'fluid'] ?? 1);
  return Math.max(1, Math.round((km / vitesse) * 60));
}
interface BaremeHT { baseFare: number; perKm: number; perMinute: number; minFare: number; perKmAuDela?: number; seuilKm?: number }
/** Reprend un barème reçu du serveur, champ par champ, s'il est plausible (sinon on garde le nôtre). */
function reprendreBareme(cible: BaremeHT, recu: Partial<BaremeHT> | undefined): void {
  if (!recu) return;
  for (const k of ['baseFare', 'perKm', 'perMinute', 'minFare', 'perKmAuDela', 'seuilKm'] as const) {
    const v = recu[k];
    if (typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 100_000) cible[k] = v;
  }
  // Un barème reçu sans second palier est linéaire : le second palier suit le premier.
  if (recu.perKm !== undefined && recu.perKmAuDela === undefined) cible.perKmAuDela = cible.perKm;
}
/** Coût de la distance hors taxes, comme le serveur : premier palier jusqu'au seuil, second au-delà. */
export function coutDistance(km: number, b: BaremeHT): number {
  const seuil = b.seuilKm ?? 12;
  const auDela = b.perKmAuDela ?? b.perKm;
  return Math.min(km, seuil) * b.perKm + Math.max(0, km - seuil) * auDela;
}
let ajustementDirection = 1;
/** Coefficients des gammes reçus du serveur ; sans eux, l'aperçu garde ceux livrés avec l'app. */
const COEF_GAMMES: Partial<Record<Gamme, number>> = {};
export function coefGamme(gamme: string, parDefaut: number): number {
  return COEF_GAMMES[gamme as Gamme] ?? parDefaut;
}
export function appliquerGrillePrix(g: Partial<GrillePrixServeur> | undefined | null): void {
  if (!g) return;
  if (typeof g.ajustementPct === 'number' && Number.isFinite(g.ajustementPct)) ajustementDirection = 1 + Math.min(100, Math.max(-50, g.ajustementPct)) / 100;
  if (g.majorationsPct) Object.assign(BAREME.majorationsPct, { or: g.majorationsPct.or, diamant: g.majorationsPct.diamant });
  if (g.majorationsPctHorsAbidjan) Object.assign(BAREME.majorationsPctHorsAbidjan, { or: g.majorationsPctHorsAbidjan.or, diamant: g.majorationsPctHorsAbidjan.diamant });
  if (typeof g.horsAbidjanPct === 'number' && Number.isFinite(g.horsAbidjanPct) && g.horsAbidjanPct >= 0 && g.horsAbidjanPct <= 200) BAREME.horsAbidjanPct = g.horsAbidjanPct;
  if (typeof g.plafondMajorationsPct === 'number' && Number.isFinite(g.plafondMajorationsPct) && g.plafondMajorationsPct >= 0 && g.plafondMajorationsPct <= 100) BAREME.plafondMajorationsPct = g.plafondMajorationsPct;
  if (g.multipliers) {
    for (const k of ORDRE_GAMMES) {
      const v = g.multipliers[k];
      if (typeof v === 'number' && Number.isFinite(v) && v > 0 && v <= 10) COEF_GAMMES[k] = v;
    }
  }
  reprendreBareme(BAREME, g.bareme);
  reprendreBareme(BAREME_LIVRAISON, g.livraison);
  const a = g.approche;
  if (a && Number.isFinite(a.vitesseKmh) && a.vitesseKmh >= 5 && a.vitesseKmh <= 120) APPROCHE.vitesseKmh = a.vitesseKmh;
  if (a && Number.isFinite(a.facteurRoute) && a.facteurRoute >= 1 && a.facteurRoute <= 2) APPROCHE.facteurRoute = a.facteurRoute;
  if (g.trafic && typeof g.trafic === 'object') REGLES_TRAFIC = reglesTrafic(g.trafic);
}

export function supplementGamme(gamme: Gamme, montantArgent: number, horsAbidjan = false): number {
  if (montantArgent <= 0) return 0;
  const grille = horsAbidjan ? BAREME.majorationsPctHorsAbidjan : BAREME.majorationsPct;
  let supplement = 0, pctPrecedent = 0;
  for (const g of ORDRE_GAMMES) {
    const pct = Math.max(0, grille[g]);
    const calcule = arrondi50((montantArgent * pct) / 100);
    supplement = pct > pctPrecedent ? Math.max(calcule, supplement + 50) : calcule;
    pctPrecedent = pct;
    if (g === gamme) break;
  }
  return supplement;
}

/** Barème des livraisons à moto (DELIVERY_TARIFF du serveur). */
export const BAREME_LIVRAISON = { baseFare: 218, perKm: 69, perMinute: 6, minFare: 600, avgSpeedKmh: 26 as const };

/** Zone tarifaire : commune ou secteur résidentiel, avec ses règles de prix. */
export interface ZoneTarif {
  id: string; name: string; factor: number; lat: number; lng: number; radiusKm: number;
  /** Frais de prise en charge du secteur (F CFA), ajoutés au prix fixe. */
  pickupFee?: number;
  /** Forfaits vers d'autres zones : remplacent le calcul au kilomètre. */
  flatRates?: { toZoneId: string; price: number }[];
  /** Supplément quand la course se termine dans cette zone (retour à vide). */
  emptyReturnFee?: number;
  /** Prix plancher d'une course qui démarre dans ce secteur. */
  premiumFloor?: number;
}

/** Zones tarifaires d'origine (DEFAULT_ZONES du serveur). */
export const ZONES_TARIF: ZoneTarif[] = [
  { id: 'plateau', name: 'Plateau', factor: 1.0, lat: 5.3236, lng: -4.0217, radiusKm: 2.5 },
  { id: 'cocody', name: 'Cocody', factor: 1.0, lat: 5.3596, lng: -3.9903, radiusKm: 5 },
  { id: 'marcory', name: 'Marcory', factor: 1.0, lat: 5.3007, lng: -3.9877, radiusKm: 3.5 },
  { id: 'treichville', name: 'Treichville', factor: 1.0, lat: 5.2925, lng: -4.0027, radiusKm: 2.5 },
  { id: 'adjame', name: 'Adjamé', factor: 1.0, lat: 5.3644, lng: -4.0225, radiusKm: 2.5 },
  { id: 'yopougon', name: 'Yopougon', factor: 1.0, lat: 5.3456, lng: -4.0864, radiusKm: 6 },
  { id: 'abobo', name: 'Abobo', factor: 1.0, lat: 5.4204, lng: -4.0159, radiusKm: 6 },
  { id: 'aeroport', name: 'Aéroport (Port-Bouët)', factor: 1.0, lat: 5.2614, lng: -3.9268, radiusKm: 4 },
  { id: 'riviera-golf', name: 'Riviera Golf', factor: 1.0, lat: 5.337, lng: -3.974, radiusKm: 1.4 },
  { id: 'deux-plateaux-vallon', name: 'Deux-Plateaux Vallon', factor: 1.0, lat: 5.3689, lng: -4.0004, radiusKm: 1.3 },
  { id: 'cite-des-arts', name: 'Cocody Centre — Cité des Arts', factor: 1.0, lat: 5.3488, lng: -3.9962, radiusKm: 1.1 },
  { id: 'cocody-danga', name: 'Cocody Danga', factor: 1.0, lat: 5.3391, lng: -4.0011, radiusKm: 1.0 },
  { id: 'riviera-beverly-hills', name: 'Riviera Beverly Hills', factor: 1.0, lat: 5.351, lng: -3.9546, radiusKm: 1.0 },
  { id: 'marcory-zone4', name: 'Marcory Zone 4', factor: 1.0, lat: 5.2942, lng: -3.9846, radiusKm: 1.6 },
];

/** Densité des communes, pôles et villes (ALL_ZONES du serveur) : `[id, lat, lng, densité]`. */
export const ZONES_DENSITE: readonly (readonly [string, number, number, number])[] = [
  ['abj-plateau', 5.3236, -4.0217, 1.3], ['abj-cocody', 5.3599, -3.9876, 1.2], ['abj-yopougon', 5.3370, -4.0900, 1.1],
  ['abj-abobo', 5.4180, -4.0160, 1.0], ['abj-adjame', 5.3667, -4.0167, 1.25], ['abj-treichville', 5.2944, -4.0050, 1.15],
  ['abj-marcory', 5.2840, -3.9890, 1.15], ['abj-koumassi', 5.2880, -3.9560, 1.05], ['abj-portbouet', 5.2560, -3.9260, 1.1],
  ['abj-attecoube', 5.3300, -4.0400, 1.0], ['abj-bingerville', 5.3550, -3.8850, 1.0], ['abj-songon', 5.3170, -4.2540, 0.95],
  ['abj-anyama', 5.4940, -4.0520, 0.95], ['abj-grand-bassam', 5.2118, -3.7388, 1.05],
  ['hub-aeroport-fhb', 5.2614, -3.9263, 1.6], ['hub-gare-adjame', 5.3580, -4.0240, 1.4],
  ['ci-yamoussoukro', 6.8276, -5.2893, 1.1], ['ci-bouake', 7.6939, -5.0303, 1.1], ['ci-sanpedro', 4.7485, -6.6363, 1.1],
  ['ci-korhogo', 9.4580, -5.6294, 1.0], ['ci-daloa', 6.8770, -6.4502, 1.0], ['ci-man', 7.4125, -7.5538, 1.0],
  ['ci-gagnoa', 6.1319, -5.9506, 1.0], ['ci-abengourou', 6.7297, -3.4964, 1.0], ['ci-divo', 5.8390, -5.3570, 1.0],
  ['ci-soubre', 5.7836, -6.5936, 1.0], ['ci-bondoukou', 8.0402, -2.8000, 1.0], ['ci-odienne', 9.5000, -7.5667, 1.0],
];

/** Zone tarifaire d'un point : celle dont le centre est le plus proche, dans son rayon. */
export function zoneTarif(p: Pt): ZoneTarif | undefined {
  let meilleure: ZoneTarif | undefined;
  let plusProche = Infinity;
  for (const z of ZONES_TARIF) {
    const d = distanceVol(p, z);
    if (d <= z.radiusKm * 1000 && d < plusProche) { meilleure = z; plusProche = d; }
  }
  return meilleure;
}

/** Règles géographiques d'un trajet : facteur et frais du départ, forfait A→B, retour à vide, plancher. */
export function reglesTrajet(origin: Pt, destination: Pt): {
  zone?: ZoneTarif; zoneFactor: number; pickupFee: number; flatAmount?: number; extraFee: number; premiumFloor?: number;
} {
  const depart = zoneTarif(origin);
  const arrivee = zoneTarif(destination);
  const forfait = arrivee ? depart?.flatRates?.find((f) => f.toZoneId === arrivee.id)?.price : undefined;
  return {
    zone: depart,
    zoneFactor: depart?.factor ?? 1,
    pickupFee: depart?.pickupFee ?? 0,
    flatAmount: forfait,
    extraFee: arrivee?.emptyReturnFee ?? 0,
    premiumFloor: depart?.premiumFloor,
  };
}

function densite(p: Pt): number {
  let d = 1;
  let plusProche = Infinity;
  for (const [, lat, lng, facteur] of ZONES_DENSITE) {
    const m = distanceVol(p, { lat, lng });
    if (m < plusProche) { plusProche = m; d = facteur; }
  }
  return d;
}

brancherDensite(densite);

/**
 * Trafic retenu pour le prix, comme le serveur : tout le trajet (ici en ligne droite entre ses
 * points, le serveur suivant la route quand il la connaît), heure d'Abidjan, points de blocage.
 */
export function traficServeur(origin: Pt, destination: Pt, at: Date = new Date(), stops: Pt[] = [], mesure?: { avecTraficS: number; sansTraficS: number } | null): { level: NiveauTrafic; factor: number; detail: TraficTrajet } {
  const detail = traficTrajet([origin, ...stops, destination], at, REGLES_TRAFIC, mesure);
  return { level: detail.niveau, factor: detail.facteur, detail };
}

const arrondi50 = (n: number) => Math.round(n / 50) * 50;

export interface DetailPrix {
  amount: number; trafficLevel: NiveauTrafic; trafficFactor: number;
  /** Zone tarifaire du départ, quand il y en a une. */
  zone?: string; zoneFactor: number; pickupFee: number;
  breakdown: {
    base: number; distance: number; time: number; surge: number; traffic: number; discount: number; subtotal: number; tva: number; fee: number; insurance: number;
    /** Majoration totale appliquée au compteur (trafic × demande, plafonnée), en pour cent : comme le serveur. */
    majorationPct?: number;
    approche?: number; approcheKm?: number; approcheMin?: number; approcheGoogle?: boolean; minutesTrafic?: number; minutesFluide?: number; traficReel?: number; traficFacteur?: number; traficNiveau?: 'fluid' | 'dense' | 'jam';
    /** Trafic sur l'itinéraire (même calcul que le serveur). */
    trafic?: import('./types').DetailTrafic;
    /** Péages de l'itinéraire choisi (F CFA). */
    peage?: number;
    /** La course sort d'Abidjan : 10 % entre les gammes. */
    horsAbidjan?: boolean;
    /** Livraison : remise du délai (sous 1 h / sous 2 h) et options payantes (HT). */
    remiseDelai?: number;
    options?: number;
    /** Mise à disposition : heures facturées. */
    heures?: number;
  };
}

/** Heures de mise à disposition ramenées dans les bornes (par demi-heure), comme le serveur. */
export function heuresMiseADisposition(heures: number): number {
  const m = BAREME.miseADisposition;
  const h = Number.isFinite(heures) ? Math.round(heures * 2) / 2 : m.minHeures;
  return Math.min(m.maxHeures, Math.max(m.minHeures, h));
}

/** Mise à disposition à l'heure (Abidjan), comme `estimateMiseADisposition` du serveur. */
export function prixMiseADisposition(d: { heures: number; gamme?: Gamme; insurance?: boolean }): DetailPrix {
  const s = BAREME;
  const heures = heuresMiseADisposition(d.heures);
  const tauxSansAssurance = 1 + s.tvaRate + s.feeRate;
  const tauxTtc = tauxSansAssurance + (d.insurance ? s.insuranceRate : 0);
  const montantArgent = arrondi50(((heures * s.miseADisposition.tarifHeure) / tauxSansAssurance) * tauxTtc * ajustementDirection);
  const amount = montantArgent + supplementGamme(d.gamme ?? 'argent', montantArgent, false);
  const subtotal = amount / tauxTtc;
  return {
    amount, trafficLevel: 'fluid', trafficFactor: 1, zoneFactor: 1, pickupFee: 0,
    breakdown: {
      base: Math.round(subtotal), distance: 0, time: 0, surge: 1, traffic: 0, discount: 0, subtotal: Math.round(subtotal),
      tva: Math.round(subtotal * s.tvaRate), fee: Math.round(subtotal * s.feeRate),
      insurance: d.insurance ? Math.round(subtotal * s.insuranceRate) : 0, heures,
    },
  };
}
export { dansDistrictAbidjan, sortDAbidjan };

/**
 * Données du « temps réel » (APK de test, voir tempsReel.ts) : durées du trajet avec et
 * sans trafic données par Google, et approche du chauffeur le plus proche.
 */
export interface DonneesTempsReel {
  durationSeconds: number; fluideSeconds: number;
  trafic: { level: NiveauTrafic; factor: number; ratio: number };
  approche?: { distanceMeters: number; durationSeconds: number; cout: number; google: boolean } | null;
}

/** Prix d'une course, comme `estimatePrice` du serveur (sans majoration de demande ni code promo). */
export function prixCourse(d: {
  origin: Pt; destination: Pt; stops?: Pt[];
  /** Distance du trajet par la route, en mètres. */
  distanceMeters: number;
  /** Multiplicateur de la grille et gamme choisie (Argent si elle manque). */
  multiplier: number; gamme?: Gamme;
  bodyType?: string; insurance?: boolean; at?: Date;
  /** APK de test temps réel uniquement : trafic réel et approche réelle. */
  reel?: DonneesTempsReel;
  /** Itinéraire choisi quand un pont à péage est sur le trajet, et péages qu'il franchit. */
  itineraire?: 'peage' | 'normal'; peages?: string[];
  /** Trafic réel mesuré sur l'itinéraire (durées avec / sans trafic, Google) : ne fait que relever. */
  mesureTrafic?: { avecTraficS: number; sansTraficS: number } | null;
}): DetailPrix {
  const s = BAREME;
  const m = d.multiplier;
  const carrosserie = s.bodySurcharge[d.bodyType ?? 'berline'] ?? 1;
  const traficTrajetCalcule = d.reel ? null : traficServeur(d.origin, d.destination, d.at, d.stops ?? [], d.mesureTrafic);
  const trafic = d.reel ? d.reel.trafic : traficTrajetCalcule!;
  const regles = reglesTrajet(d.origin, d.destination);
  const km = d.distanceMeters / 1000;
  // Temps facturé : la durée réelle avec le trafic du moment, comme le serveur (et comme Yango) :
  // celle que Google a mesurée sur l'itinéraire choisi (entre la moitié et quatre fois la durée
  // libre), sinon la durée libre × facteur de trafic de l'heure.
  const minutesLibres = (km / s.avgSpeedKmh) * 60;
  const mesure = d.mesureTrafic;
  const minutes = d.reel ? d.reel.durationSeconds / 60
    : mesure && mesure.avecTraficS > 0 && mesure.sansTraficS > 60 ? Math.min(minutesLibres * 4, Math.max(minutesLibres * 0.5, mesure.avecTraficS / 60))
    : minutesLibres * trafic.factor;
  const arrets = d.stops?.length ?? 0;

  const base = s.baseFare * m * carrosserie;
  const distance = coutDistance(km, s) * m * carrosserie;
  const temps = minutes * s.perMinute * m * carrosserie;
  const coutArrets = arrets * s.stopFee * m;
  // Le trafic est déjà dans le temps facturé : aucun coefficient en plus (comme le serveur).
  const coutApprocheHt = d.reel?.approche?.cout ?? 0;
  const auCompteur = (base + distance + temps + coutArrets) * Math.max(0.1, regles.zoneFactor) + regles.pickupFee + coutApprocheHt;
  const brut = (regles.flatAmount && regles.flatAmount > 0 ? regles.flatAmount : auCompteur) + regles.extraFee;
  const plancher = Math.max(brut, s.minFare * m, regles.premiumFloor ?? 0);

  const tauxTtc = 1 + s.tvaRate + s.feeRate + (d.insurance ? s.insuranceRate : 0);
  // Hors d'Abidjan, la remise sous Yango est annulée (+25 % par défaut) et l'écart entre gammes
  // passe à 10 % ; les péages de l'itinéraire choisi s'ajoutent tels quels.
  const horsAbidjan = sortDAbidjan([d.origin, ...(d.stops ?? []), d.destination]);
  const coefHorsAbidjan = horsAbidjan ? 1 + Math.max(0, s.horsAbidjanPct) / 100 : 1;
  const montantArgent = arrondi50(plancher * tauxTtc * ajustementDirection * coefHorsAbidjan);
  const peage = d.itineraire === 'normal' ? 0 : PEAGES_TARIF.filter((p) => d.peages?.includes(p.id)).reduce((t, p) => t + p.montant, 0);
  const prixCourse = montantArgent + supplementGamme(d.gamme ?? 'argent', montantArgent, horsAbidjan);
  const amount = prixCourse + peage;
  const subtotal = prixCourse / tauxTtc;
  return {
    amount, trafficLevel: trafic.level, trafficFactor: trafic.factor,
    zone: regles.zone?.name, zoneFactor: regles.zoneFactor, pickupFee: regles.pickupFee,
    breakdown: {
      base: Math.round(base + coutArrets), distance: Math.round(distance), time: Math.round(temps), surge: 1,
      majorationPct: 0,
      traffic: 0, discount: 0, subtotal: Math.round(subtotal),
      tva: Math.round(subtotal * s.tvaRate), fee: Math.round(subtotal * s.feeRate),
      insurance: d.insurance ? Math.round(subtotal * s.insuranceRate) : 0,
      ...(peage > 0 ? { peage } : {}),
      ...(horsAbidjan ? { horsAbidjan: true } : {}),
      ...(traficTrajetCalcule ? { trafic: { pct: traficTrajetCalcule.detail.pct, periode: traficTrajetCalcule.detail.periode, partDense: Math.round(traficTrajetCalcule.detail.partDense * 100) / 100, partBouchon: Math.round(traficTrajetCalcule.detail.partBouchon * 100) / 100, bouchons: traficTrajetCalcule.detail.bouchons, source: traficTrajetCalcule.detail.source } } : {}),
      ...(d.reel ? {
        minutesTrafic: Math.round(d.reel.durationSeconds / 60), minutesFluide: Math.round(d.reel.fluideSeconds / 60), traficReel: Math.round(d.reel.trafic.ratio * 100) / 100, traficFacteur: d.reel.trafic.factor, traficNiveau: d.reel.trafic.level,
        ...(d.reel.approche ? { approche: Math.round(coutApprocheHt), approcheKm: Math.round(d.reel.approche.distanceMeters / 100) / 10, approcheMin: Math.round(d.reel.approche.durationSeconds / 60), approcheGoogle: d.reel.approche.google } : {}),
      } : {}),
    },
  };
}

/** Prix d'une livraison à moto, comme le module de livraison du serveur. `tailleFacteur` : 1, 1,12 ou 1,25. */
export function prixLivraison(d: {
  origin: Pt; destination: Pt; distanceMeters: number; tailleFacteur: number; at?: Date;
  /** Formule cargo : vitesse et plancher propres ; délai souple : facteur de remise ; options HT. */
  vitesseKmh?: number; plancher?: number; facteurDelai?: number; options?: number;
  /** Majoration de la demande (offre et demande), relue sur un devis du serveur ; 1 par défaut. */
  surge?: number;
}): DetailPrix {
  const b = BAREME_LIVRAISON;
  const f = d.tailleFacteur;
  const trafic = traficServeur(d.origin, d.destination, d.at);
  const zone = zoneTarif(d.origin);
  const km = d.distanceMeters / 1000;
  const minutes = (km / (d.vitesseKmh ?? b.avgSpeedKmh)) * 60;
  const base = b.baseFare * f;
  const distance = km * b.perKm * f;
  const temps = minutes * b.perMinute * f;
  const coefTrafic = 1 + (trafic.factor - 1) * BAREME.trafficWeight;
  const majoration = Math.max(1, d.surge ?? 1);
  // Réglage des prix de la direction (hausse ou baisse) : comme le serveur, trajet, plancher et options.
  // Majorations du moment plafonnées, comme le serveur (plafondMajorationsPct).
  const plancher = Math.max((base + distance + temps) * Math.min(coefTrafic * majoration, 1 + BAREME.plafondMajorationsPct / 100) * Math.max(0.1, zone?.factor ?? 1), d.plancher ?? b.minFare) * ajustementDirection;
  const options = (d.options ?? 0) * ajustementDirection;
  // Même ordre que le serveur : remise du délai sur le trajet, puis options, puis taxes.
  const remiseDelai = plancher * (1 - (d.facteurDelai ?? 1));
  const subtotal = plancher - remiseDelai + options;
  const tva = subtotal * BAREME.tvaRate;
  const fee = subtotal * BAREME.feeRate;
  return {
    amount: arrondi50(subtotal + tva + fee), trafficLevel: trafic.level, trafficFactor: trafic.factor,
    zone: zone?.name, zoneFactor: zone?.factor ?? 1, pickupFee: 0,
    breakdown: {
      base: Math.round(base), distance: Math.round(distance), time: Math.round(temps), surge: majoration,
      traffic: 0, discount: 0, subtotal: Math.round(subtotal), tva: Math.round(tva), fee: Math.round(fee), insurance: 0,
      ...(remiseDelai > 0 ? { remiseDelai: Math.round(remiseDelai) } : {}),
      ...(options > 0 ? { options: Math.round(options) } : {}),
    },
  };
}
