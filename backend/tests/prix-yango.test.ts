import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_PRICING, estimatePrice } from '../src/modules/services/ride/pricing.js';
import { DEFAULT_ZONES } from '../src/modules/settings/service.js';
import { haversineMeters } from '../src/core/geo.js';

/**
 * ORION ENVIRON 20 % MOINS CHER QUE YANGO, sur un RELEVÉ RÉEL de l'application Yango
 * (29/11/2026, circulation fluide, via les routes à péage) : Zone industrielle de Yopougon →
 * Riviera (Cocody), environ 19 km et 34 min : Éco 5 500 F, Confort 6 000 F, Confort+ 6 500 F.
 * Un relevé plus ancien (23/11, Riviera Bonoumin → Riviera Golf, 5 km : Éco 1 500 F) donnait
 * une grille 32 % sous Yango sur les longs trajets : la référence est désormais le long trajet.
 */
// Coefficient de zone 1 (la grille elle-même) : au départ de Yopougon, la zone applique −8 %.
const ZONE_INDUSTRIELLE_YOPOUGON = { lat: 5.37, lng: -4.08 };
const RIVIERA_COCODY = { lat: 5.3405, lng: -3.97 };
const YANGO = { eco: 5500, confort: 6000, confortPlus: 6500 };

test('trajet relevé chez Yango : Argent ≈ 20 % sous Yango Éco, Or et Diamant au moins 15 % sous Confort et Confort+', () => {
  for (const km of [18.5, 19.3, 20]) {
    const ctx = { settings: DEFAULT_PRICING, routeMeters: km * 1000, trafficFactor: 1 };
    const prix = (g: 'argent' | 'or' | 'diamant') => estimatePrice({ origin: ZONE_INDUSTRIELLE_YOPOUGON, destination: RIVIERA_COCODY, category: g }, ctx).amount;
    const ecart = 1 - prix('argent') / YANGO.eco;
    assert.ok(ecart >= 0.15 && ecart <= 0.25, `${km} km : Argent ${prix('argent')} F pour ${YANGO.eco} F chez Yango (${Math.round(ecart * 100)} %)`);
    assert.ok(prix('or') <= YANGO.confort * 0.85, `${km} km : Or ${prix('or')} F`);
    assert.ok(prix('diamant') <= YANGO.confortPlus * 0.85, `${km} km : Diamant ${prix('diamant')} F`);
    // Grille entre gammes : Or ≈ Argent + 5 %, Diamant ≈ Argent + 15 % (arrondis à 50 F).
    assert.ok(Math.abs(prix('or') - prix('argent') * 1.05) <= 50);
    assert.ok(Math.abs(prix('diamant') - prix('argent') * 1.15) <= 50);
  }
});

test('aucun frais fixe de prise en charge par secteur (Yango n’en fait pas payer)', () => {
  for (const z of DEFAULT_ZONES) assert.ok(!z.pickupFee, `${z.id} : ${z.pickupFee} F`);
});

test('hors du district d’Abidjan, la remise de 20 % sous Yango est annulée : +25 % sur toutes les gammes', () => {
  const RIVIERA = { lat: 5.3405, lng: -3.97 };
  const GRAND_BASSAM = { lat: 5.211, lng: -3.737 };
  const prix = (g: 'argent' | 'or' | 'diamant', horsAbidjanPct: number, destination = GRAND_BASSAM) =>
    estimatePrice({ origin: RIVIERA, destination, category: g }, { settings: { ...DEFAULT_PRICING, horsAbidjanPct }, routeMeters: 40_000, trafficFactor: 1 }).amount;
  for (const g of ['argent', 'or', 'diamant'] as const) {
    const rapport = prix(g, 25) / prix(g, 0);
    assert.ok(Math.abs(rapport - 1.25) <= 0.02, `${g} : ${prix(g, 0)} F → ${prix(g, 25)} F (×${rapport.toFixed(3)})`);
  }
  // Dans le district, le réglage n'a aucun effet.
  const COCODY_ANGRE = { lat: 5.398, lng: -3.987 };
  assert.equal(prix('argent', 25, COCODY_ANGRE), prix('argent', 0, COCODY_ANGRE));
});
