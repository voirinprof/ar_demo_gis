# Intégrer un modèle 3D fait dans QGIS à la démo 02

Exemple : une maquette du **mont Orford**. Le résultat s'ouvre avec `demos/02-sans-marqueur/index.html?jeu=orford`.

## 1. Préparer le MNT dans QGIS

1. **Données :** un MNT du secteur, par exemple les MNT LiDAR du Québec (Données Québec / Forêt ouverte)
   ou le HRDEM de RNCan (CanElevation). Une résolution de 5 à 10 m suffit largement pour une maquette de 40 cm.
2. **Projection métrique :** Qgis2threejs a besoin d'un SCR projeté. Mettez le projet en MTM zone 8 (EPSG:32188),
   car le mont Orford est à l'ouest de 72° O, ou en UTM 18N (NAD83 CSRS, EPSG:2959).
3. **Découper un carré** centré sur le sommet (environ 45,312 N, 72,240 O), par exemple **6 × 6 km** :
   *Raster > Extraction > Découper un raster selon une emprise*. La maquette sera carrée, donc l'emprise doit l'être aussi.
4. **Symbologie :** pseudo-couleur hypsométrique et ombrage en mode *Multiplier*, ou une orthophoto.
   C'est cette image qui sera « drapée » sur le relief.
5. *Zoomer sur la couche* découpée : Qgis2threejs exporte l'emprise de la carte affichée.
6. Notez l'**altitude maximale** du MNT découpé (*Propriétés > Information*) : elle servira à l'étiquette du sommet.

## 2. Exporter avec Qgis2threejs

*Extensions > Installer/Gérer* : **Qgis2threejs**. Puis *Internet > Qgis2threejs Exporter*.
Les libellés ci-dessous sont ceux de l'extension (en anglais) et peuvent varier légèrement selon la version.

- *Scene > Scene Settings* : **Vertical exaggeration = 1**. Le script produit lui-même les versions ×2, ×5 et ×10.
- Propriétés de la couche MNT :
  - *Material* : **Map canvas image** (l'image de la symbologie), avec une largeur de texture de 1024 ou 2048 px ;
  - *Resampling level* : moyen. C'est inutile et lourd de garder la pleine résolution du LiDAR ;
  - **Sides** (côtés) cochés pour obtenir un bloc-diagramme.
- Désactivez les autres couches.
- *File > Save Scene As > glTF (.glb)*, par exemple `orford_relief.glb`.

Pour une deuxième texture (orthophoto, courbes…), changez la symbologie dans QGIS et réexportez :
`orford_ortho.glb`, etc.

## 3. Préparer le modèle pour la démo

Depuis la racine du dépôt (`pip install trimesh numpy pillow`) :

```bash
python outils/preparer-modele-qgis/preparer_modele.py orford_relief.glb \
    --jeu orford --nom "Mont Orford" --couche relief \
    --cote-terrain-m 6000 --alt-sommet 853
```

Remplacez 853 par l'altitude maximale notée à l'étape 1.6. Pour ajouter une texture au même jeu :

```bash
python outils/preparer-modele-qgis/preparer_modele.py orford_ortho.glb --jeu orford --nom "Mont Orford" --couche ortho
```

Le script :
- détecte l'axe vertical (Qgis2threejs exporte avec Z vers le haut, glTF attend Y) et place le nord vers le fond ;
- centre le modèle, le pose au sol et le ramène à une maquette de **40 cm** (`--cote` pour changer) ;
- produit `relief_x1.glb`, `relief_x2.glb`, `relief_x5.glb` et `relief_x10.glb` dans `demos/02-sans-marqueur/modeles/orford/` ;
- impose un matériau mat et non métallique : sinon, glTF considère la surface comme métallique et la carte paraît grise ;
- écrit `infos.json` : nom, échelle (1:15 000 pour 6 km sur 40 cm), position du sommet et du nord.
  La page ne montre que les boutons d'exagération et de couche disponibles dans le jeu.

Si l'export a été fait avec une autre exagération dans Qgis2threejs, indiquez-la avec `--exag-export 2` :
le script la ramène à ×1.

## 4. Vérifier et publier

1. En local : `python -m http.server 8000`, puis `http://localhost:8000/demos/02-sans-marqueur/index.html?jeu=orford`.
   Le sommet doit avoir son étiquette, et l'étiquette « N » doit être au fond de la maquette.
2. Poussez le dossier `modeles/orford/` sur GitHub.
3. Pour qu'il apparaisse sur la page d'accueil, ajoutez une entrée dans `demos.json` avec `"page": "index.html?jeu=orford"`
   (même `id` que la démo 02).

**Taille des fichiers :** chaque exagération est un fichier complet. Avec une texture de 2048 px, comptez de 2 à 5 Mo
par fichier. Restez sous 25 Mo par fichier pour le dépôt par l'interface web de GitHub, et pensez au téléchargement
sur les téléphones des étudiants.
