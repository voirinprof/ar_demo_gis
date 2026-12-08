# 01 · Carte augmentée (RA avec marqueur)

Une carte topographique imprimée devient un **bloc-diagramme 3D** quand on la vise avec un téléphone.

| Fichier | Rôle |
|---|---|
| `index.html` | Page de RA : caméra, relief 3D, boutons d'exagération verticale et de couche, questions d'observation |
| `carte.html` | Feuille à imprimer : carte, échelle, nord, marqueur Hiro et code QR vers `index.html` |

Code partagé utilisé : `commun/js/terrain.js` (MNT et rendu cartographique), `commun/css/interface-ra.css`, `commun/img/hiro.png`.

## En classe

1. Ouvrez `carte.html` et **imprimez à 100 %** (sans « Ajuster à la page »), ou affichez-la sur un écran d'ordinateur.
2. Les étudiants scannent le code QR, autorisent la caméra et visent le **marqueur** (carré noir sous la carte).
3. Boutons : exagération ×1 (réel), ×2, ×5, ×10 ; couche relief, courbes ou ombrage. Le bouton **?** affiche les questions.

## Choisir le terrain

Le paramètre fonctionne pour les deux pages, et le code QR de la feuille le reprend automatiquement.

| Adresse | Terrain |
|---|---|
| `carte.html` | Terrain synthétique (aucune donnée externe) |
| `carte.html?lieu=orford` | Mont Orford (élévation réelle) |
| `carte.html?lieu=mont-royal` | Mont Royal (élévation réelle) |
| `carte.html?lat=45.38&lon=-71.93&z=13&nom=Sherbrooke` | N'importe quel lieu (`z=13` ≈ 10 km, `z=14` ≈ 5 km) |

Le relief réel vient des tuiles d'élévation ouvertes **Terrarium** (AWS Open Data), lues par le navigateur.

## Géométrie de la feuille

Le relief est calé sur la carte imprimée grâce à trois constantes, qui doivent être identiques dans
`index.html` et dans le CSS de `carte.html` : `CARTE_MM = 150`, `MARQUEUR_MM = 45`, `ECART_MM = 12`.
Dans AR.js, 1 unité = la taille du marqueur ; la carte est placée au-dessus du marqueur (direction −Z).

## Dépannage

- **Pas de caméra :** l'adresse doit être en `https://` ; sur iPhone, utilisez Safari.
- **Marqueur non détecté :** il faut un bon éclairage, pas de reflet, le marqueur entier dans l'image et une distance de 25 à 60 cm.
- **Le relief déborde de la carte :** la feuille a été réduite à l'impression. Réimprimez à 100 %.
