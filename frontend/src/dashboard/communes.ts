/**
 * COMMUNES DU DISTRICT D'ABIDJAN — centres approximatifs, pour nommer d'un mot la zone d'un
 * véhicule ou d'une course sur le Centre de commande (la commune la plus proche l'emporte).
 * Pas de géocodage ici : c'est un repère de supervision, pas une adresse.
 */
export interface Commune { nom: string; lat: number; lng: number }

export const COMMUNES: Commune[] = [
  { nom: 'Plateau', lat: 5.3236, lng: -4.0217 },
  { nom: 'Cocody', lat: 5.353, lng: -3.987 },
  { nom: 'Riviera', lat: 5.366, lng: -3.955 },
  { nom: 'Marcory', lat: 5.302, lng: -3.982 },
  { nom: 'Zone 4', lat: 5.289, lng: -3.993 },
  { nom: 'Treichville', lat: 5.300, lng: -4.008 },
  { nom: 'Adjamé', lat: 5.356, lng: -4.026 },
  { nom: 'Yopougon', lat: 5.337, lng: -4.085 },
  { nom: 'Abobo', lat: 5.418, lng: -4.016 },
  { nom: 'Koumassi', lat: 5.295, lng: -3.950 },
  { nom: 'Port-Bouët', lat: 5.258, lng: -3.960 },
  { nom: 'Aéroport FHB', lat: 5.2614, lng: -3.9263 },
  { nom: 'Bingerville', lat: 5.355, lng: -3.885 },
  { nom: 'Attécoubé', lat: 5.345, lng: -4.045 },
  { nom: 'Anyama', lat: 5.494, lng: -4.052 },
  { nom: 'Songon', lat: 5.310, lng: -4.250 },
];

export function communeDe(p: { lat: number; lng: number }): string {
  let meilleure = COMMUNES[0]!;
  let d2 = Infinity;
  for (const c of COMMUNES) {
    const dx = (c.lng - p.lng) * Math.cos((p.lat * Math.PI) / 180);
    const dy = c.lat - p.lat;
    const d = dx * dx + dy * dy;
    if (d < d2) { d2 = d; meilleure = c; }
  }
  return meilleure.nom;
}
