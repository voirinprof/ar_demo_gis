# Démos XR en géomatique

Des démonstrations de **réalité augmentée** et de **réalité virtuelle** appliquées à la géomatique, à ouvrir
**dans le navigateur d'un téléphone**, sans app à installer, avec des bibliothèques **open source**.

## Les démos

| # | Démo | Famille | État |
|---|---|---|---|
| 01 | [Carte augmentée](demos/01-marqueur-carte-augmentee/) | RA avec marqueur | ✅ Prête |
| 02 | [Maquette sur la table](demos/02-sans-marqueur/) | RA sans marqueur (SLAM) | ✅ Prête |
| 03 | [Repères autour de la salle](demos/03-geolocalisee/) | RA géolocalisée | ✅ Prête |
| 04 | [Panorama calculé](demos/04-panorama-calcule/) | RV légère (3DoF) | ✅ Prête |


## Structure du dépôt

```
ar_demo_gis/
├── index.html              page d'accueil (liste des démos + codes QR)
├── demos.json              catalogue des démos : c'est lui qu'on modifie pour en ajouter une
├── README.md
├── .nojekyll               GitHub Pages sert les fichiers tels quels
│
├── demos/                  une démo = un dossier numéroté
│   ├── 00-modele/          gabarit à copier (absent de la page d'accueil)
│   ├── 01-marqueur-carte-augmentee/
│   │   ├── index.html      page de RA
│   │   ├── carte.html      feuille à imprimer
│   │   └── README.md
│   ├── 02-sans-marqueur/
│   │   ├── index.html      maquette 3D posée sur la table (model-viewer)
│   │   ├── modeles/        un dossier par jeu de modèles : exemple/ (terrain synthétique), orford/…
│   │   └── README.md
│   ├── 03-geolocalisee/
│   │   ├── index.html      page de RA géolocalisée (sans bibliothèque : calculs visibles dans le code)
│   │   ├── reperes.json    position de la salle et lieux lointains
│   │   └── README.md
│   └── 04-panorama-calcule/
│       ├── index.html      panorama 3DoF calculé : relief, bâtiments, étiquettes (three.js)
│       ├── donnees.js      lecture des tuiles Terrarium et de l'archive PMTiles d'Overture, géodésie
│       ├── config.json     édition Overture (à mettre à jour chaque mois), points de vue, étiquettes
│       ├── diagnostic.html vérifie les sources de données (CORS, édition, champs)
│       └── README.md
│
├── commun/                 code et ressources partagés entre les démos
│   ├── css/interface-ra.css   interface superposée à la caméra (statut, boutons, aide)
│   ├── js/terrain.js          MNT (synthétique ou tuiles Terrarium) et rendu cartographique
│   └── img/hiro.png           marqueur Hiro à imprimer
│
├── lib/                    bibliothèques tierces, copiées localement et rangées par version
│   ├── aframe/1.3.0/
│   ├── arjs/3.4.8/            (+ data/ : motif du marqueur, paramètres de caméra)
│   ├── model-viewer/4.4.0/
│   ├── pbf/5.2.1/
│   ├── pmtiles/4.5.0/
│   ├── point-geometry/1.1.0/
│   ├── qrcode-generator/2.0.4/
│   ├── three/0.187.0/          (three.module.js + three.core.js)
│   └── vector-tile/3.0.0/
│
├── outils/
│   ├── generer-maquette/      scripts qui recréent les .glb d'exemple de la démo 02
│   └── preparer-modele-qgis/  préparer un export Qgis2threejs (ex. mont Orford) pour la démo 02
│
└── docs/
    └── ajouter-une-demo.md
```

**Conventions**
- Les dossiers de démos s'écrivent `NN-nom-court`, sans accents ni espaces.
- Les démos ne référencent que `../../commun/` et `../../lib/`, jamais une autre démo.
- Les bibliothèques sont copiées localement (pas de CDN) et rangées par version.
- Tout le contenu destiné aux étudiants est en français.

## Publier sur GitHub Pages

1. Créez un dépôt public, par exemple `ar_demo_gis`, et déposez-y le contenu de ce dossier.
   Sans ligne de commande : *Add file > Upload files*, glissez tous les fichiers et dossiers, puis *Commit*.
2. *Settings > Pages* : *Deploy from a branch*, branche `main`, dossier `/ (root)`.
3. Le site est en ligne à `https://<compte>.github.io/ar_demo_gis/`.

L'HTTPS, obligatoire pour la caméra, est fourni par GitHub Pages.

## Tester en local

```bash
python -m http.server 8000
# puis ouvrir http://localhost:8000
```

La page d'accueil ne fonctionne pas en double-cliquant sur `index.html`, parce que le navigateur bloque la lecture de `demos.json`
depuis un fichier local.

## Ajouter une démo

Voir [docs/ajouter-une-demo.md](docs/ajouter-une-demo.md).

## Bibliothèques

| Bibliothèque | Version | Licence | Usage |
|---|---|---|---|
| [A-Frame](https://aframe.io) | 1.3.0 | MIT | Scène 3D/XR en HTML |
| [AR.js](https://github.com/AR-js-org/AR.js) | 3.4.8 | MIT | Suivi de marqueur (ARToolKit) |
| [model-viewer](https://modelviewer.dev) | 4.4.0 | Apache 2.0 | RA sans marqueur (WebXR, Scene Viewer, Quick Look) |
| [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) | 2.0.4 | MIT | Codes QR |
| [three.js](https://threejs.org) | 0.187.0 | MIT | Rendu 3D du panorama (démo 04) |
| [PMTiles](https://github.com/protomaps/PMTiles) | 4.5.0 | BSD-3 (inclut fflate, MIT) | Lecture d'archives PMTiles par requêtes HTTP partielles (démo 04) |
| [@mapbox/vector-tile](https://github.com/mapbox/vector-tile-js) | 3.0.0 | BSD-3 | Décodage des tuiles vectorielles MVT (démo 04) |
| [pbf](https://github.com/mapbox/pbf) | 5.2.1 | BSD-3 | Lecture Protocol Buffers, utilisée par vector-tile (démo 04) |
| [@mapbox/point-geometry](https://github.com/mapbox/point-geometry) | 1.1.0 | ISC | Dépendance de vector-tile (démo 04) |

Données : les tuiles d'élévation Terrarium viennent d'AWS Open Data (Mapzen / Linux Foundation, sources SRTM et autres).
Les bâtiments de la démo 04 viennent d'Overture Maps (© OpenStreetMap contributors, Overture Maps Foundation, ODbL),
lus en direct : l'édition est fixée dans `demos/04-panorama-calcule/config.json` et doit être mise à jour
chaque mois (chaque édition est supprimée environ 60 jours après sa sortie).
