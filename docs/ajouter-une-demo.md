# Ajouter une démo

## 1. Créer le dossier

Copiez `demos/00-modele/` et renommez la copie avec un numéro et un nom court, **sans accents ni espaces** :

```
demos/02-sans-marqueur/
```

Le numéro fixe l'ordre d'affichage et sert de référence en classe (« ouvrez la démo 02 »).

## 2. Écrire la démo

- La page principale s'appelle `index.html`. Une feuille à imprimer éventuelle s'appelle `carte.html` ou un autre nom de votre choix.
- Les chemins vers les ressources partagées partent toujours de `../../` :
  - bibliothèques : `../../lib/<bibliothèque>/<version>/…`
  - code commun : `../../commun/js/…`, `../../commun/css/…`, `../../commun/img/…`
- Gardez le lien `← Toutes les démos` (`href="../../"`).
- Ajoutez un `README.md` dans le dossier : objectif, mode d'emploi en classe, dépannage.

## 3. L'inscrire dans le catalogue

Ajoutez une entrée dans `demos.json`, ou modifiez celle qui est marquée `"a-venir"` :

```json
{
  "id": "02-sans-marqueur",
  "titre": "Modèle 3D sur la table",
  "famille": "RA sans marqueur (SLAM)",
  "description": "Une phrase qui dit ce que l'app va faire.",
  "notions": ["SLAM", "repère local"],
  "page": "index.html",
  "feuille": "carte.html",
  "statut": "pret"
}
```

- `id` doit être identique au nom du dossier.
- `feuille` est facultatif : un bouton « Feuille » s'affiche seulement s'il est présent.
- `variantes` est facultatif : la même démo ouverte avec des paramètres d'adresse. Chaque variante ajoute
  un bouton « 📱 » et un bouton « QR » sur la carte de la démo :
  `"variantes": [{ "nom": "Mont Orford", "parametres": "?jeu=orford" }]`.
- `statut` vaut `"pret"` (la carte est cliquable) ou `"a-venir"` (la carte est grisée).

## 4. Ajouter une bibliothèque

Placez-la dans `lib/<nom>/<version>/` avec son fichier `LICENSE`, puis ajoutez une ligne au tableau
« Bibliothèques » du README principal. On garde une copie locale plutôt qu'un lien vers un CDN :
les démos marchent même si le réseau de la salle filtre les CDN, et une nouvelle version ne casse rien.

## 5. Tester

- **En local :** à la racine du dépôt, lancez `python -m http.server 8000`, puis ouvrez `http://localhost:8000`.
  La caméra fonctionne sur `localhost` sans HTTPS.
- **Sur téléphone :** poussez sur GitHub, attendez la mise à jour de Pages (environ 1 minute), puis scannez le QR depuis la page d'accueil.
