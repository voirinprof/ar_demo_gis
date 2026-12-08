# 04 · Panorama calculé

Un **panorama 360° calculé à partir des données** : on est placé à hauteur d'yeux en un point et on regarde
autour de soi (3DoF : la tête tourne, le corps ne se déplace pas). On voit :

- le **relief** (MNT) du proche jusqu'à l'horizon lointain (90 km) ;
- les **bâtiments extrudés** à moins de 1,5 km, colorés selon que leur hauteur est **mesurée** ou **estimée** ;
- des **étiquettes** de lieux (nom, distance, azimut) qui indiquent si le lieu est **visible ou masqué** par le relief.

**Message :** ce que la donnée sait (relief, volumes) et ce qu'elle ignore (arbres, textures, détails),
visibilité (*viewshed*), courbure de la Terre, hauteurs mesurées contre hauteurs estimées.

## Fichiers

| Fichier | Rôle |
|---|---|
| `index.html` | la démo (three.js) |
| `donnees.js` | lecture des sources (Terrarium, PMTiles d'Overture) et calculs géodésiques, partagés avec le diagnostic |
| `config.json` | édition d'Overture, rayons et niveaux de détail, points de vue, étiquettes |
| `diagnostic.html` | page de vérification des sources (CORS, édition, champs) |

Aucune donnée n'est stockée dans le dépôt : tout est téléchargé en direct par le navigateur.

## Mode d'emploi

### En classe
1. Ouvrez la démo sur le téléphone (code QR de la page d'accueil), touchez **▶ Démarrer** et acceptez l'accès
   à l'orientation. Tenez le téléphone droit et tournez sur vous-même : la scène est orientée sur le **nord réel**
   grâce à la boussole.
2. Au projecteur, touchez plutôt **🖱 Sans capteurs** et glissez à la souris. La molette (ou un pincement) zoome,
   ce qui aide à repérer les sommets lointains.
3. Posez les questions du panneau **?**.

### À la maison
Le bouton **📍 Ma position** calcule le panorama autour de l'étudiant. Un avis s'affiche d'abord :
la position ne sert qu'à télécharger les données du secteur auprès de services ouverts (AWS, Overture) et
n'est enregistrée nulle part par la démo.

### Paramètres d'adresse
| Paramètre | Effet |
|---|---|
| `?lieu=orford` | sommet du mont Orford |
| `?lat=45.40&lon=-71.89&nom=Centre-ville` | n'importe quel point |
| `?az=252&tangage=2` | direction de départ (azimut et inclinaison, en degrés) |
| `?yeux=50` | hauteur des yeux de départ : 1.7, 10 ou 50 |
| `?courbure=0` | démarre sans la courbure |
| `?vue=souris` | saute l'écran de départ (projecteur, tests) |

## Ce que la démo calcule

- **Relief** : tuiles Terrarium (AWS Open Data), `élévation = R × 256 + G + B / 256 − 32768`.
  Deux niveaux de détail : anneau proche en z13 (pixels d'environ 13 m) jusqu'à 7 km, anneau lointain en z10
  (environ 110 m) jusqu'à 90 km. Le maillage est **polaire** : un anneau par distance, un sommet par azimut.
  Les points sont placés selon leur distance et leur azimut depuis l'observateur (projection azimutale
  équidistante), avec les mêmes formules que la démo 03.
- **Courbure avec réfraction** : abaissement = d² × (1 − k) / (2R), avec k = 0,13 et R = 6 371 000 m.
  Ordre de grandeur : 4 cm à 1 km, 43 m à 25 km, 550 m à 90 km.
- **Bâtiments** : archive PMTiles du thème *buildings* d'Overture Maps, lue par requêtes HTTP partielles
  (pas d'API ni de serveur). Couche `building`, zoom 14. Chaque bâtiment est posé à l'altitude du MNT sous
  son centroïde, puis extrudé. Le bâtiment qui contient le point de vue (la salle de cours) n'est pas dessiné.
- **Hauteur mesurée ou estimée** :
  1. `height` présent : sa provenance est lue dans le champ `sources` (attribut `/properties/height`).
     Si elle vient d'**OpenStreetMap**, la hauteur est **mesurée** (saisie par un contributeur). Sinon,
     elle est **estimée** (par exemple par le modèle d'IA *Microsoft ML Buildings*, à partir d'images).
  2. sinon `num_floors × 3 m` : **estimée** ;
  3. sinon **8 m par défaut** : **estimée**.

  Attention : le champ `@height_source` des tuiles vaut souvent « OpenStreetMap » alors que la hauteur vient
  en réalité de Microsoft. La démo se fie donc à `sources`. Autour de la salle (édition 2026-11-18.0), seuls
  **1 bâtiment sur environ 1 860** a une hauteur saisie dans OSM ; environ 1 600 ont une hauteur estimée par l'IA,
  et le reste a une hauteur par étages ou par défaut.
- **Visible ou masqué** : on suit la ligne de visée vers chaque lieu (grand cercle, pas de 1 % de la distance)
  et on compare l'angle de site de chaque point du relief à celui de la cible, courbure incluse si elle est activée.
  Les bâtiments et les arbres ne sont pas pris en compte. Au-delà de 90 km (Montréal, Québec),
  l'étiquette indique « au-delà du relief chargé ».

## Mettre à jour l'édition d'Overture (chaque mois)

Overture publie une édition par mois, et **chaque édition est supprimée environ 60 jours après sa sortie**
(l'en-tête `x-amz-expiration` de l'archive l'indique ; l'édition `2026-11-18.0` expire le 18 janvier 2027).

1. Ouvrez `diagnostic.html` et lancez les tests : la ligne « Éditions en ligne » donne la plus récente.
   On peut aussi consulter <https://docs.overturemaps.org/release-calendar/>.
2. Remplacez `"edition"` dans `config.json` (attention au suffixe : `2026-11-18.0`, pas `2026-11-18`).
3. Relancez le diagnostic : la couche `building` et les champs `height`, `num_floors`, `min_height` et `sources`
   doivent être présents.

Si on oublie, la démo ne casse pas : quand l'édition configurée est introuvable, elle lit la liste publique du
compartiment S3, prend la plus récente et l'indique dans le statut.

## Si une source ne répond pas

La démo continue avec ce qui fonctionne et l'explique dans le statut :
- bâtiments inaccessibles → « Relief seul : bâtiments indisponibles » ;
- relief inaccessible → bâtiments posés à plat, statut d'avertissement ;
- navigateur trop ancien (sans modules ES ni *import maps*, par exemple iOS antérieur à 16.4) → message explicite.

`diagnostic.html` permet de vérifier chaque source depuis le réseau de la salle.

## Limites connues

- **Ce que le modèle ignore** : arbres, textures, mobilier urbain, bâtiments au-delà de 1,5 km, toits
  (tous plats), parties de bâtiments (`building_part`), ponts.
- Le MNT Terrarium mélange plusieurs sources (SRTM, etc.) ; sa résolution réelle au Québec est d'environ 30 m,
  et les lacs y sont plats.
- À 1,7 m de hauteur d'yeux, un petit relief à quelques dizaines de mètres peut masquer un lieu
  (« masqué, relief à 60 m ») : c'est cohérent avec le MNT, mais le MNT lisse les rues et les talus.
- Boussole : les téléphones donnent le nord **magnétique**. La démo corrige la déclinaison
  (`declinaison_magnetique_deg` dans `config.json` : −14,2° à Sherbrooke, modèle WMM2025). Cette valeur reste
  valable à environ 1° près dans le sud du Québec, mais pas pour une position éloignée. La boussole reste sensible
  aux masses métalliques (ordinateur, structure du bâtiment). Sur Android sans `deviceorientationabsolute`,
  le nord n'est pas garanti (c'est indiqué dans la ligne d'information). La démo 03 ne corrige pas la déclinaison :
  ses étiquettes peuvent donc être décalées d'environ 14° par rapport à celles de la démo 04.
- Budget visé : moins de 300 000 triangles (environ 220 000 pour le relief, 75 000 au maximum pour les bâtiments,
  les plus proches d'abord). Environ 4 Mo de tuiles de relief au total.

## Bibliothèques

three.js 0.187.0 (MIT), pmtiles 4.5.0 (BSD-3, contient fflate, MIT), @mapbox/vector-tile 3.0.0 (BSD-3),
pbf 5.2.1 (BSD-3), @mapbox/point-geometry 1.1.0 (ISC), copiées dans `lib/`.

Données : relief Terrarium (AWS Open Data, Mapzen / Linux Foundation) · bâtiments © OpenStreetMap contributors,
Overture Maps Foundation (ODbL).
