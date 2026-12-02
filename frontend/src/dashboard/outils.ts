/**
 * OUTILS PURS du Centre de commande : famille de véhicule ORION, durées lisibles, médiane.
 * Sans React : testés avec `npm test`.
 */
import type { VehiculeFlotte } from './types';

export type FamilleVehicule = 'berline' | 'scooter' | 'cargo';

/** Famille de véhicule ORION d'après la fiche de flotte (berline des gammes Argent/Or/Diamant, scooter de livraison, cargo). */
export function familleDe(v: Pick<VehiculeFlotte, 'moto' | 'categorie'>): FamilleVehicule {
  if (v.moto) return 'scooter';
  if (/cargo|camion|utilitaire/i.test(v.categorie)) return 'cargo';
  return 'berline';
}

/** Secondes → « 4 min » ou « 1 h 05 ». */
export function minutes(s: number): string {
  if (s >= 3600) return `${Math.floor(s / 3600)} h ${String(Math.round((s % 3600) / 60)).padStart(2, '0')}`;
  return `${Math.max(1, Math.round(s / 60))} min`;
}

/** Médiane d'une liste (vide → null). */
export function mediane(valeurs: number[]): number | null {
  if (!valeurs.length) return null;
  const tri = [...valeurs].sort((a, b) => a - b);
  const m = tri.length / 2;
  return tri.length % 2 ? tri[(tri.length - 1) / 2]! : (tri[m - 1]! + tri[m]!) / 2;
}

/** Fraction de la journée (0 à minuit, 1 à minuit suivant) d'un horodatage ISO, heure locale. */
export function fractionDuJour(iso: string | Date): number {
  const d = typeof iso === 'string' ? new Date(iso) : iso;
  return (d.getHours() * 60 + d.getMinutes()) / 1440;
}
