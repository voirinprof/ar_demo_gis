// Démo 04 · accès aux données ouvertes et calculs géodésiques
// Partagé par index.html et diagnostic.html. Aucune donnée n'est stockée dans le dépôt :
// tout est lu en direct (tuiles Terrarium, archive PMTiles d'Overture Maps).

import { VectorTile } from "@mapbox/vector-tile";
import { PbfReader } from "pbf";

// ---------------- Géodésie (mêmes formules que la démo 03) ----------------
export const R_TERRE = 6371008.8;
export const rad = d => d * Math.PI / 180, deg = r => r * 180 / Math.PI;

export function distance(a, b) { // haversine (m)
  const dφ = rad(b.lat - a.lat), dλ = rad(b.lon - a.lon);
  const h = Math.sin(dφ / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dλ / 2) ** 2;
  return 2 * R_TERRE * Math.asin(Math.min(1, Math.sqrt(h)));
}
export function azimut(a, b) { // azimut initial (degrés depuis le nord, sens horaire)
  const φ1 = rad(a.lat), φ2 = rad(b.lat), dλ = rad(b.lon - a.lon);
  const y = Math.sin(dλ) * Math.cos(φ2), x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(dλ);
  return (deg(Math.atan2(y, x)) + 360) % 360;
}
export function deplacer(p, azDeg, dM) { // point à une distance et un azimut donnés (grand cercle)
  const δ = dM / R_TERRE, θ = rad(azDeg), φ1 = rad(p.lat), λ1 = rad(p.lon);
  const φ2 = Math.asin(Math.sin(φ1) * Math.cos(δ) + Math.cos(φ1) * Math.sin(δ) * Math.cos(θ));
  const λ2 = λ1 + Math.atan2(Math.sin(θ) * Math.sin(δ) * Math.cos(φ1), Math.cos(δ) - Math.sin(φ1) * Math.sin(φ2));
  return { lat: deg(φ2), lon: deg(λ2) };
}
export const ecart = (a, b) => ((a - b + 540) % 360) - 180; // différence d'angles dans [-180, 180]
export const fmtDist = d => d < 1000 ? `${Math.round(d)} m` : `${(d / 1000).toFixed(d < 10000 ? 1 : 0).replace(".", ",")} km`;
export const fmtNombre = n => n.toLocaleString("fr-CA");
const POINTS = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSO", "SO", "OSO", "O", "ONO", "NO", "NNO"];
export const pointCardinal = az => POINTS[Math.round(az / 22.5) % 16];

// Courbure de la Terre avec réfraction atmosphérique : abaissement apparent d'un point à la distance d
export const abaissement = (d, k, R) => d * d * (1 - k) / (2 * R);

// ---------------- Tuiles Web Mercator ----------------
export function pixelGlobal(lat, lon, z) { // coordonnées en pixels (tuiles de 256 px) au zoom z
  const n = 256 * 2 ** z, φ = rad(Math.max(-85.05, Math.min(85.05, lat)));
  return { x: (lon + 180) / 360 * n, y: (1 - Math.log(Math.tan(φ) + 1 / Math.cos(φ)) / Math.PI) / 2 * n };
}
export function lonLatDePixel(x, y, z) {
  const n = 256 * 2 ** z;
  return { lon: x / n * 360 - 180, lat: deg(Math.atan(Math.sinh(Math.PI * (1 - 2 * y / n)))) };
}
// Tuiles du zoom z qui touchent le cercle (centre, rayon)
export function tuilesDansCercle(centre, rayonM, z) {
  const dLat = deg(rayonM / R_TERRE), dLon = dLat / Math.cos(rad(centre.lat));
  const a = pixelGlobal(centre.lat + dLat, centre.lon - dLon, z), b = pixelGlobal(centre.lat - dLat, centre.lon + dLon, z);
  const liste = [];
  for (let x = Math.floor(a.x / 256); x <= Math.floor(b.x / 256); x++)
    for (let y = Math.floor(a.y / 256); y <= Math.floor(b.y / 256); y++) {
      const no = lonLatDePixel(x * 256, y * 256, z), se = lonLatDePixel((x + 1) * 256, (y + 1) * 256, z);
      const proche = { lat: Math.max(se.lat, Math.min(no.lat, centre.lat)), lon: Math.max(no.lon, Math.min(se.lon, centre.lon)) };
      if (distance(centre, proche) <= rayonM) liste.push({ z, x, y });
    }
  return liste;
}

// ---------------- Relief : tuiles Terrarium ----------------
// élévation = R × 256 + G + B / 256 − 32768
export class MNT {
  constructor(modeleUrl) { this.modeleUrl = modeleUrl; this.tuiles = new Map(); this.enCours = new Map(); }

  chargerTuile(z, x, y) {
    const cle = `${z}/${x}/${y}`;
    if (this.tuiles.has(cle)) return Promise.resolve(this.tuiles.get(cle));
    if (this.enCours.has(cle)) return this.enCours.get(cle);
    const p = new Promise(resolve => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        try {
          const c = document.createElement("canvas"); c.width = c.height = 256;
          const ctx = c.getContext("2d", { willReadFrequently: true });
          ctx.drawImage(img, 0, 0);
          const px = ctx.getImageData(0, 0, 256, 256).data, h = new Float32Array(256 * 256);
          for (let i = 0; i < h.length; i++) h[i] = px[4 * i] * 256 + px[4 * i + 1] + px[4 * i + 2] / 256 - 32768;
          this.tuiles.set(cle, h); resolve(h);
        } catch (e) { resolve(null); } // canevas « contaminé » : en-têtes CORS absents
      };
      img.onerror = () => resolve(null);
      img.src = this.modeleUrl.replace("{z}", z).replace("{x}", x).replace("{y}", y);
    });
    this.enCours.set(cle, p);
    p.then(() => this.enCours.delete(cle));
    return p;
  }

  // Charge toutes les tuiles du cercle ; surProgres(nbFaits, nbTotal). Renvoie { total, echecs }.
  async chargerZone(centre, rayonM, z, surProgres = () => {}, parallele = 6) {
    const liste = tuilesDansCercle(centre, rayonM, z);
    let faits = 0, echecs = 0, i = 0;
    const travailleur = async () => {
      while (i < liste.length) {
        const t = liste[i++];
        if (!await this.chargerTuile(t.z, t.x, t.y)) echecs++;
        surProgres(++faits, liste.length);
      }
    };
    await Promise.all(Array.from({ length: parallele }, travailleur));
    return { total: liste.length, echecs };
  }

  valeur(z, gx, gy) { // pixel entier global ; NaN si la tuile manque
    const t = this.tuiles.get(`${z}/${gx >> 8}/${gy >> 8}`);
    return t ? t[(gy & 255) * 256 + (gx & 255)] : NaN;
  }

  altitude(lat, lon, z) { // interpolation bilinéaire entre centres de pixels ; NaN hors des tuiles chargées
    const p = pixelGlobal(lat, lon, z), x = p.x - 0.5, y = p.y - 0.5;
    const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
    const a = this.valeur(z, x0, y0), b = this.valeur(z, x0 + 1, y0),
          c = this.valeur(z, x0, y0 + 1), d = this.valeur(z, x0 + 1, y0 + 1);
    return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy;
  }

  vider() { this.tuiles.clear(); }
}

// ---------------- Bâtiments : archive PMTiles d'Overture Maps ----------------
const pm = () => globalThis.pmtiles; // bibliothèque chargée par <script> (lib/pmtiles/…/pmtiles.js)
export const urlArchive = (cfg, edition) => cfg.url.replace("{edition}", edition);

// Éditions présentes dans le compartiment S3 (liste publique), de la plus récente à la plus ancienne
export async function listerEditions(cfg) {
  const r = await fetch(cfg.liste);
  if (!r.ok) throw new Error(`liste des éditions : HTTP ${r.status}`);
  const xml = await r.text();
  return [...xml.matchAll(/<Prefix>tiles\/([^<\/]+)\/<\/Prefix>/g)].map(m => m[1]).sort().reverse();
}

// Ouvre l'archive de l'édition configurée ; si elle a été retirée, bascule sur la plus récente.
export async function ouvrirOverture(cfg) {
  const essayer = async edition => {
    const archive = new (pm().PMTiles)(urlArchive(cfg, edition));
    const entete = await archive.getHeader();
    const meta = await archive.getMetadata();
    return { archive, edition, entete, meta };
  };
  try {
    return { ...await essayer(cfg.edition), avertissement: null };
  } catch (e1) {
    let editions;
    try { editions = await listerEditions(cfg); } catch (e2) { throw new Error(`archive ${cfg.edition} illisible (${e1.message})`); }
    const autre = editions.find(ed => ed !== cfg.edition);
    if (!autre) throw new Error(`archive ${cfg.edition} illisible (${e1.message})`);
    return { ...await essayer(autre), avertissement: `édition ${cfg.edition} introuvable, ${autre} utilisée à la place` };
  }
}

// Description de la couche (champs, zooms) d'après les métadonnées de l'archive
export function decrireCouche(meta, entete, nomCouche) {
  const couche = (meta.vector_layers || []).find(c => c.id === nomCouche);
  if (!couche) return null;
  return { id: couche.id, champs: Object.keys(couche.fields || {}),
           minzoom: couche.minzoom ?? entete.minZoom, maxzoom: Math.min(couche.maxzoom ?? entete.maxZoom, entete.maxZoom) };
}

export function decoderTuile(donnees, nomCouche) {
  const vt = new VectorTile(new PbfReader(new Uint8Array(donnees)));
  return vt.layers[nomCouche] || null;
}

// D'où vient la valeur de « height » ? Le champ « sources » d'Overture indique, pour chaque attribut,
// le jeu de données d'origine (property = "/properties/height"). « @height_source » ne suffit pas :
// il vaut souvent « OpenStreetMap » alors que la hauteur vient de Microsoft ML Buildings.
export function provenanceHauteur(p) {
  if (p.height == null) return null;
  let s = [];
  try { s = JSON.parse(p.sources || "[]"); } catch (e) { /* champ absent ou illisible */ }
  const e = s.find(e => e.property === "/properties/height");
  return e ? e.dataset : (p["@height_source"] || (s[0] && s[0].dataset) || "inconnue");
}

// Hauteur retenue pour l'extrusion et sa nature : mesurée (saisie dans OSM) ou estimée.
export function hauteurBatiment(p, cfg) {
  const base = Math.max(0, p.min_height || 0);
  if (p.height != null && p.height > base) {
    const src = provenanceHauteur(p);
    const osm = /openstreetmap/i.test(src);
    return { h: p.height, base, mesuree: osm, motif: osm ? "osm" : /ml|microsoft|google/i.test(src) ? "ia" : "autre", source: src };
  }
  if (p.num_floors > 0) return { h: p.num_floors * cfg.hauteur_par_etage_m, base, mesuree: false, motif: "etages" };
  return { h: cfg.hauteur_defaut_m, base, mesuree: false, motif: "defaut" };
}
