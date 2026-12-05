import { FACTEUR_ROUTE } from '../proches/service.js';
import type { Container } from '../../container.js';
import { DELIVERY_TARIFF } from '../services/delivery/deliveryModule.js';
import { DEFAULT_PRICING, paliersKm } from '../services/ride/pricing.js';

/**
 * CONFIG PUBLIQUE des apps (GET /config, canal temps réel `config`) : services ouverts,
 * WhatsApp, et la GRILLE DE PRIX en vigueur décidée par la direction (ajustement général,
 * écarts entre gammes). Les apps installées l'appliquent à leurs aperçus dès qu'elle change :
 * aucune nouvelle version à publier pour changer les prix.
 */
export function configPublique(container: Pick<Container, 'settings' | 'whatsapp'>) {
  const p = container.settings.getPricing();
  return {
    ...container.settings.getServices(),
    currency: 'XOF',
    codeWhatsApp: container.whatsapp !== null,
    prix: {
      ajustementPct: p.ajustementPct ?? 0,
      // Plafond des majorations du moment (trafic × demande) : les aperçus des apps le respectent aussi.
      plafondMajorationsPct: Number.isFinite(p.plafondMajorationsPct) ? p.plafondMajorationsPct : DEFAULT_PRICING.plafondMajorationsPct,
      majorationsPct: { or: p.majorationsPct['or'] ?? 0, diamant: p.majorationsPct['diamant'] ?? 0 },
      majorationsPctHorsAbidjan: { or: p.majorationsPctHorsAbidjan?.['or'] ?? 0, diamant: p.majorationsPctHorsAbidjan?.['diamant'] ?? 0 },
      horsAbidjanPct: p.horsAbidjanPct ?? 0,
      // Coefficient de chaque gamme (Tarification en console) : l'aperçu des apps le reprend,
      // pour que le prix affiché tout de suite soit déjà celui que le serveur confirmera.
      multipliers: { argent: p.multipliers['argent'] ?? 1, or: p.multipliers['or'] ?? 1, diamant: p.multipliers['diamant'] ?? 1 },
      // Barème en vigueur (Tarification en console) : les aperçus de prix des apps le suivent.
      bareme: { baseFare: p.baseFare, perKm: p.perKm, perMinute: p.perMinute, minFare: p.minFare, ...paliersKm(p) },
      livraison: { baseFare: DELIVERY_TARIFF.baseFare, perKm: DELIVERY_TARIFF.perKm, perMinute: DELIVERY_TARIFF.perMinute, minFare: DELIVERY_TARIFF.minFare },
      // Temps d'approche affiché par les apps pendant que le chauffeur arrive : même règle que le serveur.
      approche: { vitesseKmh: p.approche?.vitesseKmh ?? 40, facteurRoute: FACTEUR_ROUTE },
      // Trafic sur l'itinéraire (pointes d'Abidjan, points de blocage) : prix hors connexion identique.
      trafic: p.trafic,
    },
  };
}
