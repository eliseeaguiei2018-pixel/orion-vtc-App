import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tonTrafic } from '../src/trafic.ts';
import { communeDe } from '../src/dashboard/communes.ts';
import { familleDe, fractionDuJour, mediane, minutes } from '../src/dashboard/outils.ts';

test('tonTrafic : blanc, orange ou rouge selon le trafic annoncé', () => {
  assert.equal(tonTrafic(null), 'blanc');
  assert.equal(tonTrafic('Trafic fluide'), 'blanc');
  assert.equal(tonTrafic('Circulation dense'), 'orange');
  assert.equal(tonTrafic('ralentissements'), 'orange');
  assert.equal(tonTrafic('Embouteillage'), 'rouge');
  assert.equal(tonTrafic('heavy traffic jam'), 'rouge');
});

test('communeDe : la commune la plus proche du point', () => {
  assert.equal(communeDe({ lat: 5.3236, lng: -4.0217 }), 'Plateau');
  assert.equal(communeDe({ lat: 5.2614, lng: -3.9263 }), 'Aéroport FHB');
  assert.equal(communeDe({ lat: 5.34, lng: -4.08 }), 'Yopougon');
});

test('familleDe : scooter, cargo ou berline', () => {
  assert.equal(familleDe({ moto: true, categorie: 'moto' }), 'scooter');
  assert.equal(familleDe({ moto: false, categorie: 'cargo' }), 'cargo');
  assert.equal(familleDe({ moto: false, categorie: 'argent' }), 'berline');
  assert.equal(familleDe({ moto: false, categorie: 'diamant' }), 'berline');
});

test('minutes : durées lisibles', () => {
  assert.equal(minutes(0), '1 min');
  assert.equal(minutes(250), '4 min');
  assert.equal(minutes(3900), '1 h 05');
});

test('mediane : impaire, paire, vide', () => {
  assert.equal(mediane([5, 1, 3]), 3);
  assert.equal(mediane([4, 1, 3, 2]), 2.5);
  assert.equal(mediane([]), null);
});

test('fractionDuJour : minuit = 0, midi = 0,5', () => {
  const minuit = new Date(2026, 0, 1, 0, 0);
  const midi = new Date(2026, 0, 1, 12, 0);
  assert.equal(fractionDuJour(minuit), 0);
  assert.equal(fractionDuJour(midi), 0.5);
});
