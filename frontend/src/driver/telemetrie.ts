/**
 * TÉLÉMÉTRIE DE L'APPAREIL (ORION Pro) — jointe à chaque position envoyée au serveur :
 * précision GPS du point, réseau mobile tel que le téléphone le décrit, batterie du
 * téléphone. Rien n'est inventé : une valeur que l'appareil ne donne pas est absente.
 */
export interface Telemetrie { precision?: number; reseau?: string; batterie?: number }

interface Connexion { effectiveType?: string; type?: string; saveData?: boolean }
interface Batterie { level: number; addEventListener(type: 'levelchange', f: () => void): void }

let batterie: number | undefined;
let batterieDemandee = false;

/** Batterie du téléphone (Chrome, WebView Android) : lue une fois, puis suivie. */
function demanderBatterie(): void {
  if (batterieDemandee) return;
  batterieDemandee = true;
  const nav = navigator as Navigator & { getBattery?: () => Promise<Batterie> };
  if (typeof nav.getBattery !== 'function') return;
  nav.getBattery().then((b) => {
    const lire = () => { batterie = Math.round(b.level * 100); };
    lire();
    b.addEventListener('levelchange', lire);
  }).catch(() => undefined);
}

/** Réseau tel que l'appareil le décrit (« 4g », « 3g », « wifi »…), sinon rien. */
export function reseauCourant(): string | undefined {
  const c = (navigator as Navigator & { connection?: Connexion }).connection;
  if (!c) return undefined;
  if (c.type === 'wifi' || c.type === 'ethernet') return 'wifi';
  return c.effectiveType ?? c.type ?? undefined;
}

/** Télémétrie à joindre à une position : seulement ce que l'appareil sait vraiment. */
export function lireTelemetrie(precision?: number): Telemetrie | undefined {
  demanderBatterie();
  const t: Telemetrie = {};
  if (precision !== undefined && Number.isFinite(precision)) t.precision = Math.round(precision);
  const r = reseauCourant();
  if (r) t.reseau = r;
  if (batterie !== undefined) t.batterie = batterie;
  return Object.keys(t).length ? t : undefined;
}
