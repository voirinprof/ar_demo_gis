# Étape 1 : exporte le MNT et les textures calculés par commun/js/terrain.js (lancer depuis la racine du dépôt,
# avec un serveur local : python -m http.server 8000). Requiert : pip install playwright && playwright install chromium
from playwright.sync_api import sync_playwright
import json, base64
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page()
    pg.goto("http://localhost:8000/demos/01-marqueur-carte-augmentee/carte.html"); pg.wait_for_timeout(1500)
    out=pg.evaluate("""async()=>{
      const m = await chargerMNT({type:'synthetique'});
      const tex = {};
      for (const c of ['relief','courbes']) tex[c] = dessinerCarte(document.createElement('canvas'), m, c, 1024).toDataURL('image/jpeg', 0.85);
      return {n:m.n, h:Array.from(m.h), coteM:m.coteM, min:m.min, max:m.max, nom:m.nom, eq:m.equidistance, tex};
    }""")
    for c,u in out.pop("tex").items(): open(f"outils/generer-maquette/tex_{c}.jpg","wb").write(base64.b64decode(u.split(",")[1]))
    json.dump(out, open("outils/generer-maquette/mnt.json","w"))
    print(out["n"], out["coteM"], out["min"], out["max"])
    b.close()
