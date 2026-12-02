/**
 * JETONS « DARK SPATIAL MOBILITY » côté JavaScript — les mêmes valeurs que tokens.css, pour ce
 * qui se dessine hors du CSS : styles de carte (MapLibre, Google), tracés, repères, courbes SVG.
 * Changer une couleur ici ET dans tokens.css ; `verifierJetons()` (tests) compare les deux.
 */
export const DSM = {
  bg: { canvas: '#0B0C0E', surface: '#141517', surfaceElevated: '#1B1D20', pillActive: '#1E2124' },
  glass: {
    dark: 'rgba(18, 22, 20, 0.72)', darkBlur: 'blur(20px) saturate(140%)',
    olive: 'rgba(28, 38, 30, 0.68)', oliveBlur: 'blur(24px) saturate(150%)',
    pill: 'rgba(20, 24, 22, 0.60)', pillBlur: 'blur(16px)',
  },
  border: { subtle: 'rgba(255, 255, 255, 0.08)', highlight: 'rgba(255, 255, 255, 0.16)' },
  text: { primary: '#FFFFFF', chalk: '#F2F4F7', secondary: '#8A8F98', muted: '#5C616B' },
  accent: {
    eco: '#2ECC71', ecoSoft: '#4ADE80', ecoHalo: 'rgba(46, 204, 113, 0.18)',
    alert: '#E5484D', alertBright: '#FF4D4F', alertHalo: 'rgba(229, 72, 77, 0.25)',
    amber: '#C97A4B', amberHalo: 'rgba(201, 122, 75, 0.2)', blue: '#3D86F5',
  },
  /** Tracés sur la carte : trait blanc fin ; ambre puis rouge quand ça ralentit. */
  route: { fluide: ['#FFFFFF', '#E6E8EC'], dense: ['#E0A070', '#C97A4B'], bouchon: ['#FF7A6E', '#E5484D'], approche: '#FFFFFF', bord: '#0B0C0E', largeur: 3 },
  font: { display: "'Inter', 'Geist', -apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Helvetica Neue', system-ui, sans-serif", body: "'Outfit', 'Inter', system-ui, sans-serif" },
  radius: { sheet: 28, card: 24, widget: 18, pill: 9999 },
  stroke: { icon: 1.5, line: 1.2 },
} as const;

/**
 * Style de carte Google « Plan sombre » (mode Plan du bouton globe ; le satellite reste le
 * défaut) : vert émeraude et ardoise, sans points d'intérêt ni transports.
 */
export const GOOGLE_PLAN_SOMBRE = [
  { elementType: 'geometry', stylers: [{ color: '#0d1110' }] },
  { elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#7b8482' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#0b0c0e' }, { weight: 3 }] },
  { featureType: 'administrative.locality', elementType: 'labels.text.fill', stylers: [{ color: '#b4beba' }] },
  { featureType: 'administrative.neighborhood', elementType: 'labels.text.fill', stylers: [{ color: '#6f7a76' }] },
  { featureType: 'landscape.natural', elementType: 'geometry', stylers: [{ color: '#111b15' }] },
  { featureType: 'landscape.natural.landcover', elementType: 'geometry', stylers: [{ color: '#14241a' }] },
  { featureType: 'poi', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#152b1d' }, { visibility: 'on' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#1c2221' }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#0e1211' }] },
  { featureType: 'road.arterial', elementType: 'geometry', stylers: [{ color: '#26302d' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#364540' }] },
  { featureType: 'road.highway', elementType: 'geometry.stroke', stylers: [{ color: '#17201d' }] },
  { featureType: 'road.highway', elementType: 'labels.text.fill', stylers: [{ color: '#9aa6a2' }] },
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#081216' }] },
  { featureType: 'water', elementType: 'labels.text.fill', stylers: [{ color: '#384e56' }] },
] as const;
