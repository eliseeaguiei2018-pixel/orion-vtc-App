import { reglesTrafic } from '../geo-ci/traficItineraire.js';
import { DEFAULT_PRICING, type PricingSettings } from '../services/ride/pricing.js';
import type { Repository } from '../../core/db/repository.js';
import { haversineMeters } from '../../core/geo.js';

/**
 * Zone tarifaire (commune / quartier d'Abidjan). Le facteur module le PRIX FIXE selon
 * la zone de PRISE EN CHARGE (origine). 1 = neutre, < 1 = moins cher, > 1 = plus cher.
 * Levier ops pour ajuster la compétitivité quartier par quartier.
 */
export interface Zone {
  id: string;
  name: string;
  factor: number;
  lat: number;
  lng: number;
  radiusKm: number;
  active: boolean;
  /* --- Micro-zonage résidentiel (qualité de service) --- */
  /** Temps d'attente maximum garanti dans le secteur (minutes, affiché/objectif). */
  waitMaxMin?: number;
  /** Bonus versé au chauffeur qui se rend dans le secteur (F CFA, fidélisation offre). */
  driverBonus?: number;
  /** Standard minimal de véhicule exigé dans le secteur (argent < or < diamant). */
  minStandard?: 'argent' | 'or' | 'diamant';
  /** Frais de prise en charge propres au secteur (F CFA, intégrés au prix fixe). */
  pickupFee?: number;
  /** Cantonnement : les chauffeurs épinglés à cette zone n'en sortent pas (jamais en pénurie). */
  dedicated?: boolean;
  /** Surge MANUEL d'urgence (stade, concert…) forcé par la console — reste plafonné (cap vert). */
  surgeManual?: number;
  /* --- Zones & tarifs (session 17) --- */
  /** Forfaits plats vers d'autres zones (A→B) : remplace la tarification au km. */
  flatRates?: { toZoneId: string; price: number }[];
  /** Supplément retour à vide (F CFA) ajouté si la course se TERMINE dans cette zone périphérique. */
  emptyReturnFee?: number;
  /** Prix plancher majoré (F CFA) pour une course démarrant dans ce secteur premium. */
  premiumFloor?: number;
}

/** Rang des gammes pour le standard minimal de zone (source : catalogue de la flotte). */
export { TIER_RANK } from '../fleet/catalog.js';

/**
 * Communes et secteurs d'Abidjan, tous à facteur NEUTRE (1) : la grille ORION est calée 20 %
 * sous le prix de base de Yango, et un facteur de zone (Riviera Golf +15 %, Yopougon −8 %…)
 * cassait cette promesse selon le quartier de départ. Les micro-secteurs gardent leurs
 * services (attente maximale, prime chauffeur, standard minimal) ; le facteur reste réglable
 * depuis la console.
 */
export const DEFAULT_ZONES: Zone[] = [
  { id: 'plateau', name: 'Plateau', factor: 1.0, lat: 5.3236, lng: -4.0217, radiusKm: 2.5, active: true },
  { id: 'cocody', name: 'Cocody', factor: 1.0, lat: 5.3596, lng: -3.9903, radiusKm: 5, active: true },
  { id: 'marcory', name: 'Marcory', factor: 1.0, lat: 5.3007, lng: -3.9877, radiusKm: 3.5, active: true },
  { id: 'treichville', name: 'Treichville', factor: 1.0, lat: 5.2925, lng: -4.0027, radiusKm: 2.5, active: true },
  { id: 'adjame', name: 'Adjamé', factor: 1.0, lat: 5.3644, lng: -4.0225, radiusKm: 2.5, active: true },
  { id: 'yopougon', name: 'Yopougon', factor: 1.0, lat: 5.3456, lng: -4.0864, radiusKm: 6, active: true },
  { id: 'abobo', name: 'Abobo', factor: 1.0, lat: 5.4204, lng: -4.0159, radiusKm: 6, active: true },
  { id: 'aeroport', name: 'Aéroport (Port-Bouët)', factor: 1.0, lat: 5.2614, lng: -3.9268, radiusKm: 4, active: true },
  /* Micro-secteurs résidentiels (qualité de service garantie, sans surcoût client). */
  // Secteurs placés sur les vrais quartiers (Riviera Golf au bord de la lagune, Beverly Hills à
  // l'est) : ils étaient décalés de 3 à 4 km vers Riviera Bonoumin et Palmeraie, majorés à tort.
  { id: 'riviera-golf', name: 'Riviera Golf', factor: 1.0, lat: 5.337, lng: -3.974, radiusKm: 1.4, active: true, waitMaxMin: 5, driverBonus: 300, minStandard: 'argent', dedicated: true },
  { id: 'deux-plateaux-vallon', name: 'Deux-Plateaux Vallon', factor: 1.0, lat: 5.3689, lng: -4.0004, radiusKm: 1.3, active: true, waitMaxMin: 5, driverBonus: 200, minStandard: 'argent' },
  { id: 'cite-des-arts', name: 'Cocody Centre — Cité des Arts', factor: 1.0, lat: 5.3488, lng: -3.9962, radiusKm: 1.1, active: true, waitMaxMin: 6, driverBonus: 150 },
  { id: 'cocody-danga', name: 'Cocody Danga', factor: 1.0, lat: 5.3391, lng: -4.0011, radiusKm: 1.0, active: true, waitMaxMin: 5, driverBonus: 200, minStandard: 'argent' },
  { id: 'riviera-beverly-hills', name: 'Riviera Beverly Hills', factor: 1.0, lat: 5.351, lng: -3.9546, radiusKm: 1.0, active: true, waitMaxMin: 5, driverBonus: 300, minStandard: 'or', dedicated: true },
  { id: 'marcory-zone4', name: 'Marcory Zone 4', factor: 1.0, lat: 5.2942, lng: -3.9846, radiusKm: 1.6, active: true, waitMaxMin: 6, driverBonus: 150 },
];

/** Disponibilité des services & de la ville — pilotée depuis la console. */
export interface ServicesConfig {
  city: string;
  open: boolean; // ORION ouvert/fermé (maintenance)
  services: Record<string, boolean>; // course, delivery, food, shop, market, colis
  /** Passerelles de paiement actives (monitoring / coupure en cas de panne). */
  gateways?: Record<string, boolean>;
}
export const DEFAULT_SERVICES: ServicesConfig = {
  city: 'Abidjan',
  open: true,
  services: { course: true, delivery: true, food: false, shop: false, market: false, colis: false },
  gateways: { orange_money: true, mtn_momo: true, moov_money: true, wave: true, card: true, cash: true },
};

/**
 * Paramètres globaux ORION pilotés depuis la console Admin (centre de contrôle).
 * Aujourd'hui : tarification (leviers augmenter/réduire les prix). Persisté → survit au
 * redémarrage. Toute nouvelle course lit ces valeurs.
 */
export interface PricingRecord extends PricingSettings {
  id: string;
}

/** Patch partiel (les multiplicateurs peuvent n'être fournis que partiellement). */
export interface PricingPatch extends Partial<Omit<PricingSettings, 'multipliers' | 'majorationsPct' | 'majorationsPctHorsAbidjan' | 'bodySurcharge' | 'peages' | 'miseADisposition' | 'approche' | 'trafic'>> {
  approche?: Partial<PricingSettings['approche']>;
  trafic?: Partial<PricingSettings['trafic']>;
  majorationsPctHorsAbidjan?: Partial<Record<string, number>>;
  /** Montant de chaque péage (par identifiant). */
  peages?: Array<{ id: string; montant: number }>;
  miseADisposition?: Partial<PricingSettings['miseADisposition']>;
  multipliers?: Partial<Record<string, number>>;
  majorationsPct?: Partial<Record<string, number>>;
  bodySurcharge?: Record<string, number>;
}
const PRICING_ID = 'pricing';
const stripId = (r: PricingRecord): PricingSettings => {
  const { id: _id, ...rest } = r;
  return rest;
};

interface ServicesRecord extends ServicesConfig { id: string; }
const SERVICES_ID = 'services';

interface ZonesRecord { id: string; zones: Zone[]; }
const ZONES_ID = 'zones';

/**
 * Réglages OPÉRATIONS (pilotés depuis la console) :
 * - strategy : règle d'attribution des courses.
 *   'nearest'      → chauffeur le plus proche (défaut, minimise l'attente client) ;
 *   'longest_idle' → le plus ancien en attente (équité de revenus entre chauffeurs) ;
 *   'zone_queue'   → file d'attente FIFO dans les zones denses (aéroport, gares) —
 *                    dans une zone tarifaire active, le plus ancien en attente passe
 *                    d'abord ; hors zone, retour au plus proche.
 * - minRating / autoWarn : modération qualité (avertissement automatique sous le seuil).
 */
export type DispatchStrategy = 'nearest' | 'longest_idle' | 'zone_queue';
export interface OpsConfig {
  strategy: DispatchStrategy;
  minRating: number;        // seuil qualité (note moyenne)
  autoWarn: boolean;        // avertissement automatique sous le seuil
  /**
   * Filtre ETA : un chauffeur n'est éligible que si son temps d'approche ≤ ce seuil. Par
   * défaut 80 min : la recherche va jusqu'au rayon maximal (30 km), le plus proche d'abord.
   */
  maxEtaMinutes: number;
  /** Cascade d'attribution : délai d'acceptation d'une offre (10–15 s) avant bascule au suivant. */
  offerTimeoutSec: number;
  /** Surge par cellules : multiplicateur automatique quand la demande dépasse l'offre de 30 %. */
  surgeEnabled: boolean;
  /** Incitation verte : plafond du multiplicateur sur la flotte électrique (prix stable). */
  surgeCapGreen: number;
  /** Attente facturée (pause demandée par le client, en course) : F CFA / minute. */
  waitFeePerMin: number;
  /** Rayon de recherche INITIAL du matching (km) — élargi automatiquement si vide. */
  radiusKm: number;
  /**
   * Rayon MAXIMAL d'élargissement automatique (km). La recherche part du rayon initial et
   * double à chaque palier (1,5 → 3 → 6 → 12 → 24 → 30 km) : le chauffeur le plus proche
   * est toujours servi d'abord, un chauffeur à 30 km seulement si personne n'est plus près.
   */
  radiusMaxKm: number;
  /** Cascade (un chauffeur à la fois) ou broadcast (3 plus proches, 1er qui accepte). */
  offerMode: 'cascade' | 'broadcast';
  /** Pondération du scoring d'attribution : poids de la note chauffeur (0 = distance pure). */
  weightRating: number;
  /** Pondération du scoring : poids de l'ancienneté d'attente (lissage des revenus). */
  weightIdle: number;
  /** Priorisation écologique ABSOLUE : le véhicule le moins émetteur passe d'abord. */
  greenPriority: boolean;
  /** Déclencheur du surge : ratio demande/offre critique (ex. 1.3 = +30 %). */
  surgeThreshold: number;
  /** Lissage du retour à la normale du surge (minutes). */
  surgeSmoothingMin: number;
  /** Plafond de remboursement des agents support (au-delà : escalade superviseur). */
  refundCap: number;
  /** Incitation recharge en heures creuses (F CFA versés au chauffeur). */
  offPeakBonus: number;
  /** Heures creuses (recharge) : début et fin (heures locales). */
  offPeakStart: number;
  offPeakEnd: number;
  /** Plafond de dette espèces (F CFA) : au-delà, le chauffeur ne reçoit que des courses carte. */
  cashDebtLimit: number;
  /** Commission plateforme sur la flotte thermique/standard (0..1). */
  commissionStandard: number;
  /** Commission plateforme RÉDUITE sur la flotte 100 % électrique (0..1) — incitation verte. */
  commissionGreen: number;
  /** Seuil de courses électriques pour la commission fidélité réduite. */
  loyaltyRideThreshold: number;
  /** Commission fidélité (0..1) accordée au-delà du seuil de courses électriques. */
  commissionLoyalty: number;
  /** Prime de performance mensuelle des chauffeurs salariés (grille réglée en console). */
  prime: PrimeConfig;
}

/**
 * PRIME DE PERFORMANCE (chauffeurs salariés, payés au mois).
 *
 * Le palier atteint dépend du nombre de courses réalisées dans le mois ; il n'est acquis
 * que si les conditions de qualité sont tenues (note moyenne, taux d'acceptation des
 * offres, annulations). Deux bonus s'ajoutent : excellence (note très haute sur assez de
 * notes) et assiduité (heures en service). Montants en F CFA, versés avec le salaire.
 */
export interface PrimeConfig {
  actif: boolean;
  /** Paliers par nombre de courses du mois (croissants). */
  paliers: Array<{ courses: number; montant: number }>;
  /** Note moyenne minimale du mois (0 = sans condition). */
  noteMin: number;
  /** Taux d'acceptation minimal des offres du mois, en % (0 = sans condition). */
  tauxAcceptationMin: number;
  /** Annulations du chauffeur tolérées dans le mois (hors motif de sécurité). */
  annulationsMax: number;
  bonusExcellence: { note: number; minNotes: number; montant: number };
  bonusAssiduite: { heures: number; montant: number };
}
export const DEFAULT_PRIME: PrimeConfig = {
  actif: true,
  paliers: [
    { courses: 100, montant: 15_000 },
    { courses: 160, montant: 30_000 },
    { courses: 220, montant: 50_000 },
  ],
  noteMin: 4.6,
  tauxAcceptationMin: 85,
  annulationsMax: 4,
  bonusExcellence: { note: 4.9, minNotes: 30, montant: 10_000 },
  bonusAssiduite: { heures: 200, montant: 10_000 },
};

/** Grille de prime propre : paliers triés, montants entiers, bornes raisonnables. */
export function normaliserPrime(p: Partial<PrimeConfig> | undefined, base: PrimeConfig = DEFAULT_PRIME): PrimeConfig {
  const borne = (v: unknown, min: number, max: number, defaut: number) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : defaut;
  };
  const paliers = (p?.paliers ?? base.paliers)
    .map((x) => ({ courses: Math.round(borne(x.courses, 1, 2000, 1)), montant: Math.round(borne(x.montant, 0, 5_000_000, 0)) }))
    .sort((a, b) => a.courses - b.courses)
    .filter((x, i, t) => i === 0 || x.courses !== t[i - 1]!.courses)
    .slice(0, 8);
  const be = { ...base.bonusExcellence, ...(p?.bonusExcellence ?? {}) };
  const ba = { ...base.bonusAssiduite, ...(p?.bonusAssiduite ?? {}) };
  return {
    actif: p?.actif ?? base.actif,
    paliers,
    noteMin: borne(p?.noteMin ?? base.noteMin, 0, 5, base.noteMin),
    tauxAcceptationMin: Math.round(borne(p?.tauxAcceptationMin ?? base.tauxAcceptationMin, 0, 100, base.tauxAcceptationMin)),
    annulationsMax: Math.round(borne(p?.annulationsMax ?? base.annulationsMax, 0, 100, base.annulationsMax)),
    bonusExcellence: {
      note: borne(be.note, 0, 5, DEFAULT_PRIME.bonusExcellence.note),
      minNotes: Math.round(borne(be.minNotes, 0, 1000, DEFAULT_PRIME.bonusExcellence.minNotes)),
      montant: Math.round(borne(be.montant, 0, 5_000_000, 0)),
    },
    bonusAssiduite: {
      heures: Math.round(borne(ba.heures, 0, 744, DEFAULT_PRIME.bonusAssiduite.heures)),
      montant: Math.round(borne(ba.montant, 0, 5_000_000, 0)),
    },
  };
}
export const DEFAULT_OPS: OpsConfig = {
  strategy: 'nearest', minRating: 4.5, autoWarn: true,
  maxEtaMinutes: 80, offerTimeoutSec: 12, surgeEnabled: true, surgeCapGreen: 1.3,
  waitFeePerMin: 100,
  radiusKm: 1.5, radiusMaxKm: 30, offerMode: 'cascade',
  weightRating: 0, weightIdle: 0, greenPriority: false,
  surgeThreshold: 1.3, surgeSmoothingMin: 10,
  refundCap: 5000,
  offPeakBonus: 500, offPeakStart: 22, offPeakEnd: 6,
  cashDebtLimit: 30_000, commissionStandard: 0.20, commissionGreen: 0.12,
  loyaltyRideThreshold: 1000, commissionLoyalty: 0.10,
  prime: DEFAULT_PRIME,
};
interface OpsRecord extends OpsConfig { id: string; }
const OPS_ID = 'ops';

export class SettingsService {
  private pricing: PricingSettings;
  private services: ServicesConfig;
  private zones: Zone[];
  private ops: OpsConfig;
  /** Notifié à chaque changement de la config publique (services/gateways/open) —
   * branché sur le hub temps réel pour diffuser aux apps clientes (voir container). */
  private servicesChangeHandler?: (config: ServicesConfig) => void;
  /** Notifié à chaque changement d'un réglage qui concerne les chauffeurs (dispatch,
   * commissions, dette espèces, heures creuses, attente, zones) — diffusé à l'app chauffeur. */
  private driverConfigChangeHandler?: () => void;

  constructor(
    private readonly repo?: Repository<PricingRecord>,
    private readonly servicesRepo?: Repository<ServicesRecord>,
    private readonly zonesRepo?: Repository<ZonesRecord>,
    private readonly opsRepo?: Repository<OpsRecord>,
  ) {
    const saved = repo?.get(PRICING_ID);
    // Fusion avec les défauts : les enregistrements persistés avant l'ajout d'un
    // champ (frais annexes, forfaits) restent valides.
    this.pricing = saved ? { ...DEFAULT_PRICING, ...stripId(saved) } : { ...DEFAULT_PRICING };
    if (!this.pricing.approche) this.pricing.approche = { ...DEFAULT_PRICING.approche };
    // Approche enregistrée avant la vitesse réglable : la vitesse de référence (40 km/h).
    if (!Number.isFinite(this.pricing.approche.vitesseKmh)) this.pricing.approche = { ...this.pricing.approche, vitesseKmh: DEFAULT_PRICING.approche.vitesseKmh };
    if (!Number.isFinite(this.pricing.ajustementPct)) this.pricing.ajustementPct = 0;
    // Grille 2.8.1 : le temps facturé devient la durée réelle avec trafic ; la grille enregistrée
    // avec l'ancien modèle (460 F + 85 F/km + 12,5 F/min sur la durée libre) passe à la nouvelle.
    // Grille 2.8.4 : deux paliers au kilomètre. Les grilles enregistrées avec les deux modèles
    // linéaires précédents (460/85/12,5 puis 450/43/34,5) passent à la nouvelle.
    const ancienne = (this.pricing.baseFare === 460 && this.pricing.perKm === 85 && this.pricing.perMinute === 12.5)
      || (this.pricing.baseFare === 450 && this.pricing.perKm === 43 && this.pricing.perMinute === 34.5);
    if (ancienne) {
      this.pricing = {
        ...this.pricing, baseFare: DEFAULT_PRICING.baseFare, perKm: DEFAULT_PRICING.perKm, perMinute: DEFAULT_PRICING.perMinute,
        perKmAuDela: DEFAULT_PRICING.perKmAuDela, seuilKm: DEFAULT_PRICING.seuilKm,
      };
      this.repo?.put({ id: PRICING_ID, ...this.pricing });
    }
    // Grille réglée en console avant les paliers : elle reste linéaire (second palier = premier).
    if (!Number.isFinite(this.pricing.seuilKm)) this.pricing.seuilKm = DEFAULT_PRICING.seuilKm;
    if (!Number.isFinite(this.pricing.perKmAuDela)) this.pricing.perKmAuDela = this.pricing.perKm;
    // Tarifs enregistrés avant le plafond des majorations : 15 % (course sous le prix de base de Yango).
    if (!Number.isFinite(this.pricing.plafondMajorationsPct)) this.pricing.plafondMajorationsPct = DEFAULT_PRICING.plafondMajorationsPct;
    // Tarifs enregistrés avant le trafic sur l'itinéraire : règles par défaut (pointes d'Abidjan).
    this.pricing.trafic = reglesTrafic(this.pricing.trafic);
    if (!Number.isFinite(this.pricing.arretParMin)) this.pricing.arretParMin = DEFAULT_PRICING.arretParMin;
    // Tarifs enregistrés avec un ancien modèle de gammes : quatre multiplicateurs du temps de
    // la gamme Bronze (on repart alors de la grille de référence), supplément fixe (Or +700 F,
    // Diamant +1 700 F) ou écarts bornés (retirés : les gammes se distinguent maintenant par
    // une majoration en pour cent). Le reste des réglages de la console est gardé.
    const ancien = this.pricing as PricingSettings & { supplements?: unknown; ecarts?: unknown; ecartKm?: unknown };
    const bronze = 'bronze' in (ancien.multipliers as Record<string, number>);
    if (bronze || 'supplements' in ancien || 'ecarts' in ancien || 'ecartKm' in ancien) {
      const { supplements: _s, ecarts: _e, ecartKm: _k, ...reste } = ancien;
      this.pricing = {
        ...reste,
        ...(bronze ? { multipliers: { ...DEFAULT_PRICING.multipliers } } : {}),
        majorationsPct: { ...DEFAULT_PRICING.majorationsPct },
      };
      this.repo?.put({ id: PRICING_ID, ...this.pricing });
    }
    // Version 1.6 : ORION Assurance passe de 2 % à 4 % ; un tarif enregistré à 2 % (l'ancien
    // défaut) est relevé une fois. Les nouveaux réglages (gammes hors Abidjan, péages, mise à
    // disposition) prennent leurs valeurs par défaut s'ils manquent.
    if (this.pricing.insuranceRate === 0.02 || !this.pricing.majorationsPctHorsAbidjan || !this.pricing.peages || !this.pricing.miseADisposition) {
      this.pricing = {
        ...this.pricing,
        insuranceRate: this.pricing.insuranceRate === 0.02 ? DEFAULT_PRICING.insuranceRate : this.pricing.insuranceRate,
        majorationsPctHorsAbidjan: { ...DEFAULT_PRICING.majorationsPctHorsAbidjan, ...(this.pricing.majorationsPctHorsAbidjan ?? {}) },
        peages: this.pricing.peages ?? DEFAULT_PRICING.peages.map((p) => ({ ...p })),
        miseADisposition: { ...DEFAULT_PRICING.miseADisposition, ...(this.pricing.miseADisposition ?? {}) },
      };
      if (saved) this.repo?.put({ id: PRICING_ID, ...this.pricing });
    }
    const savedSvc = servicesRepo?.get(SERVICES_ID);
    this.services = savedSvc
      ? { city: savedSvc.city, open: savedSvc.open, services: savedSvc.services, gateways: savedSvc.gateways ?? { ...DEFAULT_SERVICES.gateways } }
      : { ...DEFAULT_SERVICES, services: { ...DEFAULT_SERVICES.services }, gateways: { ...DEFAULT_SERVICES.gateways } };
    const savedZones = zonesRepo?.get(ZONES_ID);
    this.zones = savedZones ? savedZones.zones.map((z) => ({ ...z })) : DEFAULT_ZONES.map((z) => ({ ...z }));
    const savedOps = opsRepo?.get(OPS_ID);
    if (savedOps) {
      // Fusion avec les défauts : les enregistrements persistés avant l'ajout
      // d'un champ (ETA, cascade, surge) restent valides.
      const { id: _opsId, ...rest } = savedOps;
      this.ops = { ...DEFAULT_OPS, ...rest, prime: normaliserPrime(rest.prime) };
    } else {
      this.ops = { ...DEFAULT_OPS };
    }
  }

  /** Enregistre le handler de diffusion « config chauffeur » (appelé une fois au démarrage). */
  onDriverConfigChanged(handler: () => void): void {
    this.driverConfigChangeHandler = handler;
  }

  private notifyDriverConfig(): void {
    try {
      this.driverConfigChangeHandler?.();
    } catch {
      /* la diffusion ne doit jamais faire échouer un réglage console */
    }
  }

  /* ---------------------- Dispatch & qualité (ops) ---------------------- */
  getOps(): OpsConfig { return this.ops; }

  updateOps(patch: Partial<OpsConfig>): OpsConfig {
    this.ops = {
      ...this.ops,
      ...patch,
      minRating: Math.min(5, Math.max(1, patch.minRating ?? this.ops.minRating)),
      maxEtaMinutes: Math.min(120, Math.max(2, patch.maxEtaMinutes ?? this.ops.maxEtaMinutes ?? 80)),
      offerTimeoutSec: Math.min(15, Math.max(10, patch.offerTimeoutSec ?? this.ops.offerTimeoutSec ?? 12)),
      surgeEnabled: patch.surgeEnabled ?? this.ops.surgeEnabled ?? true,
      surgeCapGreen: Math.min(2, Math.max(1, patch.surgeCapGreen ?? this.ops.surgeCapGreen ?? 1.3)),
      waitFeePerMin: Math.min(1000, Math.max(0, patch.waitFeePerMin ?? this.ops.waitFeePerMin ?? 100)),
      radiusKm: Math.min(10, Math.max(0.5, patch.radiusKm ?? this.ops.radiusKm ?? 1.5)),
      radiusMaxKm: Math.min(50, Math.max(1, patch.radiusMaxKm ?? this.ops.radiusMaxKm ?? 30)),
      offerMode: patch.offerMode ?? this.ops.offerMode ?? 'cascade',
      weightRating: Math.min(10, Math.max(0, patch.weightRating ?? this.ops.weightRating ?? 0)),
      weightIdle: Math.min(10, Math.max(0, patch.weightIdle ?? this.ops.weightIdle ?? 0)),
      greenPriority: patch.greenPriority ?? this.ops.greenPriority ?? false,
      surgeThreshold: Math.min(3, Math.max(1.1, patch.surgeThreshold ?? this.ops.surgeThreshold ?? 1.3)),
      surgeSmoothingMin: Math.min(30, Math.max(0, patch.surgeSmoothingMin ?? this.ops.surgeSmoothingMin ?? 10)),
      refundCap: Math.min(100_000, Math.max(0, patch.refundCap ?? this.ops.refundCap ?? 5000)),
      offPeakBonus: Math.min(5000, Math.max(0, patch.offPeakBonus ?? this.ops.offPeakBonus ?? 500)),
      offPeakStart: Math.min(23, Math.max(0, patch.offPeakStart ?? this.ops.offPeakStart ?? 22)),
      offPeakEnd: Math.min(23, Math.max(0, patch.offPeakEnd ?? this.ops.offPeakEnd ?? 6)),
      cashDebtLimit: Math.min(1_000_000, Math.max(0, patch.cashDebtLimit ?? this.ops.cashDebtLimit ?? 30_000)),
      commissionStandard: Math.min(0.5, Math.max(0, patch.commissionStandard ?? this.ops.commissionStandard ?? 0.20)),
      commissionGreen: Math.min(0.5, Math.max(0, patch.commissionGreen ?? this.ops.commissionGreen ?? 0.12)),
      loyaltyRideThreshold: Math.max(0, Math.round(patch.loyaltyRideThreshold ?? this.ops.loyaltyRideThreshold ?? 1000)),
      commissionLoyalty: Math.min(0.5, Math.max(0, patch.commissionLoyalty ?? this.ops.commissionLoyalty ?? 0.10)),
      prime: normaliserPrime(patch.prime, this.ops.prime ?? DEFAULT_PRIME),
    };
    this.opsRepo?.put({ id: OPS_ID, ...this.ops });
    this.notifyDriverConfig();
    return this.ops;
  }

  /* ------------------------------- Zones ------------------------------- */
  getZones(): Zone[] { return this.zones; }

  private persistZones(): void {
    this.zonesRepo?.put({ id: ZONES_ID, zones: this.zones });
    // Bonus de secteur, standard minimal, surge manuel : visibles en direct côté chauffeur.
    this.notifyDriverConfig();
  }

  /** Crée ou met à jour une zone (par id). Renvoie la zone. */
  upsertZone(z: Zone): Zone {
    const zone: Zone = { ...z, factor: Math.max(0.1, z.factor), radiusKm: Math.max(0.1, z.radiusKm) };
    const i = this.zones.findIndex((x) => x.id === zone.id);
    if (i >= 0) this.zones[i] = zone; else this.zones.push(zone);
    this.persistZones();
    return zone;
  }

  setZoneActive(id: string, active: boolean): Zone | null {
    const z = this.zones.find((x) => x.id === id);
    if (!z) return null;
    z.active = active;
    this.persistZones();
    return z;
  }

  removeZone(id: string): void {
    this.zones = this.zones.filter((x) => x.id !== id);
    this.persistZones();
  }

  resetZones(): Zone[] {
    this.zones = DEFAULT_ZONES.map((z) => ({ ...z }));
    this.persistZones();
    return this.zones;
  }

  /** Zone active dont le centre est le plus proche du point ET dans son rayon. */
  zoneForPoint(point: { lat: number; lng: number }): Zone | undefined {
    let best: Zone | undefined;
    let bestDist = Infinity;
    for (const z of this.zones) {
      if (!z.active) continue;
      const d = haversineMeters(point, { lat: z.lat, lng: z.lng });
      if (d <= z.radiusKm * 1000 && d < bestDist) { best = z; bestDist = d; }
    }
    return best;
  }

  /** Facteur de prix de la zone de prise en charge (1 si hors zone). */
  zoneFactor(point: { lat: number; lng: number }): number {
    return this.zoneForPoint(point)?.factor ?? 1;
  }

  /**
   * Règles tarifaires géographiques d'un trajet (session Zones & tarifs) :
   *  - FORFAIT PLAT si la zone de départ a un tarif fixe vers la zone d'arrivée (A→B) ;
   *  - SUPPLÉMENT retour à vide si l'arrivée est dans une zone périphérique ;
   *  - PLANCHER premium majoré du secteur de départ.
   */
  tripPricing(origin: { lat: number; lng: number }, destination: { lat: number; lng: number }): { flatAmount?: number; extraFee: number; premiumFloor?: number } {
    const from = this.zoneForPoint(origin);
    const to = this.zoneForPoint(destination);
    let flatAmount: number | undefined;
    if (from?.flatRates && to) {
      const match = from.flatRates.find((f) => f.toZoneId === to.id);
      if (match) flatAmount = match.price;
    }
    const extraFee = to?.emptyReturnFee ?? 0;
    return { flatAmount, extraFee, premiumFloor: from?.premiumFloor };
  }

  getServices(): ServicesConfig { return this.services; }

  /** Enregistre le handler de diffusion temps réel (appelé une fois au démarrage). */
  onServicesChanged(handler: (config: ServicesConfig) => void): void {
    this.servicesChangeHandler = handler;
  }

  updateServices(patch: Partial<ServicesConfig>): ServicesConfig {
    this.services = {
      ...this.services,
      ...patch,
      services: { ...this.services.services, ...(patch.services ?? {}) },
      gateways: { ...this.services.gateways, ...(patch.gateways ?? {}) },
    };
    this.servicesRepo?.put({ id: SERVICES_ID, ...this.services });
    // Diffusion temps réel aux apps clientes connectées (maintenance, services, gateways).
    this.servicesChangeHandler?.(this.services);
    return this.services;
  }

  getPricing(): PricingSettings {
    return this.pricing;
  }

  /** Met à jour les paramètres (fusion) et persiste. Effet immédiat sur les nouveaux devis. */
  updatePricing(patch: PricingPatch): PricingSettings {
    this.pricing = {
      ...this.pricing,
      ...patch,
      multipliers: { ...this.pricing.multipliers, ...(patch.multipliers ?? {}) },
      // L'Argent est la référence : sa majoration reste nulle, quoi qu'envoie la console.
      majorationsPct: { ...this.pricing.majorationsPct, ...(patch.majorationsPct ?? {}), argent: 0 } as PricingSettings['majorationsPct'],
      majorationsPctHorsAbidjan: { ...this.pricing.majorationsPctHorsAbidjan, ...(patch.majorationsPctHorsAbidjan ?? {}), argent: 0 } as PricingSettings['majorationsPctHorsAbidjan'],
      // Péages : seul le montant se règle depuis la console (les postes sont fixés par la carte).
      peages: this.pricing.peages.map((p) => ({ ...p, montant: patch.peages?.find((x) => x.id === p.id)?.montant ?? p.montant })),
      miseADisposition: { ...this.pricing.miseADisposition, ...(patch.miseADisposition ?? {}) },
      approche: { ...(this.pricing.approche ?? DEFAULT_PRICING.approche), ...(patch.approche ?? {}) },
      trafic: reglesTrafic({ ...this.pricing.trafic, ...(patch.trafic ?? {}) }),
      bodySurcharge: { ...this.pricing.bodySurcharge, ...(patch.bodySurcharge ?? {}) },
    };
    this.repo?.put({ id: PRICING_ID, ...this.pricing });
    this.notifyDriverConfig();
    return this.pricing;
  }

  /** Réinitialise aux valeurs par défaut. */
  resetPricing(): PricingSettings {
    this.pricing = { ...DEFAULT_PRICING };
    this.repo?.put({ id: PRICING_ID, ...this.pricing });
    this.notifyDriverConfig();
    return this.pricing;
  }
}
