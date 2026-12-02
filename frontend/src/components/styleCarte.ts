import { satelliteConfig } from '../mapConfig';
import type { StyleSpecification, ExpressionSpecification } from 'maplibre-gl';
import type { VectorConfig } from '../mapConfig';

/**
 * STYLE DE CARTE ORION (données OpenStreetMap, schéma OpenMapTiles).
 *
 * Une carte de navigation, pas un atlas : la voirie est hiérarchisée (autoroutes et
 * grands boulevards d'abord), les PONTS sont mis en valeur (bord plus clair) parce
 * qu'à Abidjan ils structurent chaque trajet, les voies EN CONSTRUCTION sont en
 * pointillés, les quartiers et la lagune Ébrié sont nommés. Le reste s'efface pour
 * laisser l'itinéraire, à la couleur choisie par le client, au premier plan.
 */

interface Palette {
  fond: string; residentiel: string; parc: string; eau: string; batiment: string; batimentBord: string;
  mineure: string; mineureBord: string; secondaire: string; secondaireBord: string;
  principale: string; principaleBord: string; autoroute: string; autorouteBord: string;
  pontBord: string; chantier: string; texte: string; texteFort: string; halo: string; texteEau: string;
  /** Couleur du nom des lieux selon leur famille (repérage d'un coup d'œil, comme sur un plan). */
  lieux: { manger: string; commerce: string; culte: string; sante: string; ecole: string; argent: string; hotel: string; loisirs: string; transport: string; bureau: string };
}

const SOMBRE: Palette = {
  // Plan de nuit : graphite neutre, le même pour les trois accents (aucune teinte verte, bleue
  // ou orange). Seuls les parcs et la lagune gardent une pointe de leur couleur, pour se repérer.
  fond: '#111214', residentiel: '#141518', parc: '#16241b', eau: '#0f2230', batiment: '#1a1b1f', batimentBord: '#24262b',
  mineure: '#26282d', mineureBord: '#0e0f11', secondaire: '#303238', secondaireBord: '#0e0f11',
  principale: '#3d4048', principaleBord: '#101113', autoroute: '#4c4f59', autorouteBord: '#121316',
  pontBord: '#737781', chantier: '#7d818a', texte: '#8d919a', texteFort: '#e4e5e9', halo: '#111214', texteEau: '#5b8fb0',
  lieux: { manger: '#f0a35e', commerce: '#86b6f5', culte: '#c4a7ff', sante: '#ff8f8f', ecole: '#e3b27a', argent: '#5fd3c4', hotel: '#ff9cc8', loisirs: '#7fd99a', transport: '#a5b4c3', bureau: '#b9c3d6' },
};
const CLAIR: Palette = {
  // Plan de jour : gris neutres (aucune teinte verte), routes blanches, grands axes ambrés.
  // Le vert est réservé aux parcs, le bleu à la lagune : ce sont eux qu'on repère.
  fond: '#f3f4f6', residentiel: '#eeeff2', parc: '#cfead6', eau: '#aed3f2', batiment: '#e5e7eb', batimentBord: '#d8dbe0',
  mineure: '#ffffff', mineureBord: '#d9dce1', secondaire: '#ffffff', secondaireBord: '#cdd1d8',
  principale: '#ffeebf', principaleBord: '#e3c675', autoroute: '#ffd27a', autorouteBord: '#d19d2e',
  pontBord: '#8a909a', chantier: '#9aa0aa', texte: '#5b616c', texteFort: '#1c1e22', halo: '#ffffff', texteEau: '#2f6fa3',
  lieux: { manger: '#c2410c', commerce: '#1d4ed8', culte: '#6d28d9', sante: '#b91c1c', ecole: '#92400e', argent: '#0f766e', hotel: '#be185d', loisirs: '#15803d', transport: '#475569', bureau: '#3f4a63' },
};

/**
 * STYLE VERRE (2.8) : la carte d'une salle de contrôle vue du ciel. Imagerie SATELLITE vive
 * (verts de la végétation, lagune sombre, toits), relief en 3D (tuiles d'altitude ouvertes),
 * bâtiments en volume dès qu'on s'approche ; par-dessus, la voirie en traits blancs fins et les
 * noms en blanc cerné de noir. Les tracés de l'app (itinéraire, approche) se dessinent en blanc,
 * en orange et rouge quand ça bouchonne.
 */
const VERRE: Palette = {
  fond: '#0b0b0c', residentiel: 'rgba(0, 0, 0, 0)', parc: 'rgba(0, 0, 0, 0)', eau: 'rgba(4, 12, 18, 0.35)', batiment: '#9aa09c', batimentBord: '#c9cec9',
  mineure: 'rgba(255, 255, 255, 0.30)', mineureBord: 'rgba(0, 0, 0, 0.30)', secondaire: 'rgba(255, 255, 255, 0.52)', secondaireBord: 'rgba(0, 0, 0, 0.38)',
  principale: 'rgba(255, 255, 255, 0.82)', principaleBord: 'rgba(0, 0, 0, 0.45)', autoroute: '#ffffff', autorouteBord: 'rgba(0, 0, 0, 0.5)',
  pontBord: '#ffffff', chantier: '#d4d7dc', texte: '#eceef1', texteFort: '#ffffff', halo: 'rgba(0, 0, 0, 0.78)', texteEau: '#b6d6e6',
  lieux: { manger: '#ffc48a', commerce: '#aacdf7', culte: '#d2c6ff', sante: '#ffb3b3', ecole: '#ecd0a8', argent: '#9ee6dc', hotel: '#f5bcd6', loisirs: '#b9e8c3', transport: '#c8d2dc', bureau: '#d0d9ea' },
};
/** Tuiles d'altitude ouvertes (Mapzen Terrain Tiles, AWS Open Data) : relief 3D et ombrage du Style Verre. */
export const RELIEF_TUILES = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png';
/** Imagerie satellite (Esri World Imagery) : le fond du Style Verre. Attribution portée par la carte. */
/** Source satellite (Esri par défaut, remplaçable par variable d'environnement : voir mapConfig). */
export const SATELLITE_TUILES = satelliteConfig().tuiles;
export const SATELLITE_ATTRIBUTION = satelliteConfig().attribution;

let finesse = 1;
const largeur = (base: number, z18: number): ExpressionSpecification =>
  ['interpolate', ['exponential', 1.5], ['zoom'], 10, base * 0.35 * finesse, 13, base * finesse, 18, z18 * finesse];
const classe = (...c: string[]): ExpressionSpecification => ['match', ['get', 'class'], c, true, false];
const nom: ExpressionSpecification = ['coalesce', ['get', 'name:fr'], ['get', 'name']];

/* Familles de lieux (classes OpenMapTiles de la couche « poi »). */
const MANGER = ['restaurant', 'fast_food', 'cafe', 'bakery', 'ice_cream', 'bar', 'beer'];
const COMMERCE = ['shop', 'grocery', 'clothing_store', 'hairdresser', 'alcohol_shop', 'butcher', 'florist', 'furniture', 'gift', 'laundry', 'music', 'bicycle', 'pet', 'car'];
const SANTE = ['hospital', 'pharmacy', 'doctors', 'dentist', 'veterinary'];
const ECOLE = ['school', 'college', 'library'];
const LOISIRS = ['cinema', 'theatre', 'museum', 'art_gallery', 'stadium', 'sports_centre', 'pitch', 'attraction', 'theme_park', 'zoo', 'park', 'garden', 'golf', 'swimming_pool', 'monument'];
const TRANSPORT = ['bus', 'ferry_terminal', 'railway', 'fuel', 'harbor'];
/** Lieux visibles dès le zoom 14 : repères de quartier (hôpitaux, lieux de culte, marchés…). */
const REPERES: ExpressionSpecification = ['any',
  ['match', ['get', 'class'], ['hospital', 'place_of_worship', 'college', 'stadium', 'museum', 'theatre', 'cinema', 'town_hall', 'attraction', 'ferry_terminal', 'fuel', 'lodging'], true, false],
  ['match', ['get', 'subclass'], ['supermarket', 'marketplace', 'department_store', 'mall', 'bus_station'], true, false]];
const SANS_INTERET = ['gate', 'toilets', 'parking', 'shelter', 'waste_basket', 'drinking_water', 'information', 'telephone', 'post', 'recycling', 'motorcycle_parking'];

export type ModeCarte = 'dark' | 'light' | 'verre';

export interface OptionsStyle {
  /** Économie de données (Style Verre) : fond vectoriel sombre aux seuils du Verre, sans satellite, relief ni bâtiments en volume. */
  economie?: boolean;
}

export function styleOrion(mode: ModeCarte, cfg: VectorConfig, options: OptionsStyle = {}): StyleSpecification {
  // Polices livrées avec l'app : mêmes fontes, dossiers sans espaces.
  const police = (nom: string) => (cfg.policesLocales ? nom.replace(/ /g, '') : nom);
  const P = mode === 'light' ? CLAIR : mode === 'verre' ? VERRE : SOMBRE;
  // En économie, le dessin du Verre garde ses seuils et ses traits fins, mais sur le fond vectoriel.
  const verre = mode === 'verre';
  const satellite = verre && !options.economie;
  // Style Verre : une voirie plus fine, des traits plutôt que des rubans, posés sur le satellite.
  finesse = verre ? 0.42 : 1;
  const routes = (_n: string, filtre: ExpressionSpecification, pont: boolean) => {
    const base: ExpressionSpecification = pont
      ? ['all', filtre, ['==', ['get', 'brunnel'], 'bridge']]
      : ['all', filtre, ['!=', ['get', 'brunnel'], 'bridge']];
    return base;
  };
  const couche = (id: string, filtre: ExpressionSpecification, couleur: string, w: ExpressionSpecification, extra: Record<string, unknown> = {}) => ({
    id, type: 'line' as const, source: 'osm', 'source-layer': 'transportation', filter: filtre,
    layout: { 'line-cap': 'round' as const, 'line-join': 'round' as const },
    paint: { 'line-color': couleur, 'line-width': w, ...extra },
  });

  // Ordre de dessin : bords puis remplissages, routes au sol puis ponts au-dessus.
  const voirie = (pont: boolean) => {
    const s = pont ? '-pont' : '';
    const bord = pont ? P.pontBord : undefined;
    return [
      couche(`mineure-bord${s}`, routes('m', classe('minor', 'service'), pont), bord ?? P.mineureBord, largeur(3.2, 16), { 'line-opacity': ['interpolate', ['linear'], ['zoom'], 12, 0, 13.5, 1] }),
      couche(`secondaire-bord${s}`, routes('s', classe('secondary', 'tertiary'), pont), bord ?? P.secondaireBord, largeur(4.6, 22)),
      couche(`principale-bord${s}`, routes('p', classe('primary'), pont), bord ?? P.principaleBord, largeur(6, 28)),
      couche(`autoroute-bord${s}`, routes('a', classe('motorway', 'trunk'), pont), bord ?? P.autorouteBord, largeur(7, 32)),
      couche(`mineure${s}`, routes('m', classe('minor', 'service'), pont), P.mineure, largeur(2.2, 13), { 'line-opacity': ['interpolate', ['linear'], ['zoom'], 12, 0, 13.5, 1] }),
      couche(`secondaire${s}`, routes('s', classe('secondary', 'tertiary'), pont), P.secondaire, largeur(3.4, 18)),
      couche(`principale${s}`, routes('p', classe('primary'), pont), P.principale, largeur(4.6, 23)),
      couche(`autoroute${s}`, routes('a', classe('motorway', 'trunk'), pont), P.autoroute, largeur(5.4, 26)),
    ];
  };

  return {
    version: 8,
    name: `ORION ${mode}`,
    glyphs: cfg.glyphs,
    sprite: cfg.sprite,
    sources: {
      // Modèle {z}/{x}/{y} (tuiles livrées avec l'app) ou TileJSON (serveur de tuiles).
      osm: cfg.tiles.includes('{z}')
        ? { type: 'vector', tiles: [cfg.tiles], attribution: cfg.attribution, ...(cfg.bounds ? { bounds: cfg.bounds } : {}), maxzoom: cfg.maxzoom ?? 14 }
        : { type: 'vector', url: cfg.tiles, attribution: cfg.attribution },
      // Quartiers que les Abidjanais nomment mais qu'OSM ne porte pas (« Riviéra Golf »).
      ...(cfg.quartiersUsage ? { usage: { type: 'geojson' as const, data: cfg.quartiersUsage } } : {}),
      // Tous les lieux de l'index (OpenStreetMap complet + Overture Maps) : remplie par la
      // carte une fois l'index chargé — vide d'ici là, les lieux des tuiles restent affichés.
      ...(cfg.lieuxIndex ? { index: { type: 'geojson' as const, data: { type: 'FeatureCollection' as const, features: [] }, maxzoom: 16, buffer: 48 } } : {}),
      // Relief ombré (Style Verre) : altitudes ouvertes, encodage « terrarium ». Hors ligne, les
      // tuiles manquent et le relief ne se dessine pas : la carte reste entière.
      ...(satellite ? {
        relief: { type: 'raster-dem' as const, tiles: [RELIEF_TUILES], encoding: 'terrarium' as const, tileSize: 256, maxzoom: 14 },
        satellite: { type: 'raster' as const, tiles: [SATELLITE_TUILES], tileSize: 256, maxzoom: 19, attribution: SATELLITE_ATTRIBUTION },
      } : {}),
    },
    // Style Verre : la carte se soulève avec le relief (vue en 3D quand elle est inclinée).
    ...(satellite ? { terrain: { source: 'relief', exaggeration: 1.15 } } : {}),
    layers: [
      { id: 'fond', type: 'background', paint: { 'background-color': verre && !satellite ? SOMBRE.fond : P.fond } },
      // Imagerie satellite vive : un peu plus de contraste et de saturation, les ombres gardent leur profondeur.
      ...(satellite ? [{ id: 'satellite', type: 'raster' as const, source: 'satellite', paint: { 'raster-saturation': 0.12, 'raster-contrast': 0.08, 'raster-brightness-max': 0.96, 'raster-fade-duration': 200 } }] : []),
      // Remplissages vectoriels : cachés sous le satellite (Style Verre), ils reprennent le
      // dessus si l'imagerie ne répond pas (repli, voir `replierVectoriel`).
      { id: 'residentiel', type: 'fill' as const, source: 'osm', 'source-layer': 'landuse', filter: classe('residential', 'suburb', 'neighbourhood'), layout: { visibility: satellite ? 'none' as const : 'visible' as const }, paint: { 'fill-color': verre ? SOMBRE.residentiel : P.residentiel } },
      { id: 'parcs', type: 'fill' as const, source: 'osm', 'source-layer': 'park', layout: { visibility: satellite ? 'none' as const : 'visible' as const }, paint: { 'fill-color': verre ? SOMBRE.parc : P.parc } },
      { id: 'vegetation', type: 'fill' as const, source: 'osm', 'source-layer': 'landcover', filter: classe('wood', 'grass', 'farmland', 'wetland'), layout: { visibility: satellite ? 'none' as const : 'visible' as const }, paint: { 'fill-color': verre ? SOMBRE.parc : P.parc, 'fill-opacity': 0.7 } },
      { id: 'eau', type: 'fill', source: 'osm', 'source-layer': 'water', paint: { 'fill-color': verre && !satellite ? SOMBRE.eau : P.eau } },
      { id: 'cours-eau', type: 'line', source: 'osm', 'source-layer': 'waterway', paint: { 'line-color': P.eau, 'line-width': largeur(1.4, 8) } },
      ...(satellite ? [{
        id: 'relief', type: 'hillshade' as const, source: 'relief', maxzoom: 15,
        paint: { 'hillshade-exaggeration': 0.22, 'hillshade-shadow-color': '#000000', 'hillshade-highlight-color': '#ffffff', 'hillshade-accent-color': '#000000' },
      }] : []),
      satellite
        ? {
          // Bâtiments en volume : la ville se lit en relief quand on s'approche, comme sur une maquette.
          id: 'batiments', type: 'fill-extrusion' as const, source: 'osm', 'source-layer': 'building', minzoom: 15,
          paint: {
            'fill-extrusion-color': P.batiment,
            'fill-extrusion-height': ['interpolate', ['linear'], ['zoom'], 15, 0, 16.2, ['coalesce', ['get', 'render_height'], 6]] as ExpressionSpecification,
            'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0] as ExpressionSpecification,
            'fill-extrusion-opacity': 0.55,
          },
        }
        : {
          id: 'batiments', type: 'fill' as const, source: 'osm', 'source-layer': 'building', minzoom: 14,
          paint: { 'fill-color': P.batiment, 'fill-outline-color': P.batimentBord, 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 14, 0, 15.5, 1] as ExpressionSpecification },
        },
      // Voies EN CONSTRUCTION (ex. autoroute de contournement, échangeurs en chantier).
      {
        id: 'chantiers', type: 'line', source: 'osm', 'source-layer': 'transportation',
        filter: ['in', '_construction', ['get', 'class']],
        layout: { 'line-cap': 'butt' },
        paint: { 'line-color': P.chantier, 'line-width': largeur(3, 14), 'line-dasharray': [2, 1.6], 'line-opacity': 0.85 },
      },
      ...voirie(false),
      ...voirie(true),
      {
        id: 'noms-eau', type: 'symbol', source: 'osm', 'source-layer': 'water_name',
        layout: { 'text-field': nom, 'text-font': [police('Noto Sans Italic')], 'text-size': 13, 'text-letter-spacing': 0.12, 'text-max-width': 8 },
        paint: { 'text-color': P.texteEau, 'text-halo-color': P.halo, 'text-halo-width': 1.2 },
      },
      // Numéros de rue (au plus près seulement).
      {
        id: 'numeros', type: 'symbol', source: 'osm', 'source-layer': 'housenumber', minzoom: 17.5,
        layout: { 'text-field': ['get', 'housenumber'], 'text-font': [police('Noto Sans Regular')], 'text-size': 9.5 },
        paint: { 'text-color': P.texte, 'text-halo-color': P.halo, 'text-halo-width': 1, 'text-opacity': 0.8 },
      },
      // Toutes les rues nommées : grands axes dès le zoom 13, rues de quartier ensuite.
      {
        id: 'noms-routes', type: 'symbol', source: 'osm', 'source-layer': 'transportation_name', minzoom: verre ? 15 : 13,
        filter: classe('motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'minor'),
        layout: { 'symbol-placement': 'line', 'text-field': nom, 'text-font': [police('Noto Sans Regular')], 'text-size': ['interpolate', ['linear'], ['zoom'], 13, 10, 17, 13], 'text-max-angle': 30 },
        paint: { 'text-color': P.texte, 'text-halo-color': P.halo, 'text-halo-width': 1.4 },
      },
      {
        id: 'noms-voies-service', type: 'symbol', source: 'osm', 'source-layer': 'transportation_name', minzoom: 15.5,
        filter: classe('service', 'track', 'path', 'pedestrian'),
        layout: { 'symbol-placement': 'line', 'text-field': nom, 'text-font': [police('Noto Sans Regular')], 'text-size': 10.5, 'text-max-angle': 30 },
        paint: { 'text-color': P.texte, 'text-halo-color': P.halo, 'text-halo-width': 1.2 },
      },
      // Arrêts de bus et de gbaka : seulement de très près (plus de 3 600 à Abidjan).
      {
        id: 'arrets', type: 'symbol', source: 'osm', 'source-layer': 'poi', minzoom: verre ? 17.5 : 16.5,
        filter: ['all', ['has', 'name'], ['==', ['get', 'class'], 'bus'], ['!=', ['get', 'subclass'], 'bus_station']],
        layout: { 'icon-image': 'bus_11', 'text-field': nom, 'text-font': [police('Noto Sans Regular')], 'text-size': 10, 'text-anchor': 'top', 'text-offset': [0, 0.7], 'text-optional': true, 'text-max-width': 8 },
        paint: { 'text-color': P.lieux.transport, 'text-halo-color': P.halo, 'text-halo-width': 1.2, 'icon-opacity': 0.85 },
      },
      // Commerces, banques, restaurants, maquis, supermarchés, églises, mosquées, écoles,
      // santé, hôtels, culture et loisirs : pictogramme + nom, colorés par famille.
      {
        id: 'lieux', type: 'symbol', source: 'osm', 'source-layer': 'poi', minzoom: verre ? 17 : 15.3,
        filter: ['all', ['has', 'name'], ['!', ['match', ['get', 'class'], ['bus', ...SANS_INTERET], true, false]], ['!', REPERES]],
        layout: {
          'icon-image': ['match', ['get', 'subclass'], 'christian', 'religious_christian_11', 'muslim', 'religious_muslim_11',
            ['coalesce', ['image', ['concat', ['get', 'class'], '_11']], ['image', 'dot_11']]],
          'text-field': nom, 'text-font': [police('Noto Sans Regular')], 'text-size': 10.5, 'text-anchor': 'top', 'text-offset': [0, 0.7],
          'text-optional': true, 'text-max-width': 8, 'symbol-sort-key': ['get', 'rank'],
        },
        paint: { 'text-color': ['match', ['get', 'class'], MANGER, P.lieux.manger, COMMERCE, P.lieux.commerce, 'place_of_worship', P.lieux.culte, SANTE, P.lieux.sante,
      ECOLE, P.lieux.ecole, ['bank', 'atm'], P.lieux.argent, 'lodging', P.lieux.hotel, LOISIRS, P.lieux.loisirs, TRANSPORT, P.lieux.transport, P.texte], 'text-halo-color': P.halo, 'text-halo-width': 1.3, 'icon-opacity': 0.9 },
      },
      {
        id: 'lieux-reperes', type: 'symbol', source: 'osm', 'source-layer': 'poi', minzoom: verre ? 16.5 : 14,
        filter: ['all', ['has', 'name'], REPERES],
        layout: {
          'icon-image': ['match', ['get', 'subclass'], 'christian', 'religious_christian_11', 'muslim', 'religious_muslim_11',
            ['coalesce', ['image', ['concat', ['get', 'class'], '_11']], ['image', 'dot_11']]],
          'text-field': nom, 'text-font': [police('Noto Sans Bold')], 'text-size': ['interpolate', ['linear'], ['zoom'], 14, 10, 17, 11.5], 'text-anchor': 'top',
          'text-offset': [0, 0.7], 'text-optional': true, 'text-max-width': 8, 'symbol-sort-key': ['get', 'rank'],
        },
        paint: { 'text-color': ['match', ['get', 'class'], MANGER, P.lieux.manger, COMMERCE, P.lieux.commerce, 'place_of_worship', P.lieux.culte, SANTE, P.lieux.sante,
      ECOLE, P.lieux.ecole, ['bank', 'atm'], P.lieux.argent, 'lodging', P.lieux.hotel, LOISIRS, P.lieux.loisirs, TRANSPORT, P.lieux.transport, P.texte], 'text-halo-color': P.halo, 'text-halo-width': 1.4 },
      },
      // Lieux de l'INDEX (masqués tant qu'il n'est pas chargé) : la carte devient aussi
      // complète que la recherche. Trois niveaux, pour ne pas noyer l'écran : les repères
      // dès le zoom 14, les lieux à 15,2, les commerces de détail et immeubles nommés à 16,3.
      ...(cfg.lieuxIndex ? ([
        ['index-immeubles', verre ? 17.5 : 16.3, ['==', ['get', 'n'], 3] as ExpressionSpecification, 'Noto Sans Regular', 10],
        ['index-detail', verre ? 17.5 : 16.3, ['==', ['get', 'n'], 2] as ExpressionSpecification, 'Noto Sans Regular', 10.5],
        ['index-lieux', verre ? 17 : 15.2, ['==', ['get', 'n'], 1] as ExpressionSpecification, 'Noto Sans Regular', 10.5],
        ['index-reperes', verre ? 16.5 : 14, ['==', ['get', 'n'], 0] as ExpressionSpecification, 'Noto Sans Bold', 11],
      ] as const).map(([id, minzoom, filtre, fonte, taille]) => ({
        id, type: 'symbol' as const, source: 'index', minzoom, filter: filtre,
        layout: {
          visibility: 'none' as const,
          'icon-image': ['coalesce', ['image', ['concat', ['get', 'ic'], '_11']], ['image', 'dot_11']] as ExpressionSpecification,
          'text-field': ['get', 'nom'] as ExpressionSpecification, 'text-font': [police(fonte)], 'text-size': taille,
          'text-anchor': 'top' as const, 'text-offset': [0, 0.7] as [number, number], 'text-optional': true, 'text-max-width': 8,
          'symbol-sort-key': ['get', 'rg'] as ExpressionSpecification,
        },
        paint: {
          'text-color': ['match', ['get', 'f'], 'manger', P.lieux.manger, 'commerce', P.lieux.commerce, 'culte', P.lieux.culte, 'sante', P.lieux.sante,
            'ecole', P.lieux.ecole, 'argent', P.lieux.argent, 'hotel', P.lieux.hotel, 'loisirs', P.lieux.loisirs, 'transport', P.lieux.transport,
            'bureau', P.lieux.bureau, P.texte] as ExpressionSpecification,
          'text-halo-color': P.halo, 'text-halo-width': 1.3, 'icon-opacity': 0.9,
        },
      })) : []),
      // Sous-quartiers, cités, lotissements (Cité Angré Star 8, Les Jardins de la Riviéra…).
      {
        id: 'sous-quartiers', type: 'symbol', source: 'osm', 'source-layer': 'place', minzoom: 13.5,
        filter: classe('neighbourhood', 'hamlet', 'isolated_dwelling'),
        layout: { 'text-field': nom, 'text-font': [police('Noto Sans Bold')], 'text-size': ['interpolate', ['linear'], ['zoom'], 13.5, 10.5, 16, 12.5], 'text-max-width': 8 },
        paint: { 'text-color': P.texte, 'text-halo-color': P.halo, 'text-halo-width': 1.5, 'text-opacity': 0.92 },
      },
      ...(cfg.quartiersUsage ? [{
        id: 'quartiers-usage', type: 'symbol' as const, source: 'usage', minzoom: 12.5,
        layout: {
          'text-field': ['get', 'nom'] as ExpressionSpecification, 'text-font': [police('Noto Sans Bold')], 'text-transform': 'uppercase' as const, 'text-letter-spacing': 0.12,
          'text-size': ['interpolate', ['linear'], ['zoom'], 12.5, 10, 15, 12.5] as ExpressionSpecification, 'text-max-width': 9,
        },
        paint: { 'text-color': P.texte, 'text-halo-color': P.halo, 'text-halo-width': 1.6 },
      }] : []),
      {
        id: 'quartiers', type: 'symbol', source: 'osm', 'source-layer': 'place',
        filter: classe('suburb', 'quarter', 'village', 'town'),
        layout: {
          'text-field': nom, 'text-font': [police('Noto Sans Bold')], 'text-transform': 'uppercase', 'text-letter-spacing': 0.16,
          'text-size': ['interpolate', ['linear'], ['zoom'], 11, 10, 15, 13.5], 'text-max-width': 9,
        },
        paint: { 'text-color': P.texteFort, 'text-halo-color': P.halo, 'text-halo-width': 1.6, 'text-opacity': 0.85 },
      },
      {
        id: 'villes', type: 'symbol', source: 'osm', 'source-layer': 'place', filter: classe('city'),
        layout: { 'text-field': nom, 'text-font': [police('Noto Sans Bold')], 'text-size': ['interpolate', ['linear'], ['zoom'], 6, 12, 12, 18] },
        paint: { 'text-color': P.texteFort, 'text-halo-color': P.halo, 'text-halo-width': 1.6 },
      },
      {
        id: 'aeroports', type: 'symbol', source: 'osm', 'source-layer': 'aerodrome_label',
        layout: { 'text-field': nom, 'text-font': [police('Noto Sans Regular')], 'text-size': 11, 'text-max-width': 8 },
        paint: { 'text-color': P.texte, 'text-halo-color': P.halo, 'text-halo-width': 1.4 },
      },
    ] as StyleSpecification['layers'],
  };
}

/**
 * REPLI : l'imagerie satellite ne répond pas (réseau faible, serveur bloqué) — la carte garde
 * ses tracés, repères et feux, et redevient le fond vectoriel sombre : satellite et relief
 * cachés, remplissages vectoriels visibles, fond et eau aux tons du dessin sombre.
 */
export function replierVectoriel(m: { getLayer(id: string): unknown; setLayoutProperty(id: string, p: string, v: unknown): unknown; setPaintProperty(id: string, p: string, v: unknown): unknown; setTerrain(t: null): unknown }): void {
  for (const id of ['satellite', 'relief']) if (m.getLayer(id)) m.setLayoutProperty(id, 'visibility', 'none');
  for (const id of ['residentiel', 'parcs', 'vegetation']) if (m.getLayer(id)) m.setLayoutProperty(id, 'visibility', 'visible');
  try { m.setTerrain(null); } catch { /* pas de relief */ }
  if (m.getLayer('fond')) m.setPaintProperty('fond', 'background-color', SOMBRE.fond);
  if (m.getLayer('eau')) m.setPaintProperty('eau', 'fill-color', SOMBRE.eau);
  if (m.getLayer('cours-eau')) m.setPaintProperty('cours-eau', 'line-color', SOMBRE.eau);
  if (m.getLayer('batiments')) m.setPaintProperty('batiments', 'fill-extrusion-opacity', 0.85);
}
