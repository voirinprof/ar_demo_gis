// terrain.js — code commun à la carte imprimable et à la page de réalité augmentée.
// Charge un modèle numérique de terrain (MNT) et dessine une carte à partir de celui-ci.

const LIEUX = {
  exemple:      { nom: "Terrain d'exemple (synthétique)", type: "synthetique" },
  orford:       { nom: "Mont Orford", lat: 45.3125, lon: -72.2405, z: 13 },
  "mont-royal": { nom: "Mont Royal", lat: 45.5048, lon: -73.5877, z: 14 },
};

// Tuiles d'élévation ouvertes « Terrarium » (AWS Open Data, données SRTM et autres).
const TUILES_TERRARIUM = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png";

const N = 256; // résolution de la grille du MNT (N × N)

function parametresURL() {
  const p = new URLSearchParams(location.search);
  const cle = p.get("lieu") || "exemple";
  let lieu = LIEUX[cle] ? { ...LIEUX[cle] } : { ...LIEUX.exemple };
  if (p.get("lat") && p.get("lon")) {
    lieu = { nom: p.get("nom") || "Lieu personnalisé", lat: +p.get("lat"), lon: +p.get("lon"), z: +(p.get("z") || 13) };
  }
  lieu.tuiles = p.get("tuiles") || TUILES_TERRARIUM;
  lieu.cle = cle;
  return lieu;
}

// ---------- Terrain synthétique (aucune donnée externe) ----------
function bruit(x, y) { // bruit de valeur déterministe
  const h = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function mntSynthetique() {
  const h = new Float32Array(N * N);
  const sommets = [[0.42, 0.40, 0.16, 520], [0.62, 0.55, 0.10, 300], [0.30, 0.68, 0.12, 220], [0.75, 0.25, 0.09, 180]];
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    const x = c / (N - 1), y = r / (N - 1);
    let v = 230;
    for (const [sx, sy, s, a] of sommets) v += a * Math.exp(-((x - sx) ** 2 + (y - sy) ** 2) / (2 * s * s));
    v += 60 * bruit(x * 6, y * 6) + 25 * bruit(x * 14, y * 14) + 8 * bruit(x * 40, y * 40);
    v -= 120 * Math.exp(-((x - 0.80) ** 2 + (y - 0.82) ** 2) / (2 * 0.06 ** 2)); // cuvette du lac
    h[r * N + c] = v;
  }
  const eau = new Uint8Array(N * N);
  const niveauLac = 225;
  for (let i = 0; i < N * N; i++) if (h[i] < niveauLac) { h[i] = niveauLac; eau[i] = 1; }
  return { n: N, h, eau, coteM: 8000, nom: LIEUX.exemple.nom, source: "Terrain synthétique généré dans le navigateur" };
}

// ---------- Terrain réel à partir des tuiles Terrarium ----------
function chargerImage(url) {
  return new Promise((ok, err) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => ok(img);
    img.onerror = () => err(new Error("Tuile inaccessible : " + url));
    img.src = url;
  });
}

async function mntTerrarium(lieu) {
  const z = lieu.z, n2 = 2 ** z;
  const xt = (lieu.lon + 180) / 360 * n2;
  const lr = lieu.lat * Math.PI / 180;
  const yt = (1 - Math.log(Math.tan(lr) + 1 / Math.cos(lr)) / Math.PI) / 2 * n2;
  const x0 = Math.floor(xt) - 1, y0 = Math.floor(yt) - 1; // mosaïque 3 × 3 centrée sur le lieu
  const cv = document.createElement("canvas"); cv.width = cv.height = 768;
  const ctx = cv.getContext("2d", { willReadFrequently: true });
  await Promise.all([0, 1, 2].flatMap(dy => [0, 1, 2].map(async dx => {
    const url = lieu.tuiles.replace("{z}", z).replace("{x}", x0 + dx).replace("{y}", y0 + dy);
    ctx.drawImage(await chargerImage(url), dx * 256, dy * 256);
  })));
  const px = ctx.getImageData(0, 0, 768, 768).data;
  const h = new Float32Array(N * N);
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { // moyenne de blocs 3 × 3 pixels
    let s = 0;
    for (let dr = 0; dr < 3; dr++) for (let dc = 0; dc < 3; dc++) {
      const i = ((r * 3 + dr) * 768 + (c * 3 + dc)) * 4;
      s += px[i] * 256 + px[i + 1] + px[i + 2] / 256 - 32768; // décodage Terrarium
    }
    h[r * N + c] = s / 9;
  }
  const coteM = 3 * 40075016.686 * Math.cos(lr) / n2;
  return { n: N, h, eau: new Uint8Array(N * N), coteM, nom: lieu.nom,
           source: "Élévation : tuiles Terrarium (AWS Open Data, SRTM et autres)" };
}

async function chargerMNT(lieu) {
  const m = lieu.type === "synthetique" ? mntSynthetique() : await mntTerrarium(lieu);
  let min = Infinity, max = -Infinity, imax = 0;
  for (let i = 0; i < m.h.length; i++) { if (m.h[i] < min) min = m.h[i]; if (m.h[i] > max) { max = m.h[i]; imax = i; } }
  m.min = min; m.max = max;
  m.sommet = { r: Math.floor(imax / m.n), c: imax % m.n, alt: max };
  const relief = max - min;
  m.equidistance = [5, 10, 20, 25, 50, 100, 200].find(e => relief / e <= 20) || 250;
  return m;
}

// ---------- Rendu cartographique ----------
function echantillon(m, x, y) { // interpolation bilinéaire, x et y en coordonnées de grille
  const n = m.n;
  x = Math.max(0, Math.min(n - 1.001, x)); y = Math.max(0, Math.min(n - 1.001, y));
  const c = Math.floor(x), r = Math.floor(y), fx = x - c, fy = y - r, h = m.h;
  const a = h[r * n + c], b = h[r * n + c + 1], d = h[(r + 1) * n + c], e = h[(r + 1) * n + c + 1];
  return a * (1 - fx) * (1 - fy) + b * fx * (1 - fy) + d * (1 - fx) * fy + e * fx * fy;
}

const PALETTE = [[0, [110, 160, 90]], [0.25, [170, 195, 110]], [0.5, [225, 210, 140]],
                 [0.75, [185, 140, 95]], [0.92, [150, 120, 100]], [1, [245, 245, 245]]];
function couleurHypso(t) {
  for (let i = 1; i < PALETTE.length; i++) if (t <= PALETTE[i][0]) {
    const [t0, c0] = PALETTE[i - 1], [t1, c1] = PALETTE[i], f = (t - t0) / (t1 - t0);
    return c0.map((v, k) => v + (c1[k] - v) * f);
  }
  return PALETTE[PALETTE.length - 1][1];
}

// couche : "relief" (hypsométrie + ombrage + courbes), "courbes" (courbes seules), "ombrage"
function dessinerCarte(canvas, m, couche = "relief", taille = 1024) {
  canvas.width = canvas.height = taille;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(taille, taille), d = img.data;
  const k = (m.n - 1) / (taille - 1), pasM = m.coteM / (taille - 1);
  const H = new Float32Array(taille * taille);
  for (let r = 0; r < taille; r++) for (let c = 0; c < taille; c++) H[r * taille + c] = echantillon(m, c * k, r * k);
  const eq = m.equidistance, az = 315 * Math.PI / 180, el = 45 * Math.PI / 180, exag = 2;
  for (let r = 0; r < taille; r++) for (let c = 0; c < taille; c++) {
    const i = r * taille + c;
    const g = H[r * taille + Math.max(c - 1, 0)], dr = H[r * taille + Math.min(c + 1, taille - 1)];
    const hh = H[Math.max(r - 1, 0) * taille + c], b = H[Math.min(r + 1, taille - 1) * taille + c];
    const dzdx = (dr - g) / (2 * pasM) * exag, dzdy = (b - hh) / (2 * pasM) * exag;
    const pente = Math.atan(Math.hypot(dzdx, dzdy)), aspect = Math.atan2(dzdy, -dzdx);
    let ombre = Math.cos(el) * Math.sin(pente) * Math.cos(az - Math.PI / 2 - aspect) + Math.sin(el) * Math.cos(pente);
    ombre = Math.max(0, ombre);
    const cl = Math.floor(H[i] / eq);
    const courbe = cl !== Math.floor(dr / eq) || cl !== Math.floor(b / eq);
    const maitresse = courbe && (Math.floor(Math.max(H[i], dr, b) / eq) % 5 === 0);
    const gr = Math.min(m.n - 1, Math.round(r * k)) * m.n + Math.min(m.n - 1, Math.round(c * k));
    let col;
    if (couche === "ombrage") col = [255 * ombre, 255 * ombre, 255 * ombre];
    else if (couche === "courbes") col = [252, 250, 245];
    else col = couleurHypso((H[i] - m.min) / (m.max - m.min || 1)).map(v => v * (0.55 + 0.5 * ombre));
    if (m.eau[gr]) col = couche === "ombrage" ? [200, 215, 230] : [150, 195, 230];
    if (courbe && !m.eau[gr] && couche !== "ombrage") col = maitresse ? [110, 60, 20] : col.map(v => v * 0.6 + 60 * 0.4);
    if (courbe && couche === "courbes" && !m.eau[gr]) col = maitresse ? [120, 70, 30] : [190, 140, 100];
    d[i * 4] = col[0]; d[i * 4 + 1] = col[1]; d[i * 4 + 2] = col[2]; d[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}
