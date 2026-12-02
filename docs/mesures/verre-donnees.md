# Mesure · consommation de données de la carte (Style Verre)

Parcours mesuré en navigateur (Playwright, écran 393×852, Abidjan) : accueil, deux zooms
avant, recherche « Aéroport FHB », choix de la gamme Argent, confirmation, suivi 8 s.
Octets reçus par famille de serveurs (corps des réponses, cache vide au départ).

| Mode | Satellite (Esri) | Vectoriel (OpenFreeMap : tuiles, polices, pictos) | Serveur ORION | Total |
|---|---|---|---|---|
| Verre, satellite + relief | 3,45 Mo | 11,37 Mo | 0,06 Mo | **14,88 Mo** |
| Économie, sans plafond de zoom (première version) | 0 | 12,50 Mo | 0,04 Mo | **12,54 Mo** |
| Économie, tuiles vectorielles plafonnées au zoom 12 | 0 | 10,40 Mo | 0,05 Mo | **10,45 Mo** (−30 %) |

Le relief (`elevation-tiles-prod`) n'est pas compté : ce serveur n'était pas joignable depuis
l'environnement de mesure ; en production il s'ajoute au mode satellite (quelques centaines
de Ko par écran au zoom 13–15).

## Lecture

- Le satellite n'est pas le premier poste : les **tuiles vectorielles** d'OpenFreeMap pèsent
  11 à 12 Mo sur ce parcours (une tuile de quartier au zoom 14 fait 100 à 500 Ko).
- Couper seulement le satellite fait gagner un quart. Le mode économie plafonne donc aussi les
  tuiles vectorielles au zoom 12 : la carte agrandit une tuile au lieu d'en charger jusqu'à 64
  au zoom 15 (moins de détail de rue, mais le tracé, les repères et les feux restent). Gain
  total mesuré : 30 %. Une tuile d'Abidjan au zoom 12 pèse encore 100 à 150 Ko (OpenFreeMap
  livre toutes les couches de la planète) : pour descendre nettement plus bas, il faudrait un
  jeu de tuiles ORION limité à la Côte d'Ivoire et aux couches utiles, servi par le serveur.
- Dans l'APK cliente la carte est Google Maps : ces chiffres ne s'y appliquent pas.

## Refaire la mesure

```
cd scratchpad
MESURE=1 STYLE=verre node refonte-apple/captures.cjs verre-captures/mesure dark 'Zoom avant,Zoom avant,attendre:4000,Où allez-vous,tape:Aéroport,Aéroport FHB,Choisir Argent,Confirmer la course,attendre:8000'
MESURE=1 ECONOMIE=1 STYLE=verre node refonte-apple/captures.cjs verre-captures/mesure-eco dark '…'
```

La ligne `MESURE {…}` du journal donne les octets par famille.
