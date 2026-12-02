import { test } from 'node:test';
import assert from 'node:assert/strict';

/**
 * Surge : une demande = une INTENTION DE TRAJET, pas un appel HTTP.
 *
 * L'app cliente ré-estime à chaque changement (gamme, assurance, arrêt, code promo).
 * Sans dédoublonnage, une seule personne qui comparait trois gammes atteignait le
 * seuil de surge et faisait monter SON PROPRE prix avant même de commander.
 */
const ORIGIN = { lat: 5.3236, lng: -4.0217 };   // Plateau
const DEST = { lat: 5.3599, lng: -3.9876 };     // Cocody

test('Surge : comparer les gammes ne fait PAS monter son propre prix', async (t) => {
  const { buildApp } = await import('../src/app.js');
  const { app } = await buildApp();
  t.after(() => app.close());

  const devis = async (category: string, clientId?: string) => (await app.inject({
    method: 'POST', url: '/pricing/estimate',
    payload: { origin: ORIGIN, destination: DEST, category, clientId },
  })).json().quote;

  // Une MÊME personne parcourt les quatre gammes, puis revient sur la première.
  const premier = await devis('argent', 'client-unique');
  await devis('argent', 'client-unique');
  await devis('or', 'client-unique');
  await devis('diamant', 'client-unique');
  const retour = await devis('argent', 'client-unique');

  assert.equal(retour.breakdown.surge, 1, 'aucun surge déclenché par sa propre navigation');
  assert.equal(retour.amount, premier.amount,
    `le prix de la gamme bronze ne doit pas bouger (${premier.amount} -> ${retour.amount})`);
});

test('Surge : des personnes DIFFÉRENTES comptent bien, chacune pour une demande', async (t) => {
  const { buildApp } = await import('../src/app.js');
  const { app, container } = await buildApp();
  t.after(() => app.close());

  const devis = async (clientId: string) => app.inject({
    method: 'POST', url: '/pricing/estimate',
    payload: { origin: ORIGIN, destination: DEST, category: 'argent', clientId },
  });

  // Une seule personne, cinq consultations -> une seule demande.
  for (let i = 0; i < 5; i++) await devis('ali');
  assert.equal(container.demand.demandAt(ORIGIN), 1, 'cinq consultations d’une personne = 1 demande');

  // Quatre personnes distinctes -> quatre demandes.
  for (const qui of ['awa', 'kofi', 'mariam', 'yao']) await devis(qui);
  assert.equal(container.demand.demandAt(ORIGIN), 5, 'ali + quatre autres = 5 demandes');
});

test('Surge : les devis anonymes d’une cellule comptent pour UNE demande (visiteur qui compare, appels serveur, tests)', async (t) => {
  const { buildApp } = await import('../src/app.js');
  const { app, container } = await buildApp();
  t.after(() => app.close());

  for (let i = 0; i < 3; i++) {
    await app.inject({ method: 'POST', url: '/pricing/estimate',
      payload: { origin: ORIGIN, destination: DEST, category: 'argent' } });
  }
  assert.equal(container.demand.demandAt(ORIGIN), 1, 'sans identifiant, les devis de la cellule valent une demande');
  // Une personne identifiée s'ajoute : deux demandes, pas quatre.
  await app.inject({ method: 'POST', url: '/pricing/estimate', payload: { origin: ORIGIN, destination: DEST, category: 'argent', clientId: 'awa' } });
  assert.equal(container.demand.demandAt(ORIGIN), 2);
});

/**
 * Le défaut d'origine : chaque appel comptait pour une demande, et une personne qui comparait
 * les prix faisait monter le sien avant même de commander (jusqu'à +30 %, sans chauffeur en
 * moins). Qu'elle soit identifiée ou pas, sa navigation ne change plus le prix.
 */
test('Surge : comparer les prix, identifié ou non, ne fait pas monter le prix', async (t) => {
  const { buildApp } = await import('../src/app.js');

  const parcours = async (clientId?: string) => {
    const { app } = await buildApp();             // instance neuve : aucune demande héritée
    const devis = async () => (await app.inject({
      method: 'POST', url: '/pricing/estimate',
      payload: { origin: ORIGIN, destination: DEST, category: 'argent', clientId },
    })).json().quote;
    const premier = await devis();
    for (let i = 0; i < 4; i++) await devis();    // la personne compare / ajuste
    const dernier = await devis();
    await app.close();
    return { premier, dernier };
  };

  for (const qui of [undefined, 'awa']) {
    const p = await parcours(qui);
    assert.equal(p.dernier.breakdown.surge, 1, `${qui ?? 'anonyme'} : aucun surge`);
    assert.equal(p.dernier.amount, p.premier.amount, `${qui ?? 'anonyme'} : le prix reste identique (${p.premier.amount})`);
  }
});

test('Surge : une personne qui revient reste comptée une fois (horodatage rafraîchi)', async (t) => {
  const { buildApp } = await import('../src/app.js');
  const { app, container } = await buildApp();
  t.after(() => app.close());

  container.demand.record(ORIGIN, 'awa');
  container.demand.record(ORIGIN, 'awa');
  container.demand.record(ORIGIN, 'kofi');
  assert.equal(container.demand.demandAt(ORIGIN), 2, 'awa compte une fois, kofi une fois');

  // La cellule reste « chaude » tant que les personnes y sont (console : affecter des chauffeurs).
  const chaudes = await container.demand.hotCells();
  const ici = chaudes.find((c) => c.cell === container.demand.keyFor(ORIGIN));
  assert.ok(ici && ici.demand === 2, 'la console voit 2 demandes réelles, pas 3 appels');
});
