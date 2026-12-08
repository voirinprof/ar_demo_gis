"""
Prépare un modèle 3D exporté de QGIS (extension Qgis2threejs, format .glb) pour la démo 02.

- remet le modèle « debout » (axe vertical Y, comme l'attend glTF / model-viewer) et le nord vers -Z ;
- le centre et le pose sur le sol (y = 0) ;
- le met à la taille d'une maquette (40 cm par défaut) ;
- produit une version par exagération verticale (×1, ×2, ×5, ×10) ;
- écrit infos.json (nom, échelle, sommet, nord) pour les étiquettes de la page.

Exemple (depuis la racine du dépôt) :
    python outils/preparer-modele-qgis/preparer_modele.py orford.glb --jeu orford --nom "Mont Orford" \
        --couche relief --cote-terrain-m 6000 --alt-sommet 853

Puis ouvrir : demos/02-sans-marqueur/index.html?jeu=orford
Dépendances : pip install trimesh numpy pillow
"""
import argparse, json, os
import numpy as np
import trimesh

p = argparse.ArgumentParser(description="Prépare un export Qgis2threejs (.glb) pour la démo 02")
p.add_argument("entree", help="fichier .glb exporté de Qgis2threejs (exagération verticale ×1 de préférence)")
p.add_argument("--jeu", required=True, help="nom court du jeu de modèles, sans accents ni espaces (ex. orford)")
p.add_argument("--nom", required=True, help="nom affiché (ex. \"Mont Orford\")")
p.add_argument("--couche", default="relief", help="nom de cette couche/texture : relief, ortho, courbes… (défaut : relief)")
p.add_argument("--cote", type=float, default=0.40, help="côté de la maquette en mètres (défaut : 0.40)")
p.add_argument("--cote-terrain-m", type=float, help="côté réel du terrain en mètres (pour afficher l'échelle)")
p.add_argument("--alt-sommet", type=float, help="altitude réelle du sommet en mètres (pour l'étiquette)")
p.add_argument("--exag-export", type=float, default=1.0, help="exagération utilisée dans Qgis2threejs (défaut : 1)")
p.add_argument("--exagerations", type=float, nargs="+", default=[1, 2, 5, 10], help="exagérations à produire")
p.add_argument("--haut", choices=["auto", "y", "z"], default="auto", help="axe vertical du fichier (défaut : détection)")
p.add_argument("--sortie", default="demos/02-sans-marqueur/modeles", help="dossier des jeux de modèles")
a = p.parse_args()

# 1. Lecture : toutes les géométries, transformations appliquées, matériaux et textures conservés
scene = trimesh.load(a.entree, force="scene")
maillages = [m for m in scene.dump(concatenate=False) if isinstance(m, trimesh.Trimesh) and len(m.faces)]
if not maillages:
    raise SystemExit("Aucun maillage trouvé dans " + a.entree)
# Matériau « carte » : mat et non métallique (sinon glTF considère la surface comme métallique et la carte paraît grise)
for m in maillages:
    mat = getattr(m.visual, "material", None)
    if mat is not None and hasattr(mat, "metallicFactor"):
        mat.metallicFactor, mat.roughnessFactor, mat.doubleSided = 0.0, 1.0, True
tous = np.vstack([m.vertices for m in maillages])
etendue = tous.max(0) - tous.min(0)

# 2. Axe vertical : pour un terrain, c'est l'axe de plus petite étendue
haut = a.haut if a.haut != "auto" else ("z" if etendue[2] < etendue[1] else "y")
if haut == "z":  # Z vers le haut (repère de Qgis2threejs : x = est, y = nord, z = haut) → Y vers le haut, nord vers -Z
    R = trimesh.transformations.rotation_matrix(-np.pi / 2, [1, 0, 0])
    for m in maillages:
        m.apply_transform(R)
tous = np.vstack([m.vertices for m in maillages])
mn, mx = tous.min(0), tous.max(0)

# 3. Centrage, pose au sol, mise à l'échelle de la maquette
s = a.cote / max(mx[0] - mn[0], mx[2] - mn[2])
T = np.eye(4); T[:3, 3] = [-(mn[0] + mx[0]) / 2, -mn[1], -(mn[2] + mx[2]) / 2]
S = np.diag([s, s / a.exag_export, s, 1.0])   # on ramène la verticale à ×1
for m in maillages:
    m.apply_transform(S @ T)
tous = np.vstack([m.vertices for m in maillages])
i_sommet = int(tous[:, 1].argmax())
sommet = tous[i_sommet]
cote_x, cote_z = np.ptp(tous[:, 0]), np.ptp(tous[:, 2])
print(f"Axe vertical du fichier : {haut.upper()} · maquette {cote_x*100:.1f} × {cote_z*100:.1f} cm · "
      f"relief à ×1 : {tous[:, 1].max()*100:.2f} cm")

# 4. Une version par exagération
dossier = os.path.join(a.sortie, a.jeu)
os.makedirs(dossier, exist_ok=True)
for e in a.exagerations:
    sc = trimesh.Scene()
    for k, m in enumerate(maillages):
        c = m.copy()
        c.apply_transform(np.diag([1.0, e, 1.0, 1.0]))
        sc.add_geometry(c, node_name=f"maillage_{k}")
    nom = f"{a.couche}_x{e:g}.glb"
    sc.export(os.path.join(dossier, nom))
    print(f"  {nom} : {os.path.getsize(os.path.join(dossier, nom)) / 1e3:.0f} Ko, hauteur {tous[:, 1].max() * e * 100:.1f} cm")

# 5. infos.json (fusionné avec l'existant : plusieurs couches possibles pour un même jeu)
chemin = os.path.join(dossier, "infos.json")
infos = json.load(open(chemin, encoding="utf-8")) if os.path.exists(chemin) else {}
couches = infos.get("couches", [])
if a.couche not in couches:
    couches.append(a.couche)
infos.update({
    "nom": a.nom,
    "cote_maquette_m": round(max(cote_x, cote_z), 4),
    "exagerations": sorted(set(infos.get("exagerations", [])) | {int(e) if e == int(e) else e for e in a.exagerations}),
    "couches": couches,
    "sommet": {"x": round(float(sommet[0]), 4), "z": round(float(sommet[2]), 4),
               "y_base": 0, "y_par_exag": round(float(sommet[1]), 5)},
    "nord": {"x": 0, "y": 0.01, "z": round(float(-cote_z / 2 - 0.01), 4)},
})
if a.cote_terrain_m:
    infos["cote_m"] = a.cote_terrain_m
    infos["echelle"] = round(a.cote_terrain_m / max(cote_x, cote_z))
if a.alt_sommet:
    infos["alt_sommet"] = a.alt_sommet
json.dump(infos, open(chemin, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
print(f"\nJeu « {a.jeu} » prêt dans {dossier}/")
print(f"Ouvrir : demos/02-sans-marqueur/index.html?jeu={a.jeu}")
