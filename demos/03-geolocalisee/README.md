# 03 · Repères autour de la salle (RA géolocalisée)

Des étiquettes sont placées dans l'image de la caméra à partir de la **position GPS** et du **cap de la boussole**.
Aucune bibliothèque : tout le calcul est dans `index.html`, pour pouvoir le montrer aux étudiants.

1. **Distance** du téléphone à chaque repère (formule de haversine).
2. **Azimut** du téléphone vers chaque repère.
3. **Écart** entre cet azimut et le cap de la boussole → position horizontale de l'étiquette à l'écran
   (champ de vision de la caméra d'environ 50° en portrait).

## Les trois groupes de repères

| Groupe | Ce que c'est | Ce que ça montre |
|---|---|---|
| **À 50 m** (bleu) | Nord, Est, Sud et Ouest, à 50 m de la **première** position reçue | L'erreur GPS : immobile, on voit leurs distances changer |
| **Salle** (rouge) | Le point de la salle de cours (`reperes.json`) | En classe, la distance affichée ≈ l'erreur réelle du GPS |
| **Lointains** (brun) | Mont Orford, Magog, Mont Mégantic, Montréal, Québec, Pôle Nord | À plusieurs km, l'erreur GPS ne compte plus : seule la boussole décale l'étiquette |

Le **radar** (en bas à gauche, nord en haut, rayon de 100 m) montre le cercle de précision GPS, le cône de vision
et les repères. Les repères hors champ apparaissent sous forme de flèches au bord de l'écran.

## En classe

- Tenez le téléphone **droit, en mode portrait** (verrouillez la rotation), et tournez sur vous-même.
- Sur iPhone, le bouton **Démarrer** déclenche la demande d'autorisation de l'orientation : c'est obligatoire.
- Le GPS est faible à l'intérieur. Près d'une fenêtre ou à l'entrée du pavillon, c'est beaucoup mieux, et c'est une observation intéressante.
- **Mode simulation** (bouton sur l'écran d'accueil, ou `index.html?simulation`) : la position « flotte » autour de la salle
  et le cap se règle au curseur. Idéal sur un ordinateur ou au projecteur pour expliquer avant de passer aux téléphones.

## Modifier les repères

Éditez `reperes.json` : la position de la salle, la distance des repères proches et la liste des lieux lointains (`nom`, `lat`, `lon`).
Vérifiez les coordonnées des lieux lointains : elles sont approximatives (quelques centaines de mètres), ce qui ne change rien à plusieurs kilomètres.

## Limites connues

- Le champ de vision de 50° est une approximation : selon le téléphone, les étiquettes peuvent être un peu décalées vers les bords.
- Le cap vient de la boussole magnétique (déclinaison magnétique d’environ 14 à 15° Ouest à Sherbrooke, corrigée ou non selon le téléphone).
- Sur Android, la boussole doit parfois être étalonnée : il faut faire un « 8 » avec le téléphone.
