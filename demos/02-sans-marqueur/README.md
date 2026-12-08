# 02 · Maquette sur la table (RA sans marqueur)

Le téléphone détecte une surface (table, plancher) et y pose une **maquette 3D de terrain de 40 cm**, sans marqueur.
C'est le **même terrain** que la démo 01 : on compare directement « avec marqueur » et « sans marqueur ».

Bibliothèque : [`<model-viewer>`](https://modelviewer.dev) 4.4 (Google, Apache 2.0), copiée dans `lib/model-viewer/4.4.0/`.

## Selon le téléphone

| Téléphone | Ce qui se passe quand on touche « Poser sur la table » |
|---|---|
| **Android** (Chrome, ARCore) | La RA s'ouvre **dans la page** (WebXR) : les boutons et les étiquettes restent visibles |
| **iPhone** (Safari) | La maquette s'ouvre dans **Quick Look**, la visionneuse RA d'Apple : ça fonctionne bien, mais sans nos boutons. On revient à la page pour changer l'exagération |
| Ordinateur, ou téléphone sans RA | Le bouton n'apparaît pas : on manipule la maquette en 3D au doigt ou à la souris |

Safari sur iPhone ne prend pas en charge la RA WebXR : c'est un exemple concret de fragmentation des plateformes.

## Ce que les étudiants manipulent

- **Exagération** ×1 (réel), ×2, ×5, ×10 : à ×1, une maquette de 40 cm représentant 8 km n'a que 3,8 cm de relief.
- **Couche** relief ou courbes de niveau.
- **Étiquettes** : le sommet (altitude) et le nord **de la maquette**. Le nord de la maquette n'a rien à voir avec le vrai nord, puisque le SLAM ne fournit qu'un repère local.
- **📂 Mon modèle** : charger n'importe quel fichier `.glb` du téléphone.

## Les modèles

Un **jeu de modèles** = un dossier dans `modeles/`, choisi avec le paramètre `?jeu=` (par défaut : `exemple`).

```
modeles/
├── exemple/                 terrain synthétique (le même que la démo 01)
│   ├── infos.json           nom, échelle, exagérations, couches, position du sommet et du nord
│   ├── relief_x1.glb … relief_x10.glb
│   └── courbes_x1.glb … courbes_x10.glb
└── orford/                  à créer avec outils/preparer-modele-qgis/
```

Les fichiers s'appellent `<couche>_x<exagération>.glb`. La page n'affiche que les boutons des exagérations et des
couches listées dans `infos.json`. Les exagérations sont des fichiers séparés, et non un réglage dans la page,
pour que **Quick Look et Scene Viewer**, qui lisent le fichier directement, affichent eux aussi la bonne exagération.

## Utiliser un modèle fait dans QGIS (ex. le mont Orford)

Suivez [outils/preparer-modele-qgis/README.md](../../outils/preparer-modele-qgis/README.md) :
export Qgis2threejs en `.glb`, puis un script qui oriente, met à l'échelle et produit les exagérations.
Le résultat s'ouvre avec `index.html?jeu=orford`.

Pour un essai rapide sans rien préparer, le bouton **📂 Mon modèle** charge un `.glb` depuis le téléphone,
mais sans mise à l'échelle : 1 unité du fichier = 1 m en RA. Une autre option est `index.html?modele=chemin/fichier.glb`.

## Dépannage

- **La surface n'est pas détectée :** il faut de la lumière et une surface texturée (bois, nappe, journal). Une table blanche unie échoue souvent : c'est l'observation à faire.
- **Pas de bouton « Poser sur la table » sur Android :** l'appareil n'est pas compatible ARCore, ou il faut installer « Services Google Play pour la RA ».
