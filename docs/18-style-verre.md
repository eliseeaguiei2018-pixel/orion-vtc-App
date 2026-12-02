# 18 · Style Verre v2 (« Dark Spatial Mobility »)

Le Style Verre est le dessin par défaut des quatre interfaces depuis la 2.8 : fond satellite
réel, verre fumé olive, typographie fine, télémétrie réelle. Ce document dit où vivent les
jetons, ce que chaque composant montre comme donnée, et ce qu'il faut savoir avant de
mettre en production (licence de l'imagerie, consommation de données).

## Jetons

- `frontend/src/verre/tokens.css` : variables `--dsm-*` (surfaces, verre, bordures, texte,
  accents, polices, rayons). Chargées par l'app cliente, ORION Pro, la console et le tableau
  de bord.
- `frontend/src/verre/tokens.ts` : les mêmes valeurs pour le code (`DSM`) et le style Google
  « Plan sombre » (`GOOGLE_PLAN_SOMBRE`) que le bouton globe applique dans l'APK.
- `verre.css` (apps) et `verre-console.css` (console, tableau de bord) consomment ces jetons ;
  les anciens noms (`--verre`, `--a-*`, `--tb-*`) y sont mappés.

Valeurs clés : canvas `#0B0C0E`, surface `#141517`, verre olive `rgba(28,38,30,0.68)` +
`blur(24px) saturate(150%)`, pilule `rgba(20,24,22,0.60)`, bordure `rgba(255,255,255,0.08)`,
éco `#2ECC71`, alerte `#E5484D`, cuivre `#C97A4B`. Corps et titres en Inter (variable,
embarquée dans l'app), titres en graisse 300, chiffres tabulaires.

Le Style Verre est un dessin sombre : quand il est choisi, le thème résolu est toujours
`dark` (voir `theme.tsx`), le réglage Clair / Sombre / Système ne s'applique qu'aux dessins
Apple et Orion.

## Composants (`frontend/src/components/verre/`, `verreUi.tsx`, `PodVehicule.tsx`)

| Composant | Ce qu'il montre | Source |
|---|---|---|
| `PodVehicule` | plan filaire du véhicule ORION, immatriculation copiable, état, GPS/réseau/batterie, mini-carte, ligne de temps | flotte du tableau de bord (`GET /admin/dashboard`) |
| GPS / réseau / batterie | précision GPS en mètres, réseau annoncé par le téléphone, batterie du téléphone | télémétrie envoyée par ORION Pro avec chaque position (`POST /drivers/:id/location`, champ `telemetrie`) |
| « Aucun signal · n min » | dernier signe de vie du chauffeur | `vuLe` de la flotte |
| `MiniCarte` | imagerie satellite réelle autour du véhicule, tracé, repère | tuiles satellite (mêmes que la grande carte) ; trame neutre en économie de données |
| `LigneTemps` | période en service (bande grise), courses (barres blanches), livraisons (cuivre) | `enServiceDepuis`, `coursesDuJour` de la flotte |
| `PointRencontre` (suivi client) | photo de la rue du rendez-vous (Street View) pendant l'approche, carte du trajet ensuite | `GET /rides/:id/point-de-rencontre.jpg`, `GET /rides/:id/carte.jpg` (clé Google côté serveur) ; satellite du secteur à défaut |
| `CarteCamera` / `Reconstitution` | **reconstitution** 3D d'un accident (dossier SOS de la console) | déclaration SOS ; ce n'est pas une vidéo |
| « Temps d'approche par commune » | médiane du jour, attribution → arrivée au rendez-vous | `approcheParCommune` (`GET /admin/dashboard`), calculé des événements `driver_confirmed`/`accepted` et `arrived` |

Rien n'est inventé : une donnée que l'appareil ou le serveur n'a pas n'est pas affichée.

## Carte

- Fond vectoriel OpenFreeMap + imagerie satellite + relief (`terrarium`) + bâtiments en
  volume, dans `styleCarte.ts`. Les étiquettes et lieux n'apparaissent qu'en zoomant de près.
- **Repli** : si l'imagerie satellite ne répond pas (3 erreurs de tuiles, ou 9 s sans tuile
  satellite alors que les tuiles vectorielles arrivent), `replierVectoriel()` cache satellite et
  relief et rend visibles les remplissages vectoriels : la carte reste entière, avec ses tracés.
- **Économie de données** (`economieDonnees.ts`) : réglage dans Compte → Apparence (app
  cliente) et Profil (ORION Pro), automatique quand le téléphone annonce `saveData` ou un
  réseau 2G/3G. La carte est alors le fond vectoriel sombre, sans satellite, relief ni
  bâtiments en volume, et les mini-cartes gardent leur trame neutre.
- Dans l'APK cliente, la carte est Google Maps (satellite incliné). Le bouton globe alterne
  satellite incliné → satellite à plat → plan sombre Google (`GOOGLE_PLAN_SOMBRE`).

### Licence de l'imagerie satellite

Par défaut la source est **Esri World Imagery** (`server.arcgisonline.com`), avec son
attribution. Pour un usage de production dans une application commerciale, Esri exige un
compte **ArcGIS Location Platform** (clé d'API, palier gratuit puis facturation) ; les tuiles
publiques sans clé conviennent au développement et aux démonstrations. La source se change
sans toucher au code, à la construction :

```
VITE_SATELLITE_TILES_URL=https://…/{z}/{x}/{y}?token=…
VITE_SATELLITE_ATTRIBUTION="Imagerie © …"
```

(`{y}` et `{x}` sont inversés chez Esri, d'où l'ordre `{z}/{y}/{x}` de l'URL par défaut.)
Les cartes Google de l'APK sont couvertes par la clé Google Maps du projet.

### Consommation de données

Mesure faite en navigateur (Playwright, écran 393×852, zoom 13 à 15, Abidjan) :

| Session | Octets reçus (tuiles) |
|---|---|
| Accueil + commande + suivi, satellite + relief | voir `docs/mesures/verre-donnees.md` |
| Même parcours, économie de données | idem |

Le mode économie est recommandé par défaut sur forfait prépayé.

## Vérifications

- `cd frontend && npm test` : fonctions pures (ton du trafic, commune la plus proche, famille
  de véhicule, durées, médiane, fraction du jour).
- `cd frontend && npx tsc --noEmit && npm run check:langues`.
- `cd backend && npm test` (500 tests).
- Captures : `scratchpad/refonte-apple/captures.cjs` (client, `LANGUE=ar` pour l'arabe),
  `pro.cjs` (ORION Pro), `verre-captures/console.cjs`, `verre-captures/tableau.cjs`.
