import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_PRICING, estimatePrice } from '../src/modules/services/ride/pricing.js';
import { DEFAULT_ZONES } from '../src/modules/settings/service.js';

/**
 * ORION 20 % MOINS CHER QUE YANGO, sur le PRIX DE BASE de Yango, lu sur cinq relevés réels de
 * son application (voir DEFAULT_PRICING) :
 *  - 23/11/2026, Riviera Bonoumin → Riviera Golf, 5 km : Éco 1 500 F ;
 *  - 02/12/2026 (mercredi 10 h 20, +10 % de trafic mesuré), Riviera → aéroport FHB par la voie
 *    normale, 22,2 km et 52 min : Éco 4 800 F, Confort 5 700 F, Confort+ 6 600 F ;
 *  - 03/12 à 07 h 06 en pointe, MACA → rue D35 (16 km, 73 min) 5 500 F et MACA → aéroport (28 km, 90 min) 6 700 F ;
 *  - 05/12 à 09 h (samedi, fluide), MACA → rue D35 (16 km, 40 min) : 4 400 F.
 * Un sixième relevé (dimanche 29/11, Yopougon → Riviera, 19 km : Éco 5 500 F) était pris
 * pendant une hausse Yango (+36 % sur sa base) : la grille calée dessus mettait ORION
 * au-dessus de Yango le reste du temps (6 300 F contre 4 800 F sur le trajet du 02/12).
 * Grille à DEUX PALIERS au kilomètre (115 F jusqu'à 12 km, 30 F au-delà) : un barème linéaire ne
 * tient pas les cinq relevés à la fois (le trajet fluide du 05/12 restait 33 % dessous).
 */
const RIVIERA = { lat: 5.3405, lng: -3.97 };
const AEROPORT = { lat: 5.2614, lng: -3.9268 };
const BONOUMIN = { lat: 5.37, lng: -3.95 };
const RIVIERA_GOLF = { lat: 5.337, lng: -3.974 };
const ZONE_INDUSTRIELLE_YOPOUGON = { lat: 5.37, lng: -4.08 };
type Gamme = 'argent' | 'or' | 'diamant';
const ecart = (orion: number, yango: number) => 1 - orion / yango;

test('relevé du 02/12 (Riviera → aéroport, 22,2 km en 52 min) : Argent 20 % sous Yango Éco, Or et Diamant sous Confort et Confort+', () => {
  const YANGO = { eco: 4800, confort: 5700, confortPlus: 6600 };
  const prix = (g: Gamme) => estimatePrice(
    { origin: RIVIERA, destination: AEROPORT, category: g, itineraire: 'normal', mesureTrafic: { avecTraficS: 52 * 60, sansTraficS: 47 * 60 } },
    { settings: DEFAULT_PRICING, routeMeters: 22_200, trafic: { pct: 10, periode: 'journee', partDense: 1, partBouchon: 0, bouchons: [], source: 'mesure' } },
  ).amount;
  assert.equal(prix('argent'), 3900);
  assert.ok(Math.abs(ecart(prix('argent'), YANGO.eco) - 0.2) <= 0.05, `Argent ${prix('argent')} F pour ${YANGO.eco} F chez Yango`);
  assert.ok(prix('or') <= YANGO.confort * 0.8, `Or ${prix('or')} F pour ${YANGO.confort} F`);
  assert.ok(prix('diamant') <= YANGO.confortPlus * 0.8, `Diamant ${prix('diamant')} F pour ${YANGO.confortPlus} F`);
  // Grille entre gammes : Or ≈ Argent + 5 %, Diamant ≈ Argent + 15 % (arrondis à 50 F).
  assert.ok(Math.abs(prix('or') - prix('argent') * 1.05) <= 50);
  assert.ok(Math.abs(prix('diamant') - prix('argent') * 1.15) <= 50);
});

test('relevé du 23/11 (Bonoumin → Riviera Golf, 5 km, fluide) : Argent sous Yango Éco (13 %, le plus ancien relevé)', () => {
  const YANGO_ECO = 1500;
  const argent = estimatePrice({ origin: BONOUMIN, destination: RIVIERA_GOLF, category: 'argent' }, { settings: DEFAULT_PRICING, routeMeters: 5000, trafficFactor: 1 }).amount;
  assert.equal(argent, 1300);
  // Le court trajet est le seul relevé à 13 % plutôt que 20 % : c'est le prix à payer pour tenir
  // les quatre relevés plus récents (trajets de 16 à 28 km) à 19–25 %.
  assert.ok(Math.abs(ecart(argent, YANGO_ECO) - 0.2) <= 0.08, `Argent ${argent} F pour ${YANGO_ECO} F chez Yango`);
});

/**
 * Relevés du 03/12/2026 à 07 h 06, POINTE DU MATIN, depuis la Maison d'arrêt et de correction
 * d'Abidjan (Yopougon, zone industrielle), via les routes à péage : c'est là que l'ancienne
 * grille (temps facturé à vitesse libre) laissait ORION 35 % sous Yango, puis le surge la
 * faisait passer au-dessus. Le temps facturé est maintenant la durée réelle avec trafic.
 */
const MACA = { lat: 5.39044, lng: -4.07622 };
const RUE_D35 = { lat: 5.333, lng: -3.9793 };
test('relevé du 03/12 en pointe (MACA → rue D35 Riviera, 16 km en 1 h 13) : 20 % sous Yango Éco 5 500 F', () => {
  const YANGO = { eco: 5500, confort: 6100, confortPlus: 7800 };
  const prix = (g: Gamme) => estimatePrice(
    { origin: MACA, destination: RUE_D35, category: g, itineraire: 'peage', mesureTrafic: { avecTraficS: 73 * 60, sansTraficS: 44 * 60 } },
    { settings: DEFAULT_PRICING, routeMeters: 16_233, trafficFactor: 1.35 },
  ).amount;
  assert.ok(Math.abs(ecart(prix('argent'), YANGO.eco) - 0.2) <= 0.05, `Argent ${prix('argent')} F pour ${YANGO.eco} F chez Yango`);
  assert.ok(prix('or') <= YANGO.confort * 0.85 && prix('diamant') <= YANGO.confortPlus * 0.85, `Or ${prix('or')} / Diamant ${prix('diamant')}`);
});
test('relevé du 03/12 en pointe (MACA → aéroport T1, 28 km en 1 h 30) : 20 % sous Yango Éco 6 700 F', () => {
  const YANGO = { eco: 6700, confort: 7600, confortPlus: 9100 };
  const prix = (g: Gamme) => estimatePrice(
    { origin: MACA, destination: AEROPORT, category: g, itineraire: 'peage', mesureTrafic: { avecTraficS: 90 * 60, sansTraficS: 77 * 60 } },
    { settings: DEFAULT_PRICING, routeMeters: 28_227, trafficFactor: 1.35 },
  ).amount;
  assert.ok(Math.abs(ecart(prix('argent'), YANGO.eco) - 0.2) <= 0.05, `Argent ${prix('argent')} F pour ${YANGO.eco} F chez Yango`);
  assert.ok(prix('or') <= YANGO.confort * 0.85 && prix('diamant') <= YANGO.confortPlus * 0.85, `Or ${prix('or')} / Diamant ${prix('diamant')}`);
});
test('relevé du 05/12 (samedi 9 h, fluide, MACA → rue D35 Riviera, 16 km en 40 min) : Argent 20 % sous Yango Éco 4 400 F', () => {
  const YANGO = { eco: 4400, confort: 4600, confortPlus: 5800 };
  const prix = (g: Gamme) => estimatePrice(
    { origin: MACA, destination: RUE_D35, category: g, itineraire: 'peage', mesureTrafic: { avecTraficS: 40 * 60, sansTraficS: 40 * 60 } },
    { settings: DEFAULT_PRICING, routeMeters: 16_233, trafficFactor: 1 },
  ).amount;
  assert.equal(prix('argent'), 3300);
  assert.ok(Math.abs(ecart(prix('argent'), YANGO.eco) - 0.2) <= 0.06, `Argent ${prix('argent')} F pour ${YANGO.eco} F chez Yango`);
  assert.ok(prix('or') <= YANGO.confort * 0.85 && prix('diamant') <= YANGO.confortPlus * 0.85, `Or ${prix('or')} / Diamant ${prix('diamant')}`);
});
test('sans durée mesurée, la durée libre suit le facteur de trafic de l’heure : plus cher en pointe, jamais au-dessus de Yango', () => {
  const calme = estimatePrice({ origin: MACA, destination: AEROPORT, category: 'argent' }, { settings: DEFAULT_PRICING, routeMeters: 28_227, trafficFactor: 1 }).amount;
  const pointe = estimatePrice({ origin: MACA, destination: AEROPORT, category: 'argent' }, { settings: DEFAULT_PRICING, routeMeters: 28_227, trafficFactor: 1.35 }).amount;
  assert.ok(pointe > calme && pointe < 6700, `calme ${calme} F, pointe ${pointe} F`);
});

test('relevé du 29/11 pris pendant une hausse Yango (19 km : 5 500 F) : ORION reste nettement dessous, sans dépasser la moitié', () => {
  for (const km of [18.5, 19.3, 20]) {
    const argent = estimatePrice({ origin: ZONE_INDUSTRIELLE_YOPOUGON, destination: RIVIERA, category: 'argent' }, { settings: DEFAULT_PRICING, routeMeters: km * 1000, trafficFactor: 1 }).amount;
    const e = ecart(argent, 5500);
    assert.ok(e >= 0.3 && e <= 0.5, `${km} km : Argent ${argent} F (${Math.round(e * 100)} % sous 5 500 F)`);
  }
});

test('zones par défaut : facteur neutre partout et aucun frais fixe de prise en charge (la remise vaut dans tout Abidjan)', () => {
  for (const z of DEFAULT_ZONES) {
    assert.equal(z.factor, 1, `${z.id} : facteur ${z.factor}`);
    assert.ok(!z.pickupFee, `${z.id} : ${z.pickupFee} F`);
  }
  // Les micro-secteurs gardent leurs services (attente maximale, prime chauffeur).
  const golf = DEFAULT_ZONES.find((z) => z.id === 'riviera-golf');
  assert.ok(golf?.dedicated && golf.driverBonus === 300 && golf.waitMaxMin === 5);
});

test('hors du district d’Abidjan, la remise de 20 % sous Yango est annulée : +25 % sur toutes les gammes', () => {
  const GRAND_BASSAM = { lat: 5.211, lng: -3.737 };
  const prix = (g: Gamme, horsAbidjanPct: number, destination = GRAND_BASSAM) =>
    estimatePrice({ origin: RIVIERA, destination, category: g }, { settings: { ...DEFAULT_PRICING, horsAbidjanPct }, routeMeters: 40_000, trafficFactor: 1 }).amount;
  for (const g of ['argent', 'or', 'diamant'] as const) {
    const rapport = prix(g, 25) / prix(g, 0);
    assert.ok(Math.abs(rapport - 1.25) <= 0.02, `${g} : ${prix(g, 0)} F → ${prix(g, 25)} F (×${rapport.toFixed(3)})`);
  }
  // Dans le district, le réglage n'a aucun effet.
  const COCODY_ANGRE = { lat: 5.398, lng: -3.987 };
  assert.equal(prix('argent', 25, COCODY_ANGRE), prix('argent', 0, COCODY_ANGRE));
});

test('en pointe et quand les chauffeurs manquent, la majoration totale est plafonnée (15 %) : la course reste sous le prix de base de Yango', () => {
  const YANGO_ECO = 4800; // Riviera → aéroport, 22,2 km, prix de base relevé le 02/12
  const devis = (surgeMultiplier: number, pct: number) => estimatePrice(
    { origin: RIVIERA, destination: AEROPORT, category: 'argent', itineraire: 'normal' },
    { settings: DEFAULT_PRICING, routeMeters: 22_200, surgeMultiplier, trafic: { pct, periode: 'pointe', partDense: 0.5, partBouchon: 0.5, bouchons: [], source: 'itineraire' } },
  );
  const calme = devis(1, 0);
  // Soir de pointe (+24 % de trafic) ET demande supérieure à l'offre (×1,3) : sans plafond, +61 %.
  const pointe = devis(1.3, 24);
  assert.equal(pointe.breakdown.majorationPct, 15, 'majoration totale ramenée au plafond');
  assert.equal(pointe.breakdown.surge, 1.3, 'le multiplicateur brut reste lisible dans le détail');
  assert.ok(pointe.amount <= Math.round(calme.amount * 1.15 / 50) * 50 + 50, `${pointe.amount} F ≤ ${calme.amount} F + 15 %`);
  assert.ok(pointe.amount < YANGO_ECO, `${pointe.amount} F reste sous le prix de base Yango (${YANGO_ECO} F)`);
  // Le plafond est un réglage de la direction : à 0, aucune majoration du moment ; à 100, tout passe.
  const sansMajoration = estimatePrice({ origin: RIVIERA, destination: AEROPORT, category: 'argent', itineraire: 'normal' },
    { settings: { ...DEFAULT_PRICING, plafondMajorationsPct: 0 }, routeMeters: 22_200, surgeMultiplier: 1.3, trafic: { pct: 24, periode: 'pointe', partDense: 0.5, partBouchon: 0.5, bouchons: [], source: 'itineraire' } });
  assert.equal(sansMajoration.amount, calme.amount);
  const toutPasse = estimatePrice({ origin: RIVIERA, destination: AEROPORT, category: 'argent', itineraire: 'normal' },
    { settings: { ...DEFAULT_PRICING, plafondMajorationsPct: 100 }, routeMeters: 22_200, surgeMultiplier: 1.3, trafic: { pct: 24, periode: 'pointe', partDense: 0.5, partBouchon: 0.5, bouchons: [], source: 'itineraire' } });
  assert.equal(toutPasse.breakdown.majorationPct, 30);
});
