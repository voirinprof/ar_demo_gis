# Générer les maquettes de la démo 02

Ces scripts recréent les fichiers `demos/02-sans-marqueur/modeles/exemple/*.glb` à partir du terrain de `commun/js/terrain.js`.
Ils servent seulement si on modifie le terrain ou le rendu : les étudiants n'en ont pas besoin.

À lancer depuis la **racine du dépôt** :

```bash
python -m http.server 8000 &                              # serveur local
python outils/generer-maquette/1_exporter_mnt.py          # MNT + textures (navigateur sans interface)
python outils/generer-maquette/2_construire_glb.py        # 8 fichiers .glb + infos.json
```

Dépendances : `pip install playwright trimesh pillow numpy`, puis `playwright install chromium`.
