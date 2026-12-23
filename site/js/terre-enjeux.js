// L'écran « La Terre » par enjeux (demande de l'auteur, 04/12/2026 ; plan dans docs/fiches/enjeux-plan.md, chaque
// entrée dans docs/fiches/enjeux-colonne.md) : à droite, une colonne qui va de comment marche la planète à ce que pèsent
// les humains ; en arrivant, le globe sans dessin ; un clic sur une entrée montre sur le globe son sujet réparti sur la
// Terre (les calques ; pour « Une planète faite pour la vie », le Soleil, la Lune et l'air), et la colonne dit l'enjeu en
// une ou deux phrases, avec le lien de ses fiches. Depuis le 04/12/2026, plus aucun dessin posé sur la Terre (voir
// CLASSES). Un clic sur une grande partie dit sa phrase. Le globe ne tourne plus seul (05/12/2026) : on le tourne à la main. Réglages et textes : site/donnees/enjeux.json.
import { el, svg, repere } from "./outils.js";

const D = Math.PI / 180;
// la couleur d'une note, du vert au rouge : le barème des fiches (outils/fiches/faire-page-fiche.py, COULEUR)
const couleurNote = (n) => (n >= 9 ? "#67bd83" : n >= 7 ? "#b5c94a" : n >= 5 ? "#e39a3b" : "#ff8a80");
// les dessins qu'une entrée montre encore : seulement ceux d'autour de la Terre (le Soleil et la Lune, l'air) ; les dessins
// posés sur la Terre (volcan, usine, pylône…) n'y apparaissent plus, les données des calques les remplacent et les fiches
// s'ouvrent depuis la colonne (choix de l'auteur, 04/12/2026). Classe sur la couche (terre-dessins.js), d'après la clé du
// dessin dans paliers.json (planete.dessins).
const CLASSES = { ciel: "ciel", air: "air" };
// les calques déjà dessinés par terre-dessins.js : une classe sur la couche les montre
const EXISTANTS = { plaques: "calque-plaques", climat: "calque-climat", courants: "calque-courants" };
// le Soleil, vu du globe : du côté où il est dessiné (so, centre du dessin, terre-dessins.js), et un peu devant, comme la
// lumière du globe ; avant le 05/12/2026, une direction fixe « en haut à gauche » qui ne suivait pas le dessin (vu par
// l'auteur). Sans dessin du Soleil : en haut à gauche.
function directionSoleil(g, so) {
  const x = so ? so.x - g.cx : -0.75, y = so ? g.cy - so.y : 0.55, z = 0.4 * Math.hypot(x, y), n = Math.hypot(x, y, z) || 1;
  return [x / n, y / n, z / n];
}

function projeter(lon, lat, rp) {
  const p = lat * D, q = lon * D, { c, e, n } = rp;
  const X = Math.cos(p) * Math.cos(q), Y = Math.cos(p) * Math.sin(q), Z = Math.sin(p);
  return { x: X * e[0] + Y * e[1] + Z * e[2], y: X * n[0] + Y * n[1] + Z * n[2], z: X * c[0] + Y * c[1] + Z * c[2] };
}
const R1 = (v) => Math.round(v * 10) / 10;

// [lon, lat, écarts…] en 1/u de degré → [[lon, lat]…]
function decoder(r, u) {
  let x = r[0], y = r[1];
  const ll = [[x / u, y / u]];
  for (let i = 2; i < r.length; i += 2) { x += r[i]; y += r[i + 1]; ll.push([x / u, y / u]); }
  return ll;
}
// une aire : un point caché derrière est ramené sur le bord du globe
function traceAire(pts, rp, g) {
  let s = "", vus = 0;
  pts.forEach(([lon, lat], k) => {
    const q = projeter(lon, lat, rp);
    let { x, y } = q;
    if (q.z < 0) { const h = Math.hypot(x, y) || 1; x /= h; y /= h; } else vus++;
    s += (k ? "L" : "M") + R1(g.cx + g.r * x) + " " + R1(g.cy - g.r * y);
  });
  return vus ? s + "Z" : "";
}
// un trait : coupé là où il passe derrière
function traceLigne(pts, rp, g) {
  let s = "", en = false;
  for (const [lon, lat] of pts) {
    const q = projeter(lon, lat, rp);
    if (q.z < 0.02) { en = false; continue; }
    s += (en ? "L" : "M") + R1(g.cx + g.r * q.x) + " " + R1(g.cy - g.r * q.y);
    en = true;
  }
  return s;
}
// un arc de grand cercle de a à b ([lon, lat]), un point tous les 3 degrés environ (une ligne d'avion)
function arc(a, b) {
  const v = ([lon, lat]) => [Math.cos(lat * D) * Math.cos(lon * D), Math.cos(lat * D) * Math.sin(lon * D), Math.sin(lat * D)];
  const p = v(a), q = v(b), w = Math.acos(Math.max(-1, Math.min(1, p[0] * q[0] + p[1] * q[1] + p[2] * q[2])));
  const n = Math.max(1, Math.ceil(w / (3 * D))), s = Math.sin(w) || 1, pts = [];
  for (let k = 0; k <= n; k++) {
    const t = k / n, f = w ? Math.sin((1 - t) * w) / s : 1 - t, h = w ? Math.sin(t * w) / s : t;
    const x = f * p[0] + h * q[0], y = f * p[1] + h * q[1], z = f * p[2] + h * q[2];
    pts.push([Math.atan2(y, x) / D, Math.atan2(z, Math.hypot(x, y)) / D]);
  }
  return pts;
}
// « Voir sur la carte » d'une fiche (06/12/2026) : « lon,lat,rayon » en degrés, plusieurs zones séparées par « ; »
function lireZones(texte) {
  return String(texte || "").split(";").map((z) => z.split(",").map(Number))
    .filter((z) => z.length === 3 && z.every(Number.isFinite) && Math.abs(z[1]) <= 90 && z[2] > 0 && z[2] < 90).slice(0, 4);
}
// le bord d'une zone : les points à r degrés de son centre
function cercle([lon, lat, r]) {
  const p = lat * D, d = r * D, pts = [];
  for (let b = 0; b <= 360; b += 4) {
    const q = Math.asin(Math.sin(p) * Math.cos(d) + Math.cos(p) * Math.sin(d) * Math.cos(b * D));
    pts.push([lon + Math.atan2(Math.sin(b * D) * Math.sin(d) * Math.cos(p), Math.cos(d) - Math.sin(p) * Math.sin(q)) / D, q / D]);
  }
  return pts;
}
// le point vers lequel tourner le globe : le milieu des centres des zones
function milieu(zones) {
  let x = 0, y = 0, z = 0;
  for (const [lon, lat] of zones) { x += Math.cos(lat * D) * Math.cos(lon * D); y += Math.cos(lat * D) * Math.sin(lon * D); z += Math.sin(lat * D); }
  return [Math.atan2(y, x) / D, Math.atan2(z, Math.hypot(x, y)) / D];
}
// un point du globe : un rond, ou un triangle pointe en haut (un volcan), de rayon r en pixels
function tracePoint(x, y, r, forme) {
  if (forme === "triangle") return `M${R1(x)} ${R1(y - r)}L${R1(x + r * 0.95)} ${R1(y + r * 0.7)}L${R1(x - r * 0.95)} ${R1(y + r * 0.7)}Z`;
  return `M${R1(x - r)} ${R1(y)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
}
// Une carte en cases (grille { u, lon0, lat0, lignes : par rangée, des suites « classe, longueur », classe 0 = vide)
// changée une fois pour toutes en zones aux bords courbes (demande de l'auteur, 06/12/2026 : les limites en escalier ;
// puis un lissage fait à l'écran, qui dépendait de la taille des zones à l'écran et en faisait apparaître et
// disparaître de petites quand le globe tournait). Pour chaque classe : le contour qui passe à mi-chemin entre ses
// cases et les autres (« marching squares » : les bords de cases deviennent des pans coupés), arrondi deux fois en
// coupant les coins (Chaikin). Les zones sont fixes sur la Terre : seule la projection change en tournant. Rien n'est
// effacé : une case isolée devient une petite tache ronde. « surMer » (les climats seulement, dont aucune case de terre
// n'est vide) : la carte est d'abord prolongée de 4 cases sur la mer (chaque case vide prend la classe d'une voisine),
// pour que le bord arrondi tombe dans la mer, que les terres du globe coupent. Pas pour les autres cartes des terres :
// leurs cases vides de l'intérieur (pas de lumière, pas de forêt perdue) se seraient remplies.
// « empile » : la zone de la classe k couvre aussi les cases des classes au-dessus d'elle, et chaque classe se peint sur
// les précédentes ; aucune fente ne peut s'ouvrir là où trois ou quatre classes se touchent (la population en avait
// partout). Sans empilement (une carte dont les classes ont chacune leur transparence, les coraux), chaque contour passe
// un peu plus près de la case voisine que du milieu (0,6 au lieu de 0,5), pour que deux zones voisines se chevauchent.
// Renvoie, par classe (1 à nc), ses anneaux en points de la sphère (x, y, z à la suite) et leurs longueurs.
export function zonesDeCases(d, nc, surMer, empile) {
  const larg = d.lignes[0].reduce((s, v, j) => (j % 2 ? s + v : s), 0), nl = d.lignes.length;
  let g = new Uint8Array(larg * nl);
  d.lignes.forEach((suite, i) => {
    let x = 0;
    for (let j = 0; j < suite.length; j += 2) { g.fill(suite[j], i * larg + x, i * larg + x + suite[j + 1]); x += suite[j + 1]; }
  });
  if (surMer) for (let t = 0; t < 4; t++) {
    const h = g.slice();
    for (let i = 0; i < nl; i++) for (let x = 0; x < larg; x++) {
      if (g[i * larg + x]) continue;
      const v = g[i * larg + (x + 1) % larg] || g[i * larg + (x + larg - 1) % larg] ||
        (i > 0 && g[(i - 1) * larg + x]) || (i < nl - 1 && g[(i + 1) * larg + x]) || 0;
      if (v) h[i * larg + x] = v;
    }
    g = h;
  }
  // Par morceaux de 30 degrés sur 30 (et 2 cases de plus tout autour, prises aux morceaux voisins, de l'autre côté du
  // méridien 180 compris) : chaque anneau reste petit sur la sphère, donc bien coupé au bord du globe (traceZones) ;
  // un anneau de la taille du globe, comme le fond d'une carte qui couvre toute la Terre, s'y coupait mal (06/12/2026).
  // Les morceaux voisins se recouvrent de 2 cases : aucun joint ne se voit (remplissage « nonzero », styles.css).
  const T = 60, R = 2, n = T + 2 * R, W = n + 2, u = d.u;
  const TRAITS = [[], ["L", "B"], ["B", "R"], ["L", "R"], ["T", "R"], ["T", "R", "L", "B"], ["T", "B"], ["T", "L"],
    ["T", "L"], ["T", "B"], ["T", "L", "B", "R"], ["T", "R"], ["L", "R"], ["R", "B"], ["L", "B"], []];
  // le coin de référence de chaque trait (le coin qu'il coupe, ou un coin d'un des deux côtés) : le trait est orienté
  // pour avoir la zone à sa gauche, et tous les anneaux tournent dans le même sens (trous dans l'autre)
  const COIN = { TL: "tl", LT: "tl", TR: "tr", RT: "tr", RB: "br", BR: "br", LB: "bl", BL: "bl", LR: "tl", RL: "tl", TB: "tl", BT: "tl" };
  const pres = empile ? 0.5 : 0.6;
  const loc = new Uint8Array(W * W), nxt = new Int32Array(2 * W * W);
  const sortie = Array.from({ length: nc }, () => ({ xyz: [], longueurs: [], caps: [] }));
  for (let y0 = 0; y0 < nl; y0 += T) for (let x0 = 0; x0 < larg; x0 += T) for (let k = 1; k <= nc; k++) {
    // le morceau, bordé d'une case vide : loc[py * W + px], la case (x0 - R + px - 1, y0 - R + py - 1)
    let rien = true;
    loc.fill(0);
    for (let py = 1; py <= n; py++) {
      const gy = y0 - R + py - 1;
      if (gy < 0 || gy >= nl) continue;
      for (let px = 1; px <= n; px++) {
        const v = g[gy * larg + ((x0 - R + px - 1) % larg + larg) % larg];
        if (empile ? v >= k : v === k) { loc[py * W + px] = 1; rien = false; }
      }
    }
    if (rien) continue;
    nxt.fill(-1);
    const departs = [];
    for (let y = 0; y < W - 1; y++) for (let x = 0; x < W - 1; x++) {
      const c = { tl: loc[y * W + x], tr: loc[y * W + x + 1], br: loc[(y + 1) * W + x + 1], bl: loc[(y + 1) * W + x] };
      const t = TRAITS[c.tl * 8 + c.tr * 4 + c.br * 2 + c.bl];
      if (!t.length) continue;
      const id = { T: 2 * (y * W + x), B: 2 * ((y + 1) * W + x), L: 2 * (y * W + x) + 1, R: 2 * (y * W + x + 1) + 1 };
      const pos = { T: [0.5, 0], R: [1, 0.5], B: [0.5, 1], L: [0, 0.5] }, coin = { tl: [0, 0], tr: [1, 0], br: [1, 1], bl: [0, 1] };
      for (let m = 0; m < t.length; m += 2) {
        let a = t[m], b = t[m + 1];
        const nom = COIN[a + b], [cx, cy] = coin[nom], [ax, ay] = pos[a], [bx, by] = pos[b];
        if (((bx - ax) * (cy - ay) - (by - ay) * (cx - ax) > 0) !== !!c[nom]) [a, b] = [b, a];
        nxt[id[a]] = id[b]; departs.push(id[a]);
      }
    }
    const vu = new Uint8Array(2 * W * W);
    for (const a0 of departs) {
      if (vu[a0]) continue;
      let pts = [], a = a0;
      while (a >= 0 && !vu[a]) {
        vu[a] = 1;
        const c = a >> 1, px = c % W, py = (c - px) / W;
        // le point du côté, au milieu des deux centres de cases (0,6 vers la case vide sans empilement : chevauchement)
        pts.push(a & 1 ? [px, py + (loc[py * W + px] ? pres : 1 - pres)] : [px + (loc[py * W + px] ? pres : 1 - pres), py]);
        a = nxt[a];
      }
      // l'arrondi : deux passes de Chaikin (chaque côté remplacé par ses points au quart et aux trois quarts), puis les
      // points alignés retirés (les côtés droits n'en gardent qu'un tous les 2 cases, pour suivre la courbure du globe :
      // une longue ligne droite se dessinait droite à l'écran et laissait des fentes au bord du globe)
      for (let t = 0; t < 2; t++) {
        const q = [];
        for (let m = 0; m < pts.length; m++) {
          const [ax, ay] = pts[m], [bx, by] = pts[(m + 1) % pts.length];
          q.push([0.75 * ax + 0.25 * bx, 0.75 * ay + 0.25 * by], [0.25 * ax + 0.75 * bx, 0.25 * ay + 0.75 * by]);
        }
        pts = q;
      }
      {
        const gardes = [];
        let dernier = pts[pts.length - 1];
        for (let m = 0; m < pts.length; m++) {
          const pt = pts[m], p0 = pts[(m + pts.length - 1) % pts.length], p1 = pts[(m + 1) % pts.length];
          if (Math.abs((pt[0] - p0[0]) * (p1[1] - pt[1]) - (pt[1] - p0[1]) * (p1[0] - pt[0])) > 1e-9 ||
            Math.hypot(p1[0] - dernier[0], p1[1] - dernier[1]) > 2) { gardes.push(pt); dernier = pt; }
        }
        pts = gardes;
      }
      if (pts.length < 3) continue;
      // en points de la sphère, avec sa calotte (le centre de l'anneau et le cosinus de son plus grand écart à ce
      // centre, pour sauter d'un coup un anneau tout entier derrière le globe) et sa longueur
      const z = sortie[k - 1], xyz = z.xyz, debut = xyz.length;
      let mx = 0, my = 0, mz = 0;
      for (const [px, py] of pts) {
        const p = (d.lat0 - (y0 - R + py - 0.5) * u) * D, q = (d.lon0 + (x0 - R + px - 0.5) * u) * D;
        const X = Math.cos(p) * Math.cos(q), Y = Math.cos(p) * Math.sin(q), Z = Math.sin(p);
        xyz.push(X, Y, Z); mx += X; my += Y; mz += Z;
      }
      const h = Math.hypot(mx, my, mz) || 1;
      mx /= h; my /= h; mz /= h;
      let cmin = 1, tour = 0;
      for (let m = debut; m < xyz.length; m += 3) {
        cmin = Math.min(cmin, xyz[m] * mx + xyz[m + 1] * my + xyz[m + 2] * mz);
        const l = m + 3 < xyz.length ? m + 3 : debut;
        tour += Math.hypot(xyz[l] - xyz[m], xyz[l + 1] - xyz[m + 1], xyz[l + 2] - xyz[m + 2]);
      }
      z.longueurs.push(pts.length);
      z.caps.push(mx, my, mz, cmin, tour);
    }
  }
  return sortie.map((z) => ({ xyz: Float64Array.from(z.xyz), longueurs: z.longueurs, caps: Float64Array.from(z.caps) }));
}
// une carte en cases s'empile, sauf si ses classes ont chacune leur transparence (zonesDeCases)
const empiler = (def) => !def.classes.some((c) => c.opacite != null);
// Les zones d'une carte projetées sur le globe : un tracé par classe ; un point caché derrière est ramené sur le bord
// du globe, un anneau tout entier derrière est sauté. Pour rester fluide : pas plus d'un point tous les 2 pixels
// environ le long d'un anneau (le tour de l'anneau, à la taille du globe), au demi-pixel près, sans point répété.
export function traceZones(zones, rp, g) {
  const { c, e, n } = rp, cx = g.cx, cy = g.cy, r = g.r;
  return zones.map(({ xyz, longueurs, caps }) => {
    let s = "", o = 0;
    for (let a = 0; a < longueurs.length; a++) {
      const m = longueurs[a], f = caps[5 * a] * c[0] + caps[5 * a + 1] * c[1] + caps[5 * a + 2] * c[2], cmin = caps[5 * a + 3];
      const pas = Math.max(1, Math.floor(m / Math.max(6, r * caps[5 * a + 4] / 2)));
      // tout derrière : l'angle entre le centre de l'anneau et la vue dépasse 90° plus son rayon
      if (f < -Math.sqrt(Math.max(0, 1 - cmin * cmin)) && cmin > 0) { o += m; continue; }
      let t = "", vus = 0, px = NaN, py = NaN;
      for (let k = o; k < o + m; k += pas) {
        const X = xyz[3 * k], Y = xyz[3 * k + 1], Z = xyz[3 * k + 2];
        let x = X * e[0] + Y * e[1] + Z * e[2], y = X * n[0] + Y * n[1] + Z * n[2];
        if (X * c[0] + Y * c[1] + Z * c[2] < 0) { const h = Math.hypot(x, y) || 1; x /= h; y /= h; } else vus++;
        const sx = Math.round((cx + r * x) * 2) / 2, sy = Math.round((cy - r * y) * 2) / 2;
        if (sx === px && sy === py) continue;
        t += (t ? "L" : "M") + sx + " " + sy; px = sx; py = sy;
      }
      if (vus) s += t + "Z";
      o += m;
    }
    return s;
  });
}
// Le Soleil à cet instant (date : maintenant), d'après les formules simplifiées du Soleil de l'Astronomical Almanac
// (US Naval Observatory, « Approximate Solar Coordinates », environ une minute d'arc près de l'an 2000 ; le temps sidéral : aa.usno.navy.mil/faq/GAST) : sa
// longitude sur l'écliptique (lambda, en degrés), l'inclinaison de l'axe de la Terre (eps) et le point de la Terre où il
// est à la verticale (lat, lon). Demande de l'auteur du 05/12/2026 : un globe à l'heure, tout ce qui est affiché réel.
export function soleilDuMoment(date = new Date()) {
  const n = date.getTime() / 864e5 + 2440587.5 - 2451545.0;            // jours depuis le 1er janvier 2000 à midi
  const g = (357.529 + 0.98560028 * n) * D, q = 280.459 + 0.98564736 * n;
  const lambda = q + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g), eps = 23.439 - 0.00000036 * n;
  const l = lambda * D, e = eps * D;
  const dec = Math.asin(Math.sin(e) * Math.sin(l)) / D;
  const ad = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)) / D;     // ascension droite
  const tsg = 280.46061837 + 360.98564736629 * n;                       // temps sidéral de Greenwich, en degrés
  const lon = ((ad - tsg) % 360 + 540) % 360 - 180;
  return { lambda, eps, lat: dec, lon };
}
// le point du Soleil à la verticale, en 3D sur la sphère
function versSoleil(s) {
  const p = s.lat * D, l = s.lon * D;
  return [Math.cos(p) * Math.cos(l), Math.cos(p) * Math.sin(l), Math.sin(p)];
}

// Le globe vu comme en vrai à cet instant, le Soleil dans la direction où il est dessiné (directionSoleil) : l'axe de la
// Terre garde la même direction dans l'espace, penché de eps par rapport à la perpendiculaire à l'orbite (le haut de
// l'écran). Le Soleil restant à gauche, l'axe semble tourner au fil de l'année : au solstice de décembre, le pôle Nord
// penche à l'opposé du Soleil, à celui de juin vers lui, aux équinoxes vers nous (mars) ou loin de nous (septembre).
// Puis la longitude qui met le point du Soleil à la verticale juste en face du Soleil dessiné. Renvoie lon et lat du
// point du globe qui nous fait face et le roulis (l'axe penché à l'écran, en degrés vers la droite).
function vueDuMoment(g, so, s = soleilDuMoment()) {
  const [dx, , dz] = directionSoleil(g, so), h = Math.hypot(dx, dz) || 1, ca = -dx / h, sa = dz / h;
  const l = s.lambda * D, e = s.eps * D;
  // l'axe quand le Soleil est pile à gauche, puis tourné autour de la verticale de l'écran vers le Soleil dessiné
  const x0 = -Math.sin(e) * Math.sin(l), y = Math.cos(e), z0 = Math.sin(e) * Math.cos(l);
  const ax = x0 * ca + z0 * sa, az = -x0 * sa + z0 * ca;
  const lat = Math.asin(az) / D, roulis = Math.atan2(ax, y) / D;
  // la longitude : celle où le point du Soleil, vu à l'écran, est le plus près de la direction du Soleil dessiné
  const S = versSoleil(s), d = [ca * -1, 0, sa], ecart = (lon) => {
    const { c, e: ee, n } = repere(lon, lat, roulis);
    const p = [S[0] * ee[0] + S[1] * ee[1] + S[2] * ee[2], S[0] * n[0] + S[1] * n[1] + S[2] * n[2], S[0] * c[0] + S[1] * c[1] + S[2] * c[2]];
    return Math.hypot(p[0] - d[0], p[1] - d[1], p[2] - d[2]);
  };
  let lon = 0, mieux = Infinity;
  for (let x = -180; x < 180; x += 2) { const v = ecart(x); if (v < mieux) { mieux = v; lon = x; } }
  for (let pas = 1; pas > 0.001; pas /= 2) for (const x of [lon - pas, lon + pas]) { const v = ecart(x); if (v < mieux) { mieux = v; lon = x; } }
  return { lon, lat, roulis };
}

// La moitié de la Terre dans la nuit, vue de face, à cet instant : en face du point où le Soleil est à la verticale
// (soleilDuMoment), quelle que soit la façon dont on a tourné le globe. Le bord de la nuit (un grand cercle), puis le
// bord du globe côté nuit ; le Soleil pile devant : pas de nuit visible, pile derrière : tout le globe.
function traceNuit(g, rp, s = soleilDuMoment()) {
  const S = versSoleil(s), { c, e, n: nn } = rp;
  const sx = S[0] * e[0] + S[1] * e[1] + S[2] * e[2], sy = S[0] * nn[0] + S[1] * nn[1] + S[2] * nn[2], sz = S[0] * c[0] + S[1] * c[1] + S[2] * c[2];
  const n = Math.hypot(sx, sy);
  if (n < 1e-6) return sz > 0 ? "" : `M${R1(g.cx - g.r)} ${R1(g.cy)}a${g.r} ${g.r} 0 1 0 ${2 * g.r} 0a${g.r} ${g.r} 0 1 0 ${-2 * g.r} 0Z`;
  const a = [-sy / n, sx / n, 0];
  const b = [sy * a[2] - sz * a[1], sz * a[0] - sx * a[2], sx * a[1] - sy * a[0]];
  const pts = [];
  for (let k = 0; k <= 40; k++) {
    const t = Math.PI * k / 40;
    pts.push([Math.cos(t) * a[0] + Math.sin(t) * b[0], Math.cos(t) * a[1] + Math.sin(t) * b[1]]);
  }
  // le bord du globe, de -a à a, du côté opposé au Soleil
  const t0 = Math.atan2(-a[1], -a[0]), nuit = Math.atan2(-sy, -sx);
  const sens = Math.sin(nuit - t0) > 0 ? 1 : -1;
  for (let k = 1; k < 40; k++) { const t = t0 + sens * Math.PI * k / 40; pts.push([Math.cos(t), Math.sin(t)]); }
  return pts.map(([x, y], k) => (k ? "L" : "M") + R1(g.cx + g.r * x) + " " + R1(g.cy - g.r * y)).join("") + "Z";
}

// une seule bulle de note pour toute la page, même quand l'écran est reconstruit ; cachée si on change de palier
let bulleNote = null;
function laBulle() {
  if (!bulleNote) {
    bulleNote = el("div", { class: "bulle-note", role: "tooltip", hidden: true });
    document.body.append(bulleNote);
    addEventListener("hashchange", () => { bulleNote.hidden = true; });
  }
  return bulleNote;
}

export class Enjeux {
  // dessins : les DessinsTerre du palier ; cfg : enjeux.json
  constructor(dessins, cfg) {
    this.d = dessins; this.globe = dessins.globe; this.appli = dessins.appli; this.couche = dessins.couche; this.cfg = cfg;
    this.choix = null; this.donnees = {}; this.actifs = [];
  }

  construire(defs) {
    const id = this.d.id + "-e";
    this.disque = svg("circle");
    defs.append(svg("clipPath", { id: id + "-vue" }, this.disque));
    this.pNuit = svg("path", { class: "nuit" });
    this.gAires = svg("g", { class: "aires" });
    this.gCalques = svg("g", { class: "calques-enjeux", "clip-path": `url(#${id}-vue)`, "aria-hidden": "true" }, this.pNuit, this.gAires);
    // les cartes de la seule mer (« surMer » dans enjeux.json) : sous les terres du globe, qui les recouvrent le long
    // des côtes (posées par DessinsTerre.poserDevant, juste avant les terres ; demande de l'auteur, 05/12/2026)
    this.gMer = svg("g", { class: "calques-mer", "clip-path": `url(#${id}-vue)`, "aria-hidden": "true" });
    this.gReperes = svg("g", { class: "reperes", "aria-hidden": "true" });
    this.gZone = svg("g", { class: "zone-carte", "aria-hidden": "true" });
    this.d.devant.unshift(this.gCalques);              // sous les dessins et sous les autres calques
    this.d.devant.push(this.gReperes);                 // les lieux nommés, par-dessus
    this.d.devant.push(this.gZone);                    // la zone qu'une fiche entoure (montrerCarte)
    this.couche.classList.add("enjeux");
    // la nuit avance avec l'heure (15 degrés par heure) : redessinée chaque minute tant qu'elle est montrée
    clearInterval(this.minuteur);
    this.minuteur = setInterval(() => {
      if (!this.couche.isConnected) return clearInterval(this.minuteur);
      if (this.actifs.includes("nuit")) { this.cle = null; this.globe.rendre(); }
    }, 60000);

    const col = el("aside", { class: "colonne", "aria-label": this.cfg.titre }, el("h2", { texte: this.cfg.titre }));
    const entrees = [];
    const ajouter = (e, niveau, parent) => {
      e.parent = parent;
      entrees.push(e);
      // une entrée qui en regroupe d'autres, sans fiche à elle (« groupe ») : son texte s'ouvre sans encadré, pour la
      // distinguer d'une entrée qui a sa fiche (demande de l'auteur, 05/12/2026)
      const groupe = e.entrees ? " groupe" : "";
      // la conclusion de la colonne (la partie « seule ») : soulignée, pour la mettre en avant (choix de l'auteur, 23/12/2026)
      const fin = e.autreTitre ? " conclusion" : "";
      e.bouton = el("button", { class: "entree n" + niveau + groupe + fin, "aria-expanded": "false", texte: e.titre, onclick: () => this.choisir(e) });
      e.detail = el("div", { class: "detail" + groupe, hidden: true });
      col.append(e.bouton, e.detail);
      for (const f of e.entrees || []) ajouter(f, niveau + 1, e);
    };
    // le bilan n'a qu'une fiche : une seule entrée, au titre de la partie
    for (const p of this.cfg.parties) ajouter(p.seule ? { ...p.entrees[0], titre: p.titre, autreTitre: p.entrees[0].titre } : p, 0, null);
    this.colonne = col;
    this.entrees = entrees;
    this.notes(col);
    // arrivée depuis le lien « Voir sur la carte » d'une fiche : ?enjeu=<titre de l'entrée> la choisit comme un clic
    // (demande de l'auteur, 05/12/2026) ; un titre inconnu ne fait rien
    // « &zone= » : le lien d'une phrase, qui tourne aussi le globe et entoure l'endroit (06/12/2026)
    const adresse = new URLSearchParams(location.search), voulu = adresse.get("enjeu");
    const zone = adresse.get("zone");
    if (voulu) requestAnimationFrame(() => requestAnimationFrame(() => this.montrerCarte(voulu, zone)));   // une fois l'écran posé
    // la zone ne sert qu'à l'arrivée : retirée de l'adresse, le trait ne revient pas quand on repasse sur « La Terre »
    if (zone) { adresse.delete("zone"); history.replaceState(history.state, "", `?${adresse}${location.hash}`); }
    // les légendes de l'entrée choisie : en bas à gauche, comme celles des climats et des courants avant (choix de l'auteur, 05/12/2026)
    this.legendes = el("div", { class: "legendes-globe", hidden: true });
    this.couche.append(col, this.legendes);
  }

  // L'entrée de la colonne de ce titre, choisie ; avec des zones, le globe tourné vers elles et un trait autour de
  // chacune, sans étiquette, jusqu'à ce qu'on choisisse autre chose. Un titre inconnu ne fait rien.
  montrerCarte(titre, zone) {
    const e = this.entrees.find((x) => x.titre === titre || x.autreTitre === titre);
    if (!e) return;
    if (this.choix !== e) this.choisir(e);             // (choisir une entrée déjà choisie la refermerait)
    const zones = lireZones(zone);
    if (!zones.length) return;
    this.zones = zones;
    this.cle = null;
    this.globe.allerVers(...milieu(zones));
    this.globe.rendre();
    // le cercle s'efface seul au bout de quelques secondes (demande de l'auteur, 06/12/2026)
    clearTimeout(this.minuteZone);
    this.gZone.classList.remove("efface");
    this.minuteZone = setTimeout(() => {
      this.gZone.classList.add("efface");
      this.minuteZone = setTimeout(() => {
        this.zones = null; this.cle = null;
        this.gZone.classList.remove("efface");
        this.globe.rendre();
      }, 800);
    }, 2500);
  }

  dessinsDe(e) {
    return e.entrees ? e.entrees.flatMap((f) => this.dessinsDe(f)) : e.dessins || [];
  }

  choisir(e) {
    const meme = this.choix === e;
    this.vider();
    if (meme) return;                                  // un second clic referme l'entrée
    this.choix = e;
    e.bouton.classList.add("choisi");
    // plus de point devant l'entrée choisie : toutes les autres s'estompent pareil, même celles de sa grande partie, pour
    // que seule la choisie ressorte (demande de l'auteur, 05/12/2026, puis 06/12/2026)
    this.colonne.classList.add("avec-choix");
    e.bouton.setAttribute("aria-expanded", "true");
    this.remplir(e);
    e.detail.hidden = false;
    // la colonne défile jusqu'au texte choisi quand il dépasse en bas (les entrées du bas)
    const col = this.colonne, bas = e.detail.offsetTop + e.detail.offsetHeight + 12 - col.clientHeight;
    if (bas > col.scrollTop) col.scrollTop = Math.min(bas, e.bouton.offsetTop - 8);
    // une grande partie montre les dessins de ses entrées, sauf le Soleil : il n'apparaît qu'avec l'entrée qui le montre
    // (demande de l'auteur, 06/12/2026, pour « Comment marche la planète »)
    const dessins = e.entrees ? this.dessinsDe(e).filter((k) => k !== "ciel") : this.dessinsDe(e);
    for (const k of dessins) if (CLASSES[k]) this.couche.classList.add("voir-" + CLASSES[k]);
    this.actifs = e.entrees ? [] : e.calques || [];
    // dès que le Soleil est dessiné, la nuit l'est aussi, en face de lui, et l'axe de la Terre penche comme en vrai
    // (demande de l'auteur, 05/12/2026)
    const soleil = dessins.includes("ciel");
    if (soleil && !this.actifs.includes("nuit")) this.actifs = [...this.actifs, "nuit"];
    for (const c of this.actifs) {
      if (EXISTANTS[c]) this.couche.classList.add(EXISTANTS[c]);
      const def = this.cfg.calques[c];
      if (def && def.fichier && !this.donnees[c]) this.charger(c, def);
    }
    this.d.majPlaques(); this.d.majClimat(); this.d.majCourants();
    if (soleil) {
      // le Soleil et la Lune : le globe se tourne comme il est vu à cet instant, le Soleil dessiné à gauche (vueDuMoment)
      const a = vueDuMoment(this.globe.vue, this.d.soleil);
      this.globe.roulisVise = a.roulis;
      this.globe.tenu = false;
      this.globe.allerVers(a.lon, a.lat);
    } else this.globe.lacher();   // le globe reste là où il est, sans se recentrer (demande du 05/12/2026)
    this.cle = null;
    this.globe.rendre();
  }

  vider() {
    this.cacherBulle();
    const e = this.choix;
    if (e) {
      e.bouton.classList.remove("choisi");
      this.colonne.classList.remove("avec-choix");
      e.bouton.setAttribute("aria-expanded", "false");
      e.detail.hidden = true;
      e.detail.replaceChildren();
    }
    this.legendes.replaceChildren();
    this.legendes.hidden = true;
    for (const c of [...this.couche.classList]) if (c.startsWith("voir-") || c.startsWith("calque-")) this.couche.classList.remove(c);
    this.choix = null; this.actifs = []; this.zones = null; clearTimeout(this.minuteZone);
    this.d.majPlaques(); this.d.majClimat(); this.d.majCourants();
    this.globe.roulisVise = 0;
    this.globe.lacher();
    this.cle = null;
    this.globe.rendre();
  }

  // la phrase de l'enjeu, ses fiches, ce que montre le globe et ses sources
  remplir(e) {
    const det = e.detail;
    // l'espace avant « : ! ? » et à l'intérieur des guillemets ne coupe pas la ligne : sinon les deux-points passent
    // seuls en début de ligne (vu par l'auteur, 06/12/2026)
    const phrase = e.phrase.replace(/ ([:!?»])/g, " $1").replace(/« /g, "« ");
    det.append(el("p", { class: "phrase" }, e.note
      ? el("span", { class: "notee", tabindex: "0", role: "button", "aria-expanded": "false", texte: phrase })
      : phrase));
    const fiches = (e.fiches || []).filter((f) => this.appli.page(f));
    // un bouton par fiche, bien visible sous la phrase (avant le 06/12/2026, un petit lien « La fiche : … » qui se
    // voyait mal, demande de l'auteur) ; une seule fiche : « Lire la fiche », plusieurs : leur nom
    if (fiches.length) det.append(el("p", { class: "fiches" }, fiches.map((f) => el("a", {
      class: "lire", href: this.appli.page(f), title: f, texte: fiches.length > 1 ? "Lire « " + f + " »" : "Lire la fiche",
      onclick: (ev) => { ev.preventDefault(); this.appli.ouvrirSujet(f); } }))));
    // un chiffre de l'enjeu, avec sa source (enjeux.json, « chiffre »)
    if (e.chiffre) det.append(el("p", { class: "chiffre", html: e.chiffre }));
    const legendes = (e.entrees ? [] : e.calques || []).map((c) => this.cfg.calques[c]).filter((c) => c && c.legende);
    // une pastille reste sur la même ligne que son nom, quand il est court
    // (et un grand nombre ne se coupe pas en fin de ligne, « 4 525 », 05/12/2026)
    const coller = (h) => h.replace(/(\d) (\d{3})/g, "$1 $2").replace(/(<span class="pastille[^"]*"[^>]*><\/span>)([^<;]{1,45}?)(?=\s*<span class="pastille|\s*;|$)/g, '<span class="cle">$1$2</span>');
    // ce que montre la carte, puis sa source sur une ligne à part (enjeux.json, « legende » et « source », 05/12/2026)
    // et, repliées dessous, les limites de la carte : comment c'est mesuré, ce qu'elle ne dit pas (« limites », 05/12/2026)
    // un titre court, puis l'explication, puis les valeurs en colonne, une par ligne (mise en page A choisie par l'auteur, 06/12/2026)
    const valeurs = (h) => el("ul", { class: "valeurs" }, ...h.replace(/(\d) (\d{3})/g, "$1 $2").split(/(?=<span class="pastille)/)
      .map((v) => v.trim()).filter(Boolean).map((v) => el("li", { html: v })));
    this.legendes.replaceChildren(...legendes.map((c) => el("p", {},
      c.titre ? el("span", { class: "titre", texte: c.titre }) : null,
      c.explication ? el("span", { class: "expl", texte: c.explication }) : null,
      c.titre ? valeurs(c.legende) : el("span", { class: "dit", html: coller(c.legende) }),
      // la source et « Comment c'est mesuré » repliées ensemble, comme les sources des textes (demande de l'auteur,
      // 06/12/2026 : « ça allègera ») ; avant, la source restait visible à côté du dépliant
      c.source || c.limites ? el("details", { class: "limites" }, el("summary", { texte: c.limites ? "Source et mesure" : "Source" }),
        c.source ? el("span", { class: "source", html: c.source }) : null,
        c.limites ? el("span", { texte: c.limites }) : null) : null)));
    this.legendes.hidden = !legendes.length;
  }

  // La note de la phrase, comme dans les fiches (site/js/fiche.js ; notes posées le 05/12/2026) : au survol, ou au
  // clavier, la phrase se surligne et une bulle donne la note et pourquoi ; un clic, ou Entrée, ouvre dessous ce qui
  // fait baisser la note. La bulle est posée dans la page, hors de la colonne qui la couperait.
  notes(col) {
    const phraseDe = (ev) => ev.target.closest(".notee");
    this.bulle = laBulle();
    col.addEventListener("mousemove", (ev) => { const p = phraseDe(ev); if (p) this.montrerBulle(p, ev.clientX, ev.clientY); });
    col.addEventListener("mouseout", (ev) => { const p = phraseDe(ev); if (p && !p.contains(ev.relatedTarget)) this.cacherBulle(); });
    col.addEventListener("focusin", (ev) => { const p = phraseDe(ev); if (p && p.matches(":focus-visible")) this.montrerBulle(p); });
    col.addEventListener("focusout", (ev) => { const p = phraseDe(ev); if (p && !p.matches(":hover")) this.cacherBulle(); });
    col.addEventListener("scroll", () => this.cacherBulle(), { passive: true });
    col.addEventListener("click", (ev) => {
      const p = phraseDe(ev);
      if (!p || String(getSelection())) return;
      this.basculerNote(p, ev.clientX, ev.clientY);
      if (ev.detail > 0) p.blur();
    });
    // un clic ailleurs que sur une phrase notée ou dans son détail ouvert le referme (demande du 05/12/2026)
    document.addEventListener("click", (ev) => {
      if (String(getSelection()) || (ev.target instanceof Element && ev.target.closest(".notee, .detail-note"))) return;
      col.querySelectorAll(".detail-note").forEach((d) => d.remove());
      col.querySelectorAll(".notee[aria-expanded='true']").forEach((s) => s.setAttribute("aria-expanded", "false"));
    });
    col.addEventListener("keydown", (ev) => {
      const p = phraseDe(ev);
      if (p && (ev.key === "Enter" || ev.key === " ")) { ev.preventDefault(); ev.stopPropagation(); this.basculerNote(p); }
    });
  }

  // sous la ligne survolée de la phrase (au clavier, sous la dernière) ; sans place dessous, au-dessus
  montrerBulle(phrase, x, y) {
    if (phrase.getAttribute("aria-expanded") === "true") return this.cacherBulle();   // le détail ouvert dit la même chose
    const lignes = [...phrase.getClientRects()], { note, pourquoi } = this.choix.note, b = this.bulle;
    if (!lignes.length) return;
    let k = y == null ? lignes.length - 1 : lignes.findIndex((r) => y >= r.top - 2 && y <= r.bottom + 2);
    if (k < 0) k = 0;
    b.replaceChildren(el("b", { texte: note + "/10" }), el("span", { texte: pourquoi }));
    b.firstChild.style.color = couleurNote(note);
    b.hidden = false;
    const r = lignes[k], w = b.offsetWidth, h = b.offsetHeight, cx = x == null ? r.left + r.width / 2 : x;
    const dessus = y == null ? lignes[0].top : r.top;
    b.style.left = Math.max(8, Math.min(innerWidth - w - 8, cx - w / 2)) + "px";
    b.style.top = Math.max(8, r.bottom + 8 + h < innerHeight ? r.bottom + 8 : dessus - h - 8) + "px";
  }

  cacherBulle() { if (this.bulle) this.bulle.hidden = true; }

  basculerNote(phrase, x, y) {
    this.cacherBulle();
    const p = phrase.closest("p"), ouvert = p.nextElementSibling?.classList.contains("detail-note") ? p.nextElementSibling : null;
    phrase.setAttribute("aria-expanded", ouvert ? "false" : "true");
    if (ouvert) { ouvert.remove(); if (x != null) this.montrerBulle(phrase, x, y); return; }
    // mis en ordre comme dans les fiches (site/js/fiche.js, remplirDetail ; demande du 05/12/2026) : la note en grand, chaque
    // point perdu sur sa ligne, ce qu'on en sait, puis les sources repliées (« sources » de la note, si enjeux.json les donne)
    const { note, pourquoi, pertes, sources = [] } = this.choix.note;
    const chiffre = el("span", { class: "d-note", texte: String(note) }, el("small", { texte: "/10" }));
    chiffre.style.color = couleurNote(note);
    p.after(el("div", { class: "detail-note" },
      el("div", { class: "d-tete" }, chiffre, el("span", { class: "d-titre", texte: "Fiabilité" })),
      pertes.length ? [el("p", { class: "d-sous", texte: "Ce qui fait baisser la note" }), el("ul", { class: "d-pertes", "aria-label": "Ce qui fait baisser la note" },
        pertes.map(([n, quoi]) => el("li", {}, el("b", { texte: "−" + n }), el("span", { texte: quoi }))))] : [],
      el("p", { class: "d-sous", texte: "Ce qu'on en sait" }), el("p", { class: "d-resume", texte: pourquoi }),
      sources.length ? el("details", { class: "d-sources" }, el("summary", { texte: "Voir les sources" }),
        el("ul", {}, sources.map((s) => el("li", { html: s })))) : null));
    // la colonne défile jusqu'au détail quand il dépasse en bas, comme à l'ouverture d'une entrée (choisir)
    const col = this.colonne, d = p.nextElementSibling, bas = d.offsetTop + d.offsetHeight + 12 - col.clientHeight;
    if (bas > col.scrollTop) col.scrollTop = Math.min(bas, p.offsetTop - 8);
  }

  // les données d'un calque, chargées au premier clic sur son entrée seulement, gardées ensuite ; selon sa sorte :
  // aires { u, anneaux, traits } ; points { u, points: [lon, lat, classe…] } ; lignes { u, lieux: [lon, lat…],
  // paires: [a, b…] } (des arcs de grand cercle) ou { u, traits } (comme les aires) ; grille { u, lon0, lat0, lignes: [[classe, longueur…]…] }
  charger(c, def) {
    this.appli.charger("donnees/" + def.fichier).then((d) => {
      if (def.sorte === "points") {
        const p = [];
        for (let i = 0; i < d.points.length; i += 3) p.push([d.points[i] / d.u, d.points[i + 1] / d.u, d.points[i + 2]]);
        this.donnees[c] = p;
      } else if (def.sorte === "lignes") {
        // des paires de lieux (arcs de grand cercle) ou des traits déjà tracés (les traces des cyclones)
        const l = (i) => [d.lieux[2 * i] / d.u, d.lieux[2 * i + 1] / d.u], a = (d.traits || []).map((r) => decoder(r, d.u));
        for (let i = 0; i < (d.paires || []).length; i += 2) a.push(arc(l(d.paires[i]), l(d.paires[i + 1])));
        this.donnees[c] = a;
      } else if (def.sorte === "grille") this.donnees[c] = zonesDeCases(d, def.classes.length, false, empiler(def));
      else this.donnees[c] = { anneaux: (d.anneaux || []).map((r) => decoder(r, d.u)), traits: (d.traits || []).map((r) => decoder(r, d.u)) };
      this.cle = null;
      this.globe.rendre();
    }).catch((err) => console.error(err));
  }

  // À chaque dessin du globe : les calques de l'entrée choisie, seulement quand la vue a changé.
  maj(rp, g, cle) {
    if (cle === this.cle) return;
    this.cle = cle;
    this.disque.setAttribute("cx", g.cx); this.disque.setAttribute("cy", g.cy); this.disque.setAttribute("r", g.r);
    this.pNuit.setAttribute("d", this.actifs.includes("nuit") ? traceNuit(g, rp) : "");
    this.gAires.replaceChildren(); this.gMer.replaceChildren();
    // dessous les grilles, puis les aires, les lignes et les points par-dessus ; un chemin par classe de couleur
    const ORDRE = ["grille", "aires", "lignes", "points"];
    const actifs = this.actifs.filter((c) => this.cfg.calques[c] && this.donnees[c])
      .sort((a, b) => ORDRE.indexOf(this.cfg.calques[a].sorte) - ORDRE.indexOf(this.cfg.calques[b].sorte));
    for (const c of actifs) {
      const def = this.cfg.calques[c], op = def.opacite ?? 1;
      const d = this.donnees[c];
      // un voile sombre sur tout le globe, pour un calque qui se lit sur fond de nuit (les lumières)
      if (def.voile) this.gAires.append(svg("circle", { class: "voile", cx: g.cx, cy: g.cy, r: g.r, opacity: def.voile }));
      if (def.sorte === "aires") {
        this.gAires.append(svg("path", { fill: def.couleur, opacity: op, d: d.anneaux.map((pts) => traceAire(pts, rp, g)).join("") }));
        if (d.traits.length) this.gAires.append(svg("path", { class: "trait", stroke: def.couleur, d: d.traits.map((pts) => traceLigne(pts, rp, g)).join("") }));
      } else if (def.sorte === "grille") {
        // une carte des seules terres : ses chemins dans un groupe découpé une seule fois aux terres
        const hote = def.surMer ? this.gMer
          : def.surTerre ? this.gAires.appendChild(svg("g", { "clip-path": `url(#${this.d.id}-terres)` })) : this.gAires;
        // empilées (zonesDeCases) : les classes pleines, la transparence du calque sur leur groupe
        const dans = empiler(def) ? hote.appendChild(svg("g", { opacity: op })) : hote;
        traceZones(d, rp, g).forEach((s, i) => {
          if (s) dans.append(svg("path", { class: "aplat", fill: def.classes[i].couleur, opacity: empiler(def) ? 1 : op * (def.classes[i].opacite ?? 1), d: s }));
        });
      } else if (def.sorte === "lignes") {
        this.gAires.append(svg("path", { class: "ligne", stroke: def.couleur, opacity: op, "stroke-width": def.epaisseur ?? 1, d: d.map((pts) => traceLigne(pts, rp, g)).join("") }));
      } else if (def.sorte === "points") {
        const s = def.classes.map(() => "");
        for (const [lon, lat, k] of d) {
          const q = projeter(lon, lat, rp), cl = def.classes[k];
          if (q.z < 0.05 || !cl) continue;
          s[k] += tracePoint(g.cx + g.r * q.x, g.cy - g.r * q.y, cl.rayon, def.forme);
        }
        s.forEach((x, k) => {
          if (x) this.gAires.append(svg("path", { class: "point", fill: def.classes[k].couleur, opacity: op, d: x }));
        });
      }
    }
    // un projecteur plutôt qu'un cercle (demande de l'auteur, 06/12/2026) : le globe s'assombrit, sauf les zones, aux
    // bords adoucis ; dessiné seulement quand chaque zone est entière sur la face visible (pas pendant le début du vol)
    this.gZone.replaceChildren();
    if (this.zones) {
      const pts = this.zones.map((z) => cercle(z));
      const vues = pts.every((p) => p.every(([lon, lat]) => projeter(lon, lat, rp).z >= 0.02));
      if (vues) {
        const trous = pts.map((p) => traceLigne(p, rp, g) + "Z").join("");
        this.gZone.append(
          svg("defs", {},
            svg("filter", { id: "zone-flou", x: "-20%", y: "-20%", width: "140%", height: "140%" }, svg("feGaussianBlur", { stdDeviation: R1(g.r * 0.03) })),
            svg("mask", { id: "zone-masque", maskUnits: "userSpaceOnUse" },
              svg("circle", { cx: g.cx, cy: g.cy, r: g.r, fill: "#fff" }),
              svg("path", { d: trous, fill: "#000", filter: "url(#zone-flou)" }))),
          svg("circle", { class: "ombre", cx: g.cx, cy: g.cy, r: g.r, mask: "url(#zone-masque)" }));
      }
    }
    this.gReperes.replaceChildren();
    if (this.actifs.includes("reperes") && this.choix) for (const m of this.choix.reperes || []) {
      const q = projeter(m.lon, m.lat, rp);
      if (q.z < 0.2) continue;
      const x = R1(g.cx + g.r * q.x), y = R1(g.cy - g.r * q.y);
      this.gReperes.append(svg("circle", { cx: x, cy: y, r: 10 }),
        svg("text", { x: m.gauche ? x - 15 : x + 15, y: y + 4.5, "text-anchor": m.gauche ? "end" : "start", texte: m.texte }));
    }
  }
}
