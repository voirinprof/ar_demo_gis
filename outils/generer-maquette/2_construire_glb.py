# Étape 2 : construit les maquettes .glb (2 couches × 4 exagérations) de la démo 02. Requiert : pip install trimesh pillow numpy
# Lancer depuis la racine du dépôt.
import json, numpy as np, trimesh, os
from PIL import Image
m=json.load(open("outils/generer-maquette/mnt.json")); n=m["n"]; H=np.array(m["h"],dtype=float).reshape(n,n)
G=100; COTE=0.40; SOCLE=0.008                  # maquette de 40 cm de côté → 1:20 000
ech=COTE/m["coteM"]
def bilin(y,x):
    x=np.clip(x,0,n-1.001); y=np.clip(y,0,n-1.001); c=np.floor(x).astype(int); r=np.floor(y).astype(int); fx=x-c; fy=y-r
    return H[r,c]*(1-fx)*(1-fy)+H[r,c+1]*fx*(1-fy)+H[r+1,c]*(1-fx)*fy+H[r+1,c+1]*fx*fy
rr,cc=np.mgrid[0:G+1,0:G+1]; alt=bilin(rr*(n-1)/G, cc*(n-1)/G)
X=(cc/G-0.5)*COTE; Z=(rr/G-0.5)*COTE           # r=0 : nord → -Z (vers l'arrière de la scène)
out="demos/02-sans-marqueur/modeles/exemple"; os.makedirs(out,exist_ok=True)
for couche in ("relief","courbes"):
    img=Image.open(f"outils/generer-maquette/tex_{couche}.jpg")
    for ex in (1,2,5,10):
        Y=SOCLE+(alt-m["min"])*ech*ex
        V=np.c_[X.ravel(),Y.ravel(),Z.ravel()]
        F=[]
        for r in range(G):
            for c in range(G):
                i=r*(G+1)+c; F+= [[i,i+G+1,i+1],[i+1,i+G+1,i+G+2]]
        UV=np.c_[(cc/G).ravel(), 1-(rr/G).ravel()]
        mat=trimesh.visual.material.PBRMaterial(baseColorTexture=img, metallicFactor=0.0, roughnessFactor=1.0, name="carte")
        terr=trimesh.Trimesh(V,np.array(F),visual=trimesh.visual.TextureVisuals(uv=UV,material=mat),process=False)
        # murs (bloc-diagramme) + fond
        bord=[(0,k) for k in range(G+1)]+[(k,G) for k in range(1,G+1)]+[(G,G-k) for k in range(1,G+1)]+[(G-k,0) for k in range(1,G+1)]
        Vw=[];Fw=[]
        for k,(r,c) in enumerate(bord):
            Vw+= [[X[r,c],Y[r,c],Z[r,c]],[X[r,c],0,Z[r,c]]]
            if k<len(bord)-1: a=2*k; Fw+= [[a,a+2,a+1],[a+1,a+2,a+3]]
        h=COTE/2; base=len(Vw); Vw+= [[-h,0,-h],[h,0,-h],[h,0,h],[-h,0,h]]; Fw+= [[base,base+1,base+2],[base,base+2,base+3]]
        murs=trimesh.Trimesh(np.array(Vw),np.array(Fw),process=False)
        murs.visual=trimesh.visual.TextureVisuals(material=trimesh.visual.material.PBRMaterial(baseColorFactor=[139,106,74,255],metallicFactor=0.0,roughnessFactor=1.0,doubleSided=True,name="socle"))
        sc=trimesh.Scene(); sc.add_geometry(terr,node_name="terrain"); sc.add_geometry(murs,node_name="socle")
        f=f"{out}/{couche}_x{ex}.glb"; sc.export(f)
        print(f, round(os.path.getsize(f)/1e3),"Ko", "hauteur max", round(Y.max()*100,2),"cm")
rs,cs=np.unravel_index(H.argmax(),H.shape)
json.dump({"nom":m["nom"],"cote_maquette_m":COTE,"cote_m":m["coteM"],"echelle":round(m["coteM"]/COTE),
           "alt_sommet":round(float(H.max()),1),"equidistance":m["eq"],"exagerations":[1,2,5,10],"couches":["relief","courbes"],
           "sommet":{"x":round(float((cs/(n-1)-0.5)*COTE),4),"z":round(float((rs/(n-1)-0.5)*COTE),4),
                     "y_base":SOCLE,"y_par_exag":round(float((H.max()-m["min"])*ech),5)},
           "nord":{"x":0,"y":0.012,"z":-0.215}},
          open(f"{out}/infos.json","w"),ensure_ascii=False,indent=2)
