// Le globe des paliers « La planète » à « Le département » : la Terre vue de loin (projection orthographique),
// dessinée en SVG et recalculée à chaque mouvement. Seul le globe garde à la fois les vraies surfaces et les vraies formes.
// Repris des planches de la maquette (L-globe, M-globe et leurs dérivées Europe, France, région, département).
// Sauf « Les États », à plat depuis le 26/11/2026 (demande de l'auteur, « une carte à plat comme France et Europe ») :
// une carte rectangulaire qui garde les vraies surfaces (les formes s'écrasent vers les pôles), la même que l'image du
// sommaire depuis le 24/12/2026 ; voir aPlat().
import { el, svg, boutonFermer, borne, calme, repere } from "./outils.js";
import { fichePays, cacherAide } from "./pays.js";
// les dessins de « La Terre » (terre-dessins.js) : chargés par l'accueil pour ce seul écran et passés dans
// appli.DessinsTerre (06/12/2026), pour ne plus peser sur la première page

const D = Math.PI / 180;


// Un contour : [lon, lat, puis les écarts] en 1/u de degré, à partir de la case `debut`. On ajoute des points tous les
// `pas` degrés pour que les longs côtés suivent la courbure du globe. Renvoie les points sur la sphère, en 3D.
function contour(r, debut, u, pas) {
  const pts = points(r, debut, u, pas), v = new Float64Array(pts.length * 3);
  for (let i = 0; i < pts.length; i++) {
    const l = pts[i][0] * D, p = pts[i][1] * D, c = Math.cos(p);
    v[3 * i] = c * Math.cos(l); v[3 * i + 1] = c * Math.sin(l); v[3 * i + 2] = Math.sin(p);
  }
  return v;
}
function points(r, debut, u, pas) {
  let x = r[debut], y = r[debut + 1];
  const ll = [[x / u, y / u]];
  for (let i = debut + 2; i < r.length; i += 2) { x += r[i]; y += r[i + 1]; ll.push([x / u, y / u]); }
  const pts = [];
  for (let i = 0; i < ll.length; i++) {
    const a = ll[i], b = ll[(i + 1) % ll.length];
    pts.push(a);
    if (Math.abs(a[1]) > 89.9 && Math.abs(b[1]) > 89.9) continue;
    const n = Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])) / pas);
    for (let k = 1; k < n; k++) pts.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
  }
  return pts;
}

// ---- La carte à plat : la projection cylindrique équivalente aux parallèles de 37,5° (Hobo-Dyer), choisie pour le
// sommaire puis pour cet écran (24/12/2026 ; Equal Earth avant). Méridien central 0°, là où Natural Earth coupe ses
// contours : aucun pays n'y est coupé en deux.
// Renvoie x de -2,4924 à 2,4924 et y de -1,2605 à 1,2605 (à multiplier par l'échelle, vue.r).
const P0 = Math.cos(37.5 * D);
export const LARGEUR_PLAT = Math.PI * P0;
export function aPlat(lon, lat) {
  return { x: lon * D * P0, y: Math.sin(lat * D) / P0 };
}
// les tons des pays, un par code, les mêmes que sur l'image du sommaire (outils/maquette/accueil/visuels-faire.mjs)
const TONS = ["#b3b994", "#a9b08c", "#9fa782", "#aeb18a"], ton = (c) => TONS[[...c].reduce((s, x) => s * 31 + x.charCodeAt(0), 7) % 4];
// un contour projeté une fois pour toutes (la carte ne tourne pas) : [x, y, x, y…]
function contourPlat(r, debut, u, pas) {
  const pts = points(r, debut, u, pas), v = new Float64Array(pts.length * 2);
  pts.forEach(([lon, lat], i) => { const p = aPlat(lon, lat); v[2 * i] = p.x; v[2 * i + 1] = p.y; });
  return v;
}
function tracePlat(v, g) {
  let s = "";
  for (let k = 0; k < v.length; k += 2) s += (k ? "L" : "M") + Math.round((g.cx + g.r * v[k]) * 10) / 10 + " " + Math.round((g.cy - g.r * v[k + 1]) * 10) / 10;
  return s + "Z";
}
// le bord de la carte : un rectangle aux coins arrondis, d'un pôle à l'autre
export function bordPlat(g) {
  const n = (v) => Math.round(v * 10) / 10, l = n(g.r * LARGEUR_PLAT), h = n(g.r / P0), c = n(g.r * .13), a = `a${c} ${c} 0 0 1 `;
  return `M${n(g.cx - l + c)} ${n(g.cy - h)}h${n(2 * (l - c))}${a}${c} ${c}v${n(2 * (h - c))}${a}${-c} ${c}h${n(-2 * (l - c))}${a}${-c} ${-c}v${n(-2 * (h - c))}${a}${c} ${-c}Z`;
}
// les lignes de la grille, tous les 30 degrés
function grillePlat(g) {
  const n = (v) => Math.round(v * 10) / 10, l = g.r * LARGEUR_PLAT, h = g.r / P0;
  let s = "";
  for (let lon = -150; lon <= 150; lon += 30) s += `M${n(g.cx + g.r * aPlat(lon, 0).x)} ${n(g.cy - h)}v${n(2 * h)}`;
  for (let lat = -60; lat <= 60; lat += 30) s += `M${n(g.cx - l)} ${n(g.cy - g.r * aPlat(0, lat).y)}h${n(2 * l)}`;
  return s;
}

// ---- Le style des images du sommaire, repris sur « La Terre », « L'Europe » et « La France » (24/12/2026, demande de
// l'auteur : les mêmes dessins des deux côtés ; outils/maquette/accueil/visuels-faire.mjs) : une grille fine, la mer plus
// claire le long des côtes, une ombre sous les terres et un trait de côte. grille : son pas, en degrés ; lueurs :
// [épaisseur, opacité] ; ombre : son décalage ; cote : l'épaisseur du trait. Épaisseurs en pixels de la scène, à
// l'échelle de chaque image.
const STYLES = {
  planete: { grille: 20, lueurs: [[21, .06], [11.5, .1], [4.6, .15]], trait: "#59634a", cote: 2.8 },
  europe: { grille: 5, lueurs: [[43, .05], [28, .07], [15, .1], [6.4, .16]], ombre: [1.9, 3.8], trait: "#4f5a3f", cote: 2.8 },
  france: { grille: 2, lueurs: [[50, .05], [32, .07], [17.6, .1], [7.4, .16]], ombre: [2.2, 4.4], trait: "#4f5a3f", cote: 3.2 }
};
// la peinture de la mer de l'Europe et de la France : la place qu'elle couvre autour de la scène, et sa réduction
const MER = { x: -500, y: -300, l: 2280, h: 1400, k: .5 };
// les tons des régions, les mêmes que sur l'image du sommaire
const TONS_REGIONS = ["#d6d8b8", "#cdd0ad", "#c4c8a2", "#d2d1ac"];
// Les méridiens et les parallèles, en points sur la sphère
function lignesGrille(pas) {
  const l = [], p = (lon, lat) => [Math.cos(lat * D) * Math.cos(lon * D), Math.cos(lat * D) * Math.sin(lon * D), Math.sin(lat * D)];
  for (let lon = -180; lon < 180; lon += pas) l.push(Array.from({ length: 61 }, (_, i) => p(lon, -90 + i * 3)));
  for (let lat = -90 + pas; lat < 90; lat += pas) l.push(Array.from({ length: 121 }, (_, i) => p(-180 + i * 3, lat)));
  return l;
}
// leur tracé : seulement ce qui est devant, et dans la fenêtre (avec de la marge)
function traceGrille(lignes, rp, g) {
  const { c, e, n } = rp;
  let s = "";
  for (const l of lignes) {
    let leve = true;
    for (const [X, Y, Z] of l) {
      const x = g.cx + g.r * (X * e[0] + Y * e[1] + Z * e[2]), y = g.cy - g.r * (X * n[0] + Y * n[1] + Z * n[2]);
      if (X * c[0] + Y * c[1] + Z * c[2] < 0 || x < -900 || x > 2180 || y < -700 || y > 1500) { leve = true; continue; }
      s += (leve ? "M" : "L") + Math.round(x * 10) / 10 + " " + Math.round(y * 10) / 10;
      leve = false;
    }
  }
  return s;
}

// Les côtes seules : les bords qui n'appartiennent qu'à un contour (une frontière est le bord de deux pays). Les lueurs
// et le trait de côte ne suivent qu'elles : le long des frontières ils ne se verraient pas, et le globe saccaderait quand
// on le fait glisser (mesuré le 24/12/2026 : 265 ms par image au lieu de 17). Renvoie des lignes [x, y, z…] sur la sphère.
function cotesSeules(anneaux) {
  const cle = (v, i) => Math.round(v[3 * i] * 1e5) + "," + Math.round(v[3 * i + 1] * 1e5) + "," + Math.round(v[3 * i + 2] * 1e5);
  const vus = new Map(), bords = anneaux.map((v) => {
    const n = v.length / 3, c = Array.from({ length: n }, (_, i) => cle(v, i));
    return c.map((k, i) => { const q = c[(i + 1) % n], b = k < q ? k + "|" + q : q + "|" + k; vus.set(b, (vus.get(b) || 0) + 1); return b; });
  });
  const lignes = [];
  anneaux.forEach((v, a) => {
    const n = v.length / 3;
    let l = null;
    for (let i = 0; i < n; i++) {
      if (vus.get(bords[a][i]) > 1) { l = null; continue; }
      const j = (i + 1) % n;
      if (!l) lignes.push(l = [v[3 * i], v[3 * i + 1], v[3 * i + 2]]);
      l.push(v[3 * j], v[3 * j + 1], v[3 * j + 2]);
    }
  });
  return lignes;
}
// leur tracé : ce qui est devant et dans la fenêtre (avec de la marge), sans les points à moins de `pas` pixels du précédent
function traceCotes(lignes, rp, g, pas) {
  const { c, e, n } = rp, p2 = pas * pas;
  let s = "";
  for (const v of lignes) {
    let leve = true, px = 0, py = 0;
    for (let k = 0; k < v.length; k += 3) {
      const X = v[k], Y = v[k + 1], Z = v[k + 2], x = g.cx + g.r * (X * e[0] + Y * e[1] + Z * e[2]), y = g.cy - g.r * (X * n[0] + Y * n[1] + Z * n[2]);
      if (X * c[0] + Y * c[1] + Z * c[2] < 0 || x < -500 || x > 1780 || y < -300 || y > 1100) { leve = true; continue; }
      if (!leve && k + 3 < v.length && (x - px) * (x - px) + (y - py) * (y - py) < p2) continue;
      s += (leve ? "M" : "L") + Math.round(x * 10) / 10 + " " + Math.round(y * 10) / 10;
      leve = false; px = x; py = y;
    }
  }
  return s;
}

// Le tracé SVG d'un contour vu depuis (lon, lat). Un point caché derrière est ramené sur le bord du globe.
function trace(v, rp, g) {
  const { c, e, n } = rp, m = v.length / 3;
  let s = "", vus = 0, px = 0, py = 1;
  for (let k = 0; k < m; k++) {
    const X = v[3 * k], Y = v[3 * k + 1], Z = v[3 * k + 2];
    let x = X * e[0] + Y * e[1] + Z * e[2];
    let y = X * n[0] + Y * n[1] + Z * n[2];
    const z = X * c[0] + Y * c[1] + Z * c[2];
    if (z < 0) {
      const h = Math.hypot(x, y);
      if (h > 1e-9) { x /= h; y /= h; } else { x = px; y = py; }
    } else vus++;
    px = x; py = y;
    s += (k ? "L" : "M") + Math.round((g.cx + g.r * x) * 10) / 10 + " " + Math.round((g.cy - g.r * y) * 10) / 10;
  }
  return vus ? s + "Z" : "";
}

// Un contour en degrés [[lon, lat]…], et le test « ce point est-il dedans ? » (on compte les côtés traversés).
function enDegres(r, u) {
  let x = r[0], y = r[1];
  const ll = [[x / u, y / u]];
  for (let i = 2; i < r.length; i += 2) { x += r[i]; y += r[i + 1]; ll.push([x / u, y / u]); }
  return ll;
}
function dedans(lon, lat, ll) {
  let vrai = false;
  for (let i = 0, j = ll.length - 1; i < ll.length; j = i++) {
    const [xi, yi] = ll[i], [xj, yj] = ll[j];
    if ((yi > lat) !== (yj > lat) && lon < (xj - xi) * (lat - yi) / (yj - yi) + xi) vrai = !vrai;
  }
  return vrai;
}

function projeter(lon, lat, rp) {
  const p = lat * D, q = lon * D, { c, e, n } = rp;
  const X = Math.cos(p) * Math.cos(q), Y = Math.cos(p) * Math.sin(q), Z = Math.sin(p);
  return { x: X * e[0] + Y * e[1] + Z * e[2], y: X * n[0] + Y * n[1] + Z * n[2], z: X * c[0] + Y * c[1] + Z * c[2] };
}

const a = (item, f) => item.f.indexOf(f) >= 0;
const lisse = (k) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);

// Les deux os seuls, sans le rond : sur le globe (ICONES.os).
export const OS = '<line x1="8.20" y1="17.00" x2="18.00" y2="12.60" stroke="#f6d99a" stroke-width="1.90" stroke-linecap="round"></line><circle cx="8.32" cy="18.13" r="1.50" fill="#f6d99a"></circle><circle cx="7.44" cy="16.16" r="1.50" fill="#f6d99a"></circle><circle cx="8.66" cy="16.80" r="0.93" fill="#ddb877"></circle><circle cx="18.76" cy="13.44" r="1.50" fill="#f6d99a"></circle><circle cx="17.88" cy="11.47" r="1.50" fill="#f6d99a"></circle><circle cx="17.54" cy="12.80" r="0.93" fill="#ddb877"></circle><line x1="16.90" y1="7.40" x2="14.60" y2="20.40" stroke="#f6d99a" stroke-width="1.90" stroke-linecap="round"></line><circle cx="15.90" cy="6.87" r="1.50" fill="#f6d99a"></circle><circle cx="18.02" cy="7.24" r="1.50" fill="#f6d99a"></circle><circle cx="16.81" cy="7.89" r="0.93" fill="#ddb877"></circle><circle cx="13.48" cy="20.56" r="1.50" fill="#f6d99a"></circle><circle cx="15.60" cy="20.93" r="1.50" fill="#f6d99a"></circle><circle cx="14.69" cy="19.91" r="0.93" fill="#ddb877"></circle>';

// Les petits objets de l'écran « Les États » (28/12/2026) : posés dans la mer, sans rond autour, dessinés pour Monde, un
// par fiche ; la moitié droite plus foncée, comme les dessins de « La Terre ». Leur nom au survol.
const objet = (formes) => () => {
  const s = svg("svg", { class: "ic", viewBox: "0 0 56 56", width: 56, height: 56, "aria-hidden": "true" });
  s.innerHTML = '<g stroke="#20242b" stroke-width="1.2" stroke-linejoin="round" stroke-linecap="round">' + formes + "</g>";
  return s;
};
const OBJETS = {
  // un tampon de bois sur sa feuille, et la marque qu'il vient d'y laisser (« Qu'est-ce qu'un État ? »)
  tampon: objet('<path d="M3 41 L34 33 L53 45 L20 54 Z" fill="#f4f0e4"></path>' +
    '<path d="M31 46.5 L38 44.7 M34.5 49 L43 46.8" fill="none" stroke="#9aa0a6" stroke-width="1.3"></path>' +
    '<ellipse cx="40" cy="40.8" rx="7" ry="3.8" fill="none" stroke="#b23c33" stroke-width="1.3"></ellipse>' +
    '<ellipse cx="40" cy="40.8" rx="4.4" ry="2.2" fill="none" stroke="#b23c33" stroke-width=".9"></ellipse>' +
    '<path d="M38.4 40.2 H41.6 M37.8 41.6 H42.2" fill="none" stroke="#b23c33" stroke-width=".8"></path>' +
    '<path d="M9 38.5 H29 V42 Q19 44.5 9 42 Z" fill="#8e332c"></path>' +
    '<path d="M8 30 H30 V38.5 Q19 41 8 38.5 Z" fill="#c38a54"></path><path d="M19 30 H30 V38.5 Q25 39.7 19 39.8 Z" fill="#96622f" stroke="none"></path>' +
    '<path d="M15.5 30 Q18 24 16.5 20 H21.5 Q20 24 22.5 30 Z" fill="#b57b45"></path>' +
    '<circle cx="19" cy="13.5" r="7.6" fill="#cd9660"></circle><path d="M19 5.9 A7.6 7.6 0 0 1 19 21.1 Z" fill="#a06b36" stroke="none"></path>' +
    '<circle cx="19" cy="13.5" r="7.6" fill="none"></circle>'),
  // un pupitre et ses deux micros, d'où l'on parle au nom d'un pays (« Comment un pays est gouverné »)
  pupitre: objet('<path d="M23.5 23 C23.5 18 22 15.5 19.5 13.5 M32.5 23 C32.5 18 34 15.5 36.5 13.5" fill="none" stroke="#20242b" stroke-width="3"></path>' +
    '<path d="M23.5 23 C23.5 18 22 15.5 19.5 13.5 M32.5 23 C32.5 18 34 15.5 36.5 13.5" fill="none" stroke="#c9ced6" stroke-width="1.3"></path>' +
    '<circle cx="16.8" cy="10.6" r="4.9" fill="#3a3f47"></circle><circle cx="39.2" cy="10.6" r="4.9" fill="#3a3f47"></circle>' +
    '<path d="M14 9.4 Q14.8 7.4 17 7.2 M36.4 9.4 Q37.2 7.4 39.4 7.2" fill="none" stroke="#aab1bc" stroke-width="1.3"></path>' +
    '<path d="M18.2 16 L22 12.3 M37.8 16 L34 12.3" fill="none" stroke="#e8b84a" stroke-width="2.2"></path>' +
    '<path d="M16 28 H40 L36.5 49 H19.5 Z" fill="#c38a54"></path><path d="M28 28 H40 L36.5 49 H28 Z" fill="#96622f" stroke="none"></path>' +
    '<path d="M22 33 H34 L32.6 44 H23.4 Z" fill="none" stroke="#f0d3a8" stroke-width="1.2"></path>' +
    '<path d="M13 49 H43 V54 H13 Z" fill="#96622f"></path>' +
    '<path d="M11 22.5 H45 L42 28.5 H14 Z" fill="#d9a56c"></path>'),
  // une borne de pierre au bord d'une limite marquée au sol, sans pays ni drapeau (« Territoires et frontières »)
  borne: objet('<path d="M2 45 Q28 34 54 45 Q28 59 2 45 Z" fill="#8c9a5a"></path>' +
    '<path d="M4 45.6 H13 M43 45.6 H52" fill="none" stroke="#f4f0e4" stroke-width="2.4" stroke-dasharray="3.4 3"></path>' +
    '<path d="M16.5 24 L33 24 L34.5 49 Q25 50.5 15.5 49 Z" fill="#c4bcac"></path>' +
    '<path d="M33 24 L40.5 17.5 L42 43.5 L34.5 49 Z" fill="#8f8779"></path>' +
    '<path d="M16.5 24 L24 17.5 L40.5 17.5 L33 24 Z" fill="#e2dccf"></path>' +
    '<path d="M20.5 20.8 H36.5" fill="none" stroke="#b23c33" stroke-width="2.2"></path>' +
    '<path d="M16.3 28.5 L33.3 28.5 L40.8 22.2" fill="none" stroke="#6f685b" stroke-width=".9"></path>' +
    '<path d="M31 29 L28.5 33.5 L30 36.5 L28.5 40" fill="none" stroke="#6f685b" stroke-width=".9"></path>' +
    '<path d="M20 34 h.1 M24 42 h.1 M22 38.5 h.1 M28 45 h.1 M19.5 45 h.1 M37 30 h.1 M39 38 h.1 M36 43 h.1" fill="none" stroke="#7d7566" stroke-width="1.6"></path>' +
    '<path d="M13.5 50 L11.5 44.5 M15.5 50.5 L15.5 43.5 M17 50.5 L20 46 M35 50 L33.5 45.5 M37.5 49 L38.5 42.5 M39 48.5 L42.5 44" fill="none" stroke="#56632f" stroke-width="1.5"></path>')
};

// Les icônes posées sur le globe. Le fossile (demandes du 25/11/2026) : une coquille enroulée avec ses côtes, comme celle
// des ammonites, au trait blanc dans un rond marron foncé au contour plus foncé encore (25/11/2026, après
// des essais d'os et d'image sans rond), centrée ; dessinée pour Monde (spirale calculée, outils/maquette/os/).
// C'est un symbole des fossiles : il marque le lieu, ce n'est pas le fossile trouvé là.
const ICONES = {
  ...OBJETS,
  // Deux os croisés, beiges, dans le même rond marron (25/11/2026, tard : « mets les os ») ; dessinés pour Monde
  // d'après l'idée d'une image qu'il a envoyée (outils/maquette/os/humain.html). La coquille, ci-dessous, reste en réserve.
  os: () => {
    const s = svg("svg", { class: "ic", viewBox: "0 0 28 28", width: 32, height: 32, "aria-hidden": "true" });
    s.innerHTML = '<circle cx="14" cy="14" r="12.5" fill="#5c412c" stroke="#3d2a1d" stroke-width="1.5"></circle>' + OS;
    return s;
  },
  coquille: () => {
    const s = svg("svg", { class: "ic", viewBox: "0 0 28 28", width: 32, height: 32, "aria-hidden": "true" });
    s.innerHTML = '<circle cx="14" cy="14" r="12.5" fill="#5c412c" stroke="#3d2a1d" stroke-width="1.5"></circle>' +
      '<path d="M17.52 14.61 L17.54 14.67 L17.56 14.73 L17.58 14.80 L17.60 14.87 L17.61 14.94 L17.61 15.01 L17.61 15.08 L17.61 15.16 L17.60 15.23 L17.58 15.31 L17.56 15.38 L17.54 15.46 L17.51 15.53 L17.47 15.61 L17.43 15.68 L17.39 15.75 L17.33 15.82 L17.28 15.88 L17.22 15.95 L17.15 16.00 L17.08 16.06 L17.00 16.11 L16.92 16.16 L16.84 16.20 L16.75 16.24 L16.66 16.27 L16.56 16.30 L16.46 16.32 L16.36 16.34 L16.26 16.34 L16.15 16.34 L16.04 16.34 L15.93 16.33 L15.83 16.31 L15.72 16.28 L15.61 16.24 L15.50 16.20 L15.39 16.15 L15.29 16.09 L15.19 16.02 L15.09 15.95 L14.99 15.87 L14.90 15.78 L14.82 15.69 L14.74 15.58 L14.66 15.47 L14.59 15.36 L14.53 15.23 L14.47 15.11 L14.43 14.97 L14.39 14.84 L14.35 14.69 L14.33 14.55 L14.32 14.40 L14.32 14.24 L14.33 14.09 L14.34 13.93 L14.37 13.77 L14.41 13.62 L14.46 13.46 L14.52 13.30 L14.60 13.15 L14.68 13.00 L14.77 12.85 L14.88 12.71 L15.00 12.57 L15.12 12.44 L15.26 12.31 L15.41 12.19 L15.57 12.08 L15.73 11.98 L15.91 11.89 L16.09 11.81 L16.29 11.74 L16.49 11.68 L16.69 11.64 L16.90 11.61 L17.12 11.59 L17.34 11.58 L17.56 11.59 L17.79 11.62 L18.02 11.66 L18.25 11.71 L18.47 11.78 L18.70 11.87 L18.92 11.97 L19.14 12.09 L19.36 12.23 L19.56 12.38 L19.76 12.55 L19.96 12.73 L20.14 12.93 L20.31 13.14 L20.47 13.37 L20.62 13.61 L20.75 13.86 L20.87 14.13 L20.97 14.41 L21.06 14.69 L21.12 14.99 L21.17 15.30 L21.20 15.61 L21.21 15.93 L21.20 16.25 L21.16 16.58 L21.11 16.91 L21.03 17.24 L20.93 17.57 L20.80 17.89 L20.65 18.22 L20.48 18.53 L20.29 18.84 L20.07 19.15 L19.83 19.44 L19.57 19.72 L19.28 19.98 L18.97 20.23 L18.65 20.46 L18.30 20.68 L17.94 20.87 L17.55 21.04 L17.15 21.19 L16.74 21.32 L16.31 21.42 L15.87 21.49 L15.42 21.53 L14.96 21.55 L14.49 21.53 L14.02 21.49 L13.54 21.41 L13.06 21.30 L12.59 21.15 L12.11 20.97 L11.65 20.76 L11.19 20.52 L10.74 20.24 L10.30 19.93 L9.88 19.58 L9.47 19.20 L9.09 18.79 L8.73 18.35 L8.39 17.88 L8.07 17.38 L7.79 16.86 L7.54 16.30 L7.32 15.73 L7.14 15.13 L6.99 14.51 L6.88 13.87 L6.82 13.22 L6.79 12.56 L6.81 11.88 L6.87 11.20 L6.98 10.51 L7.14 9.82 L7.35 9.13 L7.60 8.45 L7.90 7.77 L8.25 7.10 L8.65 6.45" fill="none" stroke="#eef0f2" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"></path><path d="M8.65 6.45 L14.74 12.90" fill="none" stroke="#eef0f2" stroke-width="1.35" stroke-linecap="round"></path><path d="M13.61 12.95 Q11.03 10.77 8.09 9.46 M13.41 14.09 Q10.50 12.99 7.54 12.76 M13.60 15.15 Q10.73 15.08 8.08 15.79 M14.09 16.01 Q11.57 16.84 9.48 18.27 M14.78 16.61 Q12.84 18.11 11.47 20.00 M15.56 16.92 Q14.34 18.82 13.72 20.89 M16.34 16.95 Q15.86 18.98 15.96 20.97 M17.03 16.73 Q17.23 18.65 17.94 20.35 M17.56 16.33 Q18.33 17.94 19.46 19.20 M17.90 15.82 Q19.06 16.98 20.44 17.73 M18.04 15.27 Q19.41 15.93 20.84 16.16" fill="none" stroke="#eef0f2" stroke-width=".75" stroke-linecap="round" opacity=".9"></path>';
    return s;
  }
};

export class Globe {
  constructor(couche, cfg, donnees, appli) {
    this.couche = couche; this.cfg = cfg; this.g = cfg.globe; this.appli = appli;
    // l'écran « La Terre » par enjeux (04/12/2026) : le globe au milieu de la place entre la réglette et la colonne
    if (cfg.enjeuxDonnees) this.g = { ...cfg.globe, cx: cfg.enjeuxDonnees.cx };
    this.planete = cfg.type === "terres";
    this.plat = !!cfg.plat;                          // une carte à plat (Les États) : rien ne tourne, vue.r est l'échelle
    this.etire = this.plat ? LARGEUR_PLAT : 1;       // la demi-largeur de la carte, en vue.r (pour placeLecteur)
    const dep = appli.depart || {};
    this.etat = {
      lon: dep.lon ?? this.g.lon, lat: dep.lat ?? this.g.lat,
      auto: !!this.g.tourne && !calme(), calque: null, choix: null,
      institutions: !!cfg.paris, outremer: false
    };
    // le point de vue : centre et rayon du globe à l'écran (ceux du palier, sauf pendant le vol qui y mène)
    this.vue = { cx: this.g.cx, cy: this.g.cy, r: this.g.r };
    this.id = "g" + Math.random().toString(36).slice(2, 8);
    this.preparer(donnees);
    this.construire();
    if (appli.depuis && !calme() && !this.plat) this.voler(appli.depuis);
    else {
      this.rendre();                                 // le premier dessin tout de suite, sans attendre l'image suivante
      if (this.etat.auto) this.lancer();
    }
  }

  // Le point de vue actuel, pour que le palier suivant parte d'exactement la même image.
  // (une carte à plat n'en donne pas : on y plonge et on en sort comme vers la ville)
  etatVue() {
    if (this.plat) return null;
    return { lon: this.etat.lon, lat: this.etat.lat, ...this.vue };
  }

  // Le vrai zoom d'un palier à l'autre : on part de l'image du palier quitté (même globe, même projection) et on glisse
  // jusqu'à celle de ce palier. En descendant, on se déplace d'abord, puis on grossit ; en remontant, l'inverse.
  // Le rayon change sur une échelle logarithmique, pour que chaque doublement prenne le même temps.
  voler(d) {
    const g = this.g, but = { lon: this.etat.lon, lat: this.etat.lat };
    const dlon = ((but.lon - d.lon) % 360 + 540) % 360 - 180;
    const lr0 = Math.log(d.r), lr1 = Math.log(g.r), descend = lr1 > lr0;
    const duree = Math.min(1600, 500 + 300 * Math.abs(lr1 - lr0) / Math.LN2);
    const pose = (k) => {
      const fp = lisse(borne(descend ? k / 0.7 : (k - 0.3) / 0.7, 0, 1));
      const fr = lisse(borne(descend ? (k - 0.3) / 0.7 : k / 0.7, 0, 1));
      this.etat.lon = d.lon + dlon * fp;
      this.etat.lat = d.lat + (but.lat - d.lat) * fp;
      this.vue = { cx: d.cx + (g.cx - d.cx) * fp, cy: d.cy + (g.cy - d.cy) * fp, r: Math.exp(lr0 + (lr1 - lr0) * fr) };
      this.majDisque();
      this.rendre();
    };
    // la fin arrive aussi par la minuterie, si l'onglet est caché et que les images ne viennent plus
    const finir = () => {
      if (!this.enVol) return;
      this.enVol = false;
      delete this.couche.dataset.vol;
      cancelAnimationFrame(this.vol);
      clearTimeout(this.secours);
      pose(1);
      this.etat.lon = but.lon;
      this.vue = { cx: g.cx, cy: g.cy, r: g.r };
      this.majDisque();
      this.rendre();
      if (this.etat.auto) this.lancer();
    };
    const t0 = performance.now();
    const pas = () => {
      const k = (performance.now() - t0) / duree;
      if (k >= 1) { finir(); return; }
      pose(k);
      this.vol = requestAnimationFrame(pas);
    };
    this.enVol = true;
    this.couche.dataset.vol = "1";                  // le palier est en train d'arriver (les clics attendent)
    pose(0);
    this.vol = requestAnimationFrame(pas);
    this.secours = setTimeout(finir, duree + 400);
  }

  // Le disque du globe (mer, lumière, bord) suit le point de vue.
  majDisque() {
    if (this.plat) {
      const d = bordPlat(this.vue);
      for (const p of [...this.disque, this.decoupe]) p.setAttribute("d", d);
      this.grille.setAttribute("d", grillePlat(this.vue));
      return;
    }
    const { cx, cy, r } = this.vue;
    for (const c of this.disque) {
      c.setAttribute("cx", cx); c.setAttribute("cy", cy);
      c.setAttribute("r", c.dataset.marge ? r + Number(c.dataset.marge) : r);
    }
    if (this.decoupe) { this.decoupe.setAttribute("cx", cx); this.decoupe.setAttribute("cy", cy); this.decoupe.setAttribute("r", r); }
  }

  preparer(donnees) {
    if (this.planete) {
      this.anneaux = donnees.map((r) => ({ glace: r[0] === 1, v: contour(r, 1, 20, 1.5) }));
      this.lignesCotes = cotesSeules(this.anneaux.filter((an) => !an.glace).map((an) => an.v));
      this.lieux = this.cfg.lieux.map((l) => ({ ...l }));
      return;
    }
    const u = donnees.u || 20, faire = this.plat ? contourPlat : contour;
    this.items = donnees.pays.map((p, i) => ({ i, code: p[0], nom: p[1], f: p[2], anneaux: p[4].map((r) => faire(r, 0, u, 1)) }));
    // Les étiquettes posées sur le globe : les lieux du palier, Paris, les outre-mer, le nom des régions ou des départements.
    const lieux = (this.cfg.lieux || []).map((l) => ({ ...l, sorte: "sujet" }));
    // Paris porte le mot « Capitale », comme les exemples portent « Région » et « Département » (demande du 24/11/2026)
    if (this.cfg.paris) lieux.push({ nom: this.cfg.paris.etiquette || "Paris", lon: this.cfg.paris.lon, lat: this.cfg.paris.lat, sorte: "paris", gauche: this.cfg.paris.gauche });
    if (this.cfg.outremer) for (const [nom, lon, lat] of this.appli.territoires) lieux.push({ nom, lon, lat, sorte: "territoire", gauche: nom === "Saint-Martin" });
    if (donnees.decoupage) this.preparerDecoupage(donnees.decoupage, lieux);
    if (!this.plat) {
      // autour de la France, les côtes des voisins, puis celles des régions (deux sources, comptées à part)
      const de = (groupe) => cotesSeules(this.items.filter((it) => it.groupe === groupe).flatMap((it) => it.anneaux));
      this.lignesCotes = [...de(undefined), ...(donnees.decoupage ? de("region") : [])];
    }
    this.lieux = lieux;
    // les fiches des pays, prêtes avant le premier clic
    this.appli.charger("donnees/pays.json").then((d) => { this.pays = d; }, () => {});
  }

  // Les pays trop petits à l'écran pour la souris (Luxembourg, Monaco, les îles des Antilles ou du Pacifique) : un rond
  // invisible posé sur chacun ; là où ces ronds se touchent, c'est le pays le plus proche de la souris qui compte.
  preparerCibles(groupe) {
    this.cibles = [];
    for (const it of this.items) {
      if (it.groupe || it === this.france) continue;
      const pas = this.plat ? 2 : 3, v = it.anneaux.reduce((a, b) => (b.length > a.length ? b : a)), n = v.length / pas;
      const min = [9, 9, 9], max = [-9, -9, -9];
      for (let k = 0; k < v.length; k++) { min[k % pas] = Math.min(min[k % pas], v[k]); max[k % pas] = Math.max(max[k % pas], v[k]); }
      if (!n || Math.max(...max.slice(0, pas).map((m, k) => m - min[k])) * this.g.r > 11) continue;
      this.cibles.push({ i: it.i, c: max.slice(0, pas).map((m, k) => (m + min[k]) / 2), el: groupe.appendChild(svg("rect", { class: "cible", width: 14, height: 14, rx: 7, "data-i": it.i })) });
    }
  }

  placerCibles(rp, g) {
    for (const t of this.cibles) {
      const [X, Y, Z] = t.c, sc = (u) => X * u[0] + Y * u[1] + Z * u[2];
      const devant = this.plat || sc(rp.c) > .05;
      t.x = g.cx + g.r * (this.plat ? X : sc(rp.e)); t.y = g.cy - g.r * (this.plat ? Y : sc(rp.n));
      t.el.setAttribute("visibility", devant ? "visible" : "hidden");
      if (devant) { t.el.setAttribute("x", Math.round(t.x * 10) / 10 - 7); t.el.setAttribute("y", Math.round(t.y * 10) / 10 - 7); }
      t.devant = devant;
    }
  }

  // ---- Les régions et les départements, tous ensemble sur la France (choix du 24/11/2026) ----
  // Une région et un département pris en exemple, comme la ville type, portent les fiches de leur échelle.
  preparerDecoupage(d, lieux) {
    const cfg = this.cfg.decoupage;
    // un exemple sans fiche montrée (cfg.*.masque, voir filtrer() dans accueil.js) n'est ni coloré ni étiqueté
    const avecRegion = !cfg.region.masque, avecDep = !cfg.departement.masque;
    const nouveau = (z, u, groupe) => {
      const it = { i: this.items.length, code: z[0], nom: z[1], f: z[2], groupe, anneaux: z[4].map((r) => contour(r, 0, u, 1)) };
      this.items.push(it);
      return it;
    };
    // les régions : leurs limites en trait épais, et leurs contours en degrés pour savoir où tombe chaque département
    // un ton par région, comme sur l'image du sommaire (les outre-mer, loin du centre, ne comptent pas dans la suite)
    let rang = 0;
    const regions = d.regions.zones.map((z) => {
      const it = nouveau(z, d.regions.u || 20, "region"), [lon, lat] = enDegres(z[4][0], d.regions.u || 20)[0];
      it.ton = TONS_REGIONS[Math.hypot(lon - this.g.lon, lat - this.g.lat) < 20 ? (rang++ * 7) % 4 : 1];
      it.exemple = avecRegion && it.nom === cfg.region.nom;
      return { it, ll: z[4].map((r) => enDegres(r, d.regions.u || 20)) };
    });
    const etiq = new Map(d.departements.etiq.map((e) => [e[0], e]));
    for (const z of d.departements.zones) {
      const it = nouveau(z, d.departements.u || 20, "departement");
      const e = etiq.get(it.nom.replace(/ \(.*\)$/, ""));         // « Loiret (45) » a pour étiquette « Loiret »
      const reg = e && regions.find((rg) => rg.ll.some((an) => dedans(e[1], e[2], an)));
      it.region = reg ? reg.it.nom : null;
      it.ton = reg ? reg.it.ton : null;
      it.exemple = avecDep && it.nom === cfg.departement.nom;
      it.dansExemple = avecRegion && it.region === cfg.region.nom;
      if (it.exemple) lieux.push({ nom: cfg.departement.etiquette, lon: e[1], lat: e[2], sorte: "exemple", cle: "departement" });
    }
    // pas de noms de régions sur la carte : seulement le mot « Région » sur l'exemple, placé dans la région, hors du département
    const r = d.regions.etiq.find((e) => e[0] === cfg.region.nom);
    const [lon, lat] = cfg.region.position || [r[1], r[2]];
    if (avecRegion) lieux.push({ nom: cfg.region.etiquette, lon, lat, sorte: "exemple", cle: "region" });
  }

  // ---- La scène : le dessin, les étiquettes, les commandes ----
  construire() {
    const { cx, cy, r } = this.g, id = this.id, C = this.couche;
    this.carte = svg("svg", { class: "carte" + (this.plat ? "" : " glisse"), viewBox: "0 0 1280 800", role: "img", "aria-label": this.cfg.aria });
    const defs = svg("defs");
    // la mer et la lumière des images du sommaire : rondes sur la Terre ; en biais, d'un coin de la scène à l'autre, sur les
    // cartes qui remplissent la fenêtre (« Les États » remplace les siennes plus bas)
    const biais = 'gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1280" y2="800"';
    defs.innerHTML = this.planete
      ? `<radialGradient id="${id}-mer" cx="36%" cy="30%" r="80%"><stop offset="0" stop-color="#4a7d9b"></stop><stop offset=".55" stop-color="#2a5068"></stop><stop offset="1" stop-color="#132a39"></stop></radialGradient>` +
        `<radialGradient id="${id}-lumiere" cx="34%" cy="28%" r="82%"><stop offset="0" stop-color="#fff" stop-opacity=".2"></stop><stop offset=".4" stop-color="#fff" stop-opacity=".02"></stop><stop offset=".7" stop-color="#0b1118" stop-opacity=".12"></stop><stop offset="1" stop-color="#0b1118" stop-opacity=".62"></stop></radialGradient>`
      : `<linearGradient id="${id}-mer" ${biais}><stop offset="0" stop-color="#3b6a86"></stop><stop offset="1" stop-color="#1d3b4f"></stop></linearGradient>` +
        `<linearGradient id="${id}-lumiere" ${biais}><stop offset="0" stop-color="#fff" stop-opacity=".16"></stop><stop offset=".55" stop-color="#fff" stop-opacity="0"></stop><stop offset="1" stop-color="#14171b" stop-opacity=".2"></stop></linearGradient>`;
    this.carte.append(defs);
    // « La Terre » : le Soleil et la Lune derrière le globe, le volcan et les plaques devant (terre-dessins.js)
    if (this.planete && this.cfg.dessins && (this.cfg.dessins.ciel || this.cfg.dessins.volcan || this.cfg.dessins.air || this.cfg.dessins.climat || this.cfg.dessins.ocean || this.cfg.dessins.cycles || this.cfg.dessins.sols || this.cfg.dessins.risques || this.cfg.dessins.vivant || this.cfg.dessins.evolution || this.cfg.dessins.ecosystemes || this.cfg.dessins.forets || this.cfg.dessins.microbes)) {
      this.dessins = new this.appli.DessinsTerre(this, this.cfg.dessins, this.appli);
      this.dessins.construire(this.carte, defs, defs);
    }
    if (this.plat) {
      // la carte à plat, dessinée comme son image du sommaire : la mer dans le bord de la carte, une grille, la mer plus
      // claire le long des côtes ; par-dessus les pays, un peu de lumière et le bord en trait clair
      const bord = bordPlat(this.g);
      defs.innerHTML =
        `<linearGradient id="${id}-mer" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3b6a86"></stop><stop offset="1" stop-color="#1d3b4f"></stop></linearGradient>` +
        `<linearGradient id="${id}-lumiere" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".16"></stop><stop offset=".55" stop-color="#fff" stop-opacity="0"></stop><stop offset="1" stop-color="#14171b" stop-opacity=".2"></stop></linearGradient>` +
        `<clipPath id="${id}-bord"><path></path></clipPath><path id="${id}-cotes"></path>`;
      this.decoupe = defs.querySelector("clipPath path");
      this.decoupe.setAttribute("d", bord);
      this.cotes = defs.lastChild;
      this.grille = svg("path", { d: grillePlat(this.g), fill: "none", stroke: "#dcebf3", "stroke-opacity": .14 });
      this.bordId = `url(#${id}-bord)`;
      this.rivage = svg("g", { "clip-path": this.bordId, "pointer-events": "none" });
      this.rivage.append(this.grille, ...[[22, .06], [12, .09], [5, .14]].map(([l, o]) => svg("use", { href: `#${id}-cotes`, fill: "none", stroke: "#a9d3ee", "stroke-opacity": o, "stroke-width": l, "stroke-linejoin": "round" })));
      this.disque = [svg("path", { d: bord, fill: `url(#${id}-mer)` }),
        svg("path", { d: bord, fill: `url(#${id}-lumiere)`, "pointer-events": "none" }),
        svg("path", { d: bord, fill: "none", stroke: "#cfe3ee", "stroke-opacity": .45, "stroke-width": 2, "pointer-events": "none" })];
    }
    // le disque : mer, lumière, bord, sans halo autour depuis le 14/12/2026 (Mathis : « ça fait IA ») (majDisque les déplace pendant le vol d'un palier à l'autre)
    else {
      this.disque = [
        svg("circle", { cx, cy, r, fill: `url(#${id}-mer)` }),
        svg("circle", { cx, cy, r, fill: `url(#${id}-lumiere)`, "pointer-events": "none" }),
        svg("circle", { cx, cy, r: r + .4, fill: "none", stroke: "#cfe3ee", "stroke-opacity": .4, "stroke-width": 1.6, "pointer-events": "none", "data-marge": .4 })
      ];
      // la grille et les rivages (STYLES), découpés au bord du globe
      const st = this.style = STYLES[this.planete ? "planete" : this.cfg.decoupage ? "france" : "europe"];
      const plan = svg("g");
      plan.innerHTML = `<clipPath id="${id}-bord"><circle cx="${cx}" cy="${cy}" r="${r}"></circle></clipPath><path id="${id}-cotes"></path>`;
      this.decoupe = plan.querySelector("circle");
      this.cotes = plan.lastChild;
      defs.append(...plan.childNodes);
      this.lignes = lignesGrille(st.grille);
      this.grille = svg("path", { class: "grille", fill: "none", stroke: "#dcebf3", "stroke-opacity": .13 });
      const cote = (plus) => svg("use", { href: `#${id}-cotes`, "stroke-linejoin": "round", fill: "none", ...plus });
      this.rivage = svg("g", { "clip-path": `url(#${id}-bord)`, "pointer-events": "none" });
      if (this.planete) this.rivage.append(...st.lueurs.map(([l, o]) => cote({ stroke: "#a9d3ee", "stroke-opacity": o, "stroke-width": l })));
      else {
        // sur l'Europe et la France, qui remplissent la fenêtre, la mer, ses lueurs et l'ombre des terres sont peintes à part,
        // sous la carte, à demi-taille (elles sont floues) : en SVG, la carte saccadait quand on la faisait glisser
        this.fond = el("canvas", { class: "fond-mer", width: MER.l * MER.k, height: MER.h * MER.k, "aria-hidden": "true" });
        C.append(this.fond);
        this.disque[0].setAttribute("fill", "transparent");
      }
      this.rivage.append(this.grille);
      this.trait = svg("path", { fill: "none", stroke: st.trait, "stroke-width": st.cote, "stroke-linejoin": "round" });
      this.rivage.append(this.trait);
    }
    // dessous : la mer ; dessus, après les terres : la lumière et le bord
    const dessous = this.disque.slice(0, 1), dessus = this.disque.slice(1);
    this.carte.append(...dessous);
    this.carte.append(this.rivage);

    if (this.planete) {
      this.pTerre = svg("path", { fill: "#adb48f", stroke: "#adb48f", "stroke-width": 1, "stroke-linejoin": "round" });
      this.pGlace = svg("path", { fill: "#e3e7ea", stroke: "#e3e7ea", "stroke-width": .5, "stroke-linejoin": "round" });
      const g = svg("g");
      g.append(this.pTerre, this.pGlace);
      this.carte.append(g);
      // les terres d'aujourd'hui (une seule couche depuis que la frise a quitté la carte, 25/11/2026)
      this.couches = [{ t: 0, anneaux: this.anneaux, terre: this.pTerre, glace: this.pGlace, el: g, op: 1 }];
    } else {
      // Avec les départements, la France de Natural Earth sert de socle : dessinée dessous, sans contour, elle bouche les
      // fentes entre les pays voisins (Natural Earth) et les départements (Etalab), qui ne tombent pas exactement au même
      // endroit. (Avant le 24/12/2026, un trait épais autour des voisins, qui doublait leurs côtes.)
      // Les territoires disputés ne sont pas marqués tant que la fiche « Territoires et frontières » n'est pas écrite
      // (choix du 24/11/2026) : la seule liste disponible, celle de Natural Earth, est incomplète.
      const gSocle = svg("g"), gPays = svg("g"), gDep = svg("g"), gReg = svg("g");
      const decoupe = !!this.cfg.decoupage;
      for (const it of this.items) {
        it.classe = "";
        if (it.groupe === "departement") { it.el = gDep.appendChild(svg("path", { "data-i": it.i })); continue; }
        if (it.groupe === "region") { it.el = gReg.appendChild(svg("path")); continue; }
        if (decoupe && it.code === "FRA") { this.france = it; it.el = gSocle.appendChild(svg("path")); continue; }
        it.el = gPays.appendChild(svg("path", { "data-i": it.i }));
        if (!decoupe) it.el.style.setProperty("--ton", ton(it.code));
      }
      if (decoupe) {
        for (const it of this.items) if (it.groupe === "departement" && it.ton) it.el.style.setProperty("--ton", it.ton);
        this.ombre = svg("path", { transform: "translate(3 7)", fill: "#14171b", "fill-opacity": .35, "pointer-events": "none" });
      }
      if (this.plat) gPays.setAttribute("clip-path", this.bordId);
      // les voisins, l'ombre de la France sur eux, son socle, puis ses départements et ses régions
      const gCibles = svg("g");
      this.preparerCibles(gCibles);
      this.carte.append(gPays, ...(this.ombre ? [this.ombre] : []), gSocle, gDep, gReg, gCibles);
    }
    this.carte.append(...dessus);
    if (this.dessins) this.dessins.poserDevant(this.carte);
    this.pChoisi = this.carte.appendChild(svg("path", { class: "trait-choisi" }));
    C.append(this.carte);
    this.gestes();

    // les étiquettes posées sur le globe
    for (const l of this.lieux) {
      if (l.sorte === "exemple") {
        // la région et le département pris en exemple : un mot dans la couleur de la zone, sans point
        l.el = el("button", { class: "marque marque-" + l.cle, texte: l.nom, onclick: () => this.ouvrirExemple(l.cle, { x: l.x, y: l.y }) });
      } else {
        const action = l.sorte === "paris" ? () => this.basculer("institutions")
          : l.sorte === "territoire" ? () => this.allerVers(l.lon, l.lat)
          : () => this.appli.ouvrirSujet(l.sujet);
        // un sujet porté par une icône (la coquille fossile de la Terre, demande du 25/11/2026) : son nom seulement au survol
        l.classe = l.icone ? "pin icone" + (l.icone in OBJETS ? " objet" : "") : "pin";
        l.el = l.icone
          ? el("button", { class: l.classe, "aria-label": l.nom, onclick: action }, ICONES[l.icone](), el("span", { class: "lb", texte: l.nom }))
          : el("button", { class: l.classe, onclick: action }, el("span", { class: "pt" }), el("span", { class: "lb", texte: l.nom }));
      }
      C.append(l.el);
    }
    // la planète : les sujets en orbite, le titre
    if (this.planete) {
      for (const o of this.cfg.orbite) {
        const b = el("button", { class: "orb" + (o.droite != null ? " droite" : ""), style: `left:${o.droite ?? o.gauche}px;top:${o.y}px`, onclick: () => this.appli.ouvrirSujet(o.sujet) },
          el("span", { class: "pt" }), el("span", { class: "lb", texte: o.nom || o.sujet }));
        C.append(b);
      }
      // un titre pour les lecteurs d'écran ; à l'écran, la question de Monde sous la Terre, toujours là, sans animation
      // (26/11/2026 : « c'est quand même une question importante » ; elle était à la fin de la fiche)
      C.append(el("h1", { class: "cache-ecran", texte: "Monde : " + this.cfg.nom.toLowerCase() }));
      if (this.cfg.question) C.append(el("div", { class: "titre-scene" }, el("p", { class: "question", texte: this.cfg.question })));
    } else {
      C.append(el("h1", { class: "cache-ecran", texte: "Monde : " + this.cfg.nom.toLowerCase() }));
      this.boites();
    }
    this.bulle = el("div", { class: "bulle", hidden: true });
    C.append(this.bulle);
    this.commandes();
  }

  boites() {
    const cfg = this.cfg, C = this.couche, id = this.id;
    const calques = el("div", { class: "calques", role: "group", "aria-label": "Montrer sur le globe" });
    this.boutonsCalques = (cfg.calques || []).map((c) => {
      const b = el("button", { "aria-pressed": "false", texte: c.nom, onclick: () => { this.etat.calque = this.etat.calque === c.repere ? null : c.repere; this.majCommandes(); this.rendre(); } });
      b.repere = c.repere;
      calques.append(b);
      return b;
    });
    if (cfg.paris) {
      this.bInst = calques.appendChild(el("button", { "aria-pressed": "true", texte: "Les institutions", onclick: () => this.basculer("institutions") }));
    }
    if (cfg.outremer) {
      this.bOm = calques.appendChild(el("button", { "aria-expanded": "false", texte: "Les outre-mer", onclick: () => this.basculer("outremer") }));
    }
    const echantillon = (fill, stroke, tiret) => {
      const s = svg("svg", { "aria-hidden": "true", width: 28, height: 14 });
      s.append(svg("rect", { x: 1, y: 1, width: 26, height: 12, fill, stroke, "stroke-dasharray": tiret }));
      return s;
    };
    const trait = () => {
      const s = svg("svg", { "aria-hidden": "true", width: 28, height: 14 });
      s.append(svg("line", { x1: 1, y1: 7, x2: 27, y2: 7, stroke: "#3d4230", "stroke-width": 2.6 }));
      return s;
    };
    const lignes = cfg.decoupage
      ? [el("span", {}, echantillon("#c9cdab", "#596046"), "un département : survole pour son nom"),
        el("span", {}, trait(), "la limite d'une région"),
        cfg.decoupage.region.masque ? null : el("span", {}, echantillon("#b9c8cf", "#3d4230"), "une région prise en exemple"),
        cfg.decoupage.departement.masque ? null : el("span", {}, echantillon("#e2d39f", "#596046"), "un département pris en exemple")]
      : [];   // sans découpage, plus de mode d'emploi sous la carte (14/12/2026, Mathis : seul lecteur)
    // la légende va avec les boutons en haut, ou (France) dans la boîte du bas à droite, pour laisser la carte visible
    const legende = lignes.length ? el("div", { class: "legende" }, lignes) : null;
    C.append(el("div", { class: "bas" + (cfg.cadre === "haut" ? " haut" : "") }, calques, cfg.legendeEnBas ? null : legende));
    // L'encadré « Ce que cette vue respecte » est retiré (choix du 24/11/2026) : l'explication est sur « Comment Monde
    // est fait ». Reste, sur la France, la source des contours, que leur licence (ODbL) demande près de la carte.
    if (cfg.legendeEnBas || cfg.source) {
      C.append(el("div", { class: "vue" + (cfg.cadre === "haut" ? " boite" : "") }, cfg.legendeEnBas ? legende : null,
        cfg.source ? el("p", { class: "source", texte: cfg.source }) : null));
    }
    if (cfg.paris) {
      this.inst = el("div", { class: "fiche", hidden: true }, el("b", { class: "t", texte: cfg.paris.titre, style: "font-size:19px;padding-right:0;margin-bottom:4px" }),
        cfg.paris.liens.map((l) => el("button", { class: "lien", texte: l.texte, onclick: () => this.appli.ouvrirSujet(l.sujet) })));
      C.append(this.inst);
    }
    if (cfg.outremer) {
      this.om = el("div", { class: "om", role: "group", "aria-label": "Aller dans les outre-mer", hidden: true },
        el("b", { class: "t", texte: "Les outre-mer" }),
        el("span", { class: "petit", style: "font-size:13px;color:var(--encre-2)", texte: "Le globe tourne jusqu'à chacun, à sa vraie taille et à sa vraie distance." }),
        el("div", { class: "om-grille" }, this.appli.territoires.map(([nom, lon, lat]) => el("button", { texte: nom, onclick: () => this.allerVers(lon, lat) }))),
        el("button", { texte: "Revenir à la métropole", style: "font-weight:600", onclick: () => this.allerVers(this.g.lon, this.g.lat) }));
      C.append(this.om);
    }
  }

  // Plus de boutons fléchés à l'écran (demande du 24/11/2026) : on fait tourner le globe en le glissant, ou avec les
  // flèches du clavier ; la planète se remet à tourner seule 3 secondes après le dernier geste (voir reprendre()).
  commandes() {
    this.majCommandes();
    if (this.plat) return;                           // à plat, rien ne tourne : les flèches restent à la page
    const [pl, pn] = this.g.pas;
    const sens = { ArrowLeft: [-pl, 0], ArrowRight: [pl, 0], ArrowUp: [0, pn], ArrowDown: [0, -pn] };
    this.touches = (ev) => {
      const d = sens[ev.key];
      if (!d || this.detruit || ev.altKey || ev.ctrlKey || ev.metaKey) return;
      if (this.couche.closest(".livre-ouvert")) return;   // le globe est caché : les flèches tournent les pages du livre
      if (ev.target && ev.target.closest && ev.target.closest(".pan, .panneau, .menu-aide, input, textarea")) return;
      ev.preventDefault();
      this.aller(d[0], d[1]);
    };
    addEventListener("keydown", this.touches);
  }

  majCommandes() {
    const e = this.etat;
    for (const b of this.boutonsCalques || []) { const on = e.calque === b.repere; b.className = on ? "on" : ""; b.setAttribute("aria-pressed", on); }
    if (this.bInst) { this.bInst.className = e.institutions ? "on" : ""; this.bInst.setAttribute("aria-pressed", e.institutions); }
    if (this.bOm) { this.bOm.className = e.outremer ? "on" : ""; this.bOm.setAttribute("aria-expanded", e.outremer); this.om.hidden = !e.outremer; }
  }

  basculer(cle) {
    this.etat[cle] = !this.etat[cle];
    this.majCommandes();
    this.rendre();
  }

  // ---- Le dessin : aussitôt après un clic ; pendant qu'on glisse, une fois par image au plus ----
  dessiner() {
    if (this.prevu) return;
    this.prevu = requestAnimationFrame(() => { this.prevu = 0; this.rendre(); });
  }

  rendre() {
    // le roulis va vers celui qu'on vise (roulisVise), en douceur, sauf quand l'ordinateur demande moins d'animations
    const vise = this.roulisVise || 0;
    if ((this.roulis || 0) !== vise) {
      const r = this.roulis || 0;
      this.roulis = calme() || Math.abs(vise - r) < 0.05 ? vise : r + (vise - r) * 0.12;
      if (this.roulis !== vise) this.dessiner();
    }
    const e = this.etat, rp = repere(e.lon, e.lat, this.roulis || 0), g = this.vue;
    const cle = [e.lon.toFixed(2), e.lat.toFixed(2), (this.roulis || 0).toFixed(2), g.r.toFixed(1), g.cx.toFixed(1), g.cy.toFixed(1)].join(), neuf = cle !== this.cle;
    this.cle = cle;
    if (this.planete) {
      // une couche invisible n'est pas recalculée ; elle le sera quand elle réapparaîtra
      for (const c of this.couches) {
        if (c.op <= 0) {
          if (c.vue) { c.el.setAttribute("opacity", 0); c.vue = false; }
          continue;
        }
        if (c.cle !== cle) {
          const terre = [], glace = [];
          for (const an of c.anneaux) { const t = trace(an.v, rp, g); if (t) (an.glace ? glace : terre).push(t); }
          c.terre.setAttribute("d", terre.join(""));
          if (c.glace) c.glace.setAttribute("d", glace.join(""));
          this.majRivage(rp, g);
          c.cle = cle;
        }
        const op = c.op >= 1 ? "1" : c.op.toFixed(3);
        if (op !== c.opVue) { c.el.setAttribute("opacity", op); c.opVue = op; }
        c.vue = true;
      }
    } else {
      for (const it of this.items) {
        if (neuf || it.d == null) {
          it.d = it.anneaux.map((v) => (this.plat ? tracePlat(v, g) : trace(v, rp, g))).join("");
          it.el.setAttribute("d", it.d);
        }
        const choisi = e.choix === it.i ? " choisi" : "";
        const classe = it.groupe === "departement" ? "zone" + (it.exemple ? " exemple" : it.dansExemple ? " dans-exemple" : "") + choisi
          : it.groupe === "region" ? "region" + (it.exemple ? " exemple" : "")
          : it === this.france ? "socle"
          : "pays" + (this.france ? " voisin" : "") + (a(it, "i") ? " glace" : "") + (e.calque && a(it, e.calque) ? " membre" : "") + choisi;
        if (classe !== it.classe) { it.el.setAttribute("class", classe); it.classe = classe; }
      }
      if (neuf) this.placerCibles(rp, g);
      // (les plus petites îles n'éclaircissent pas la mer autour d'elles)
      if (this.plat && neuf) this.cotes.setAttribute("d", this.items.map((it) => it.d).join("").split("Z").filter((s) => s.length > 45).map((s) => s + "Z").join(""));
      if (!this.plat && neuf) {
        // la France compte par ses régions
        const joindre = (f) => this.items.filter(f).map((it) => it.d).join(""), F = this.ombre ? joindre((it) => it.groupe === "region") : "";
        this.dPleines = joindre((it) => !it.groupe && it !== this.france) + F;
        if (this.ombre) this.ombre.setAttribute("d", F);
        this.majRivage(rp, g);
      }
      this.pChoisi.setAttribute("d", e.choix != null ? this.items[e.choix].d || "" : "");
    }
    this.poser(rp);
    if (this.dessins) this.dessins.maj(rp, g, cle);
  }

  // la grille, les lueurs le long des côtes (larges et floues : moins de points suffisent) et le trait de côte
  majRivage(rp, g) {
    this.grille.setAttribute("d", traceGrille(this.lignes, rp, g));
    if (this.planete) {
      this.trait.setAttribute("d", traceCotes(this.lignesCotes, rp, g, .8));
      this.cotes.setAttribute("d", traceCotes(this.lignesCotes, rp, g, 5));
      return;
    }
    // l'Europe et la France : pendant un mouvement (deux dessins de suite en moins de 150 ms), les côtes sont plus
    // grossières, les lueurs deux au lieu de quatre, et la mer n'est repeinte que dix fois par seconde : entre-temps, elle
    // glisse avec la carte. Le dessin fin revient dès que la carte s'arrête
    const t = performance.now(), vite = t - (this.dernier || -1e4) < 150;
    this.dernier = t;
    this.peindreCotes(rp, g, vite);
    clearTimeout(this.finesse);
    if (vite) this.finesse = setTimeout(() => { if (!this.detruit) this.peindreCotes(rp, g, false); }, 160);
  }

  peindreCotes(rp, g, vite) {
    this.trait.setAttribute("d", traceCotes(this.lignesCotes, rp, g, vite ? 3 : .8));
    const l = this.style.lueurs, m = this.mer, t = performance.now();
    if (vite && m && t - m.t < 100) {
      const p = projeter(m.lon, m.lat, rp), s = g.r / m.r;
      this.fond.style.transform = `translate(${g.cx + g.r * p.x - MER.x - s * (m.cx - MER.x)}px, ${g.cy - g.r * p.y - MER.y - s * (m.cy - MER.y)}px) scale(${s})`;
      return;
    }
    this.mer = { t, lon: this.etat.lon, lat: this.etat.lat, ...g };
    this.fond.style.transform = "";
    this.peindreMer(g, new Path2D(traceCotes(this.lignesCotes, rp, g, vite ? 12 : 5)), vite ? [[l[1][0], l[0][1] + l[1][1]], [l[2][0] * .7, l[2][1] + l[3][1]]] : l);
  }

  peindreMer(g, cotes, lueurs) {
    const c = this.fond.getContext("2d"), st = this.style;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = "source-over";
    c.clearRect(0, 0, this.fond.width, this.fond.height);
    c.setTransform(MER.k, 0, 0, MER.k, -MER.x * MER.k, -MER.y * MER.k);
    // le dégradé « biais » de la lumière, d'un coin de la scène à l'autre (tracé comme en SVG)
    const m = c.createLinearGradient(0, 0, 1280, 800);
    m.addColorStop(0, "#3b6a86"); m.addColorStop(1, "#1d3b4f");
    c.fillStyle = m;
    c.beginPath(); c.arc(g.cx, g.cy, g.r, 0, 7); c.fill();
    c.globalCompositeOperation = "source-atop";     // rien ne déborde du globe
    c.lineJoin = "round";
    for (const [l, o] of lueurs) { c.strokeStyle = `rgb(169 211 238 / ${o})`; c.lineWidth = l; c.stroke(cotes); }
    c.translate(...st.ombre);
    c.fillStyle = "rgb(15 34 48 / .35)";
    c.fill(new Path2D(this.dPleines));
  }

  poser(rp) {
    // (à plat, tout se voit : z vaut 1 ; un nom posé deux fois s'affiche au premier endroit de la liste)
    const g = this.vue, vus = this.lieux.map((l) => ({ l, ...(this.plat ? { ...aPlat(l.lon, l.lat), z: 1 } : projeter(l.lon, l.lat, rp)) }));
    // un même nom posé à plusieurs endroits ne s'affiche qu'une fois : là où il est le plus face à nous
    const meilleur = {};
    for (const v of vus) if (!(v.l.nom in meilleur) || v.z > meilleur[v.l.nom].z) meilleur[v.l.nom] = v;
    for (const v of vus) {
      const { l, x, y, z } = v;
      const op = meilleur[l.nom] === v ? borne((z - 0.12) / 0.15, 0, 1) : 0;
      const px = Math.round(g.cx + g.r * x), py = Math.round(g.cy - g.r * y);
      l.x = px; l.y = py; l.vu = op > 0;
      const s = l.el.style;
      s.left = px + "px"; s.top = py + "px"; s.opacity = op.toFixed(2); s.visibility = op > 0 ? "visible" : "hidden";
      if (l.sorte !== "exemple") {
        const gauche = l.gauche ?? (this.planete ? x > 0.3 : this.cfg.coteAuto != null && x > this.cfg.coteAuto);
        const classe = (l.classe || "pin") + (gauche ? " gauche" : "");
        if (l.el.className !== classe) l.el.className = classe;
      }
    }
    if (this.inst) {
      const paris = this.lieux.find((l) => l.sorte === "paris");
      this.inst.hidden = !(this.etat.institutions && paris.vu);
      const [dx, dy] = this.cfg.paris.decalage || [18, 26];
      this.inst.style.left = paris.x + dx + "px";
      this.inst.style.top = paris.y + dy + "px";
    }
  }

  // ---- Les mouvements ----
  aller(dlon, dlat, ms = 420) {
    if (this.enVol || this.plat) return;
    this.arreter();
    this.fermerCarte();
    const lon0 = this.etat.lon, lat0 = this.etat.lat, lat1 = borne(lat0 + dlat, -70, 70);
    cancelAnimationFrame(this.anim);
    if (calme()) { this.etat.lon = lon0 + dlon; this.etat.lat = lat1; this.rendre(); return; }
    const t0 = performance.now();
    const pas = () => {
      const k = Math.min(1, (performance.now() - t0) / ms), f = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      this.etat.lon = lon0 + dlon * f; this.etat.lat = lat0 + (lat1 - lat0) * f;
      this.rendre();
      if (k < 1) this.anim = requestAnimationFrame(pas);
    };
    this.anim = requestAnimationFrame(pas);
  }

  // jusqu'à un point précis, par le plus court chemin
  allerVers(lon, lat) {
    const dlon = ((lon - this.etat.lon) % 360 + 540) % 360 - 180;
    this.aller(dlon, lat - this.etat.lat, 900);
  }

  lancer() {
    this.etat.auto = true;
    this.majCommandes();
    let t0 = 0;
    const pas = (t) => {
      if (!this.etat.auto) return;
      const dt = t0 ? Math.min(0.1, (t - t0) / 1000) : 0;
      t0 = t;
      // (elle s'arrête tant que la souris est sur elle, pour viser le volcan : maquette du 30/11/2026)
      if (!this.survolGlobe) { this.etat.lon -= 5 * dt; this.rendre(); }
      this.tourne = requestAnimationFrame(pas);
    };
    cancelAnimationFrame(this.tourne);
    this.tourne = requestAnimationFrame(pas);
  }

  // L'écran par enjeux : le globe se tourne vers une fiche et s'y tient (il ne repart pas seul) ; lacher() le laisse
  // tourner à nouveau (une grande partie choisie, ou plus rien).
  tenir(lon, lat) {
    this.tenu = true;
    clearTimeout(this.reprise);
    this.allerVers(lon, lat);
  }

  lacher() {
    if (!this.tenu) return;
    this.tenu = false;
    if (this.g.tourne && !calme() && !this.detruit) this.lancer();
  }

  arreter() {
    cancelAnimationFrame(this.tourne);
    if (this.etat.auto) { this.etat.auto = false; this.majCommandes(); }
    this.reprendre();
  }

  // La planète se remet à tourner seule 3 secondes après le dernier geste (demande du 24/11/2026), sauf si l'ordinateur
  // demande moins d'animations ; tant qu'on la tient (glisser), on attend encore.
  reprendre() {
    clearTimeout(this.reprise);
    if (!this.planete || !this.g.tourne || calme() || this.detruit || this.tenu) return;
    this.reprise = setTimeout(() => {
      if (this.detruit || this.etat.auto) return;
      if (this.glisse || this.enVol) { this.reprendre(); return; }
      this.lancer();
    }, 3000);
  }

  // ---- Glisser, survoler, cliquer ----
  gestes() {
    const S = this.carte;
    const indice = (ev) => {
      const v = ev.target && ev.target.getAttribute ? ev.target.getAttribute("data-i") : null;
      if (v == null) return null;
      if (!ev.target.classList.contains("cible")) return Number(v);
      const p = this.appli.point(ev), loin = (t) => Math.hypot(t.x - p.x, t.y - p.y);
      return this.cibles.filter((t) => t.devant).reduce((a, b) => (loin(b) < loin(a) ? b : a)).i;
    };
    S.addEventListener("pointerdown", (ev) => {
      const p = this.appli.point(ev);
      const g = this.vue;
      if (this.enVol || (!this.plat && Math.hypot(p.x - g.cx, p.y - g.cy) > g.r + 24)) return;
      this.arreter();
      cancelAnimationFrame(this.anim);
      // (un geste qui part du volcan ou de l'air et ne bouge pas l'ouvre : le pointeur est capturé, le clic n'irait pas
      // jusqu'à eux)
      const dessin = (sel) => !!(this.dessins && ev.target && ev.target.closest && ev.target.closest(sel));
      const volcan = dessin(".volcan"), air = dessin(".air"), thermo = dessin(".thermo"), baleine = dessin(".baleine"), cycles = dessin(".cycles"), motte = dessin(".motte"), cyclone = dessin(".cyclone"), oiseau = dessin(".oiseau"), arbre = dessin(".arbre"), abeille = dessin(".abeille"), foret = dessin(".foret"), virus = dessin(".virus"), personnes = dessin(".personnes"), epi = dessin(".epi"), robinet = dessin(".robinet"), rocher = dessin(".rocher"), pylone = dessin(".pylone"), usine = dessin(".usine"), glacon = dessin(".glacon"), cite = dessin(".cite");
      this.glisse = { x: ev.clientX, y: ev.clientY, lon: this.etat.lon, lat: this.etat.lat, k: this.appli.k(), i: this.planete ? null : indice(ev), bouge: false, p, volcan, air, thermo, baleine, cycles, motte, cyclone, oiseau, arbre, abeille, foret, virus, personnes, epi, robinet, rocher, pylone, usine, glacon, cite };
      try { S.setPointerCapture(ev.pointerId); } catch (err) { /* pointeur simulé par un essai : rien à capturer */ }
    });
    S.addEventListener("pointermove", (ev) => {
      const gl = this.glisse;
      if (!gl) {
        if (this.planete) {
          if (this.dessins) { const p = this.appli.point(ev), g = this.vue; this.survolGlobe = Math.hypot(p.x - g.cx, p.y - g.cy) < g.r + 4; }
          return;
        }
        const i = indice(ev);
        if (i == null) { this.bulle.hidden = true; return; }
        const p = this.appli.point(ev);
        this.bulle.textContent = this.items[i].nom;
        this.bulle.style.left = Math.round(Math.min(1140, p.x + 14)) + "px";
        this.bulle.style.top = Math.round(p.y - 44) + "px";
        this.bulle.hidden = false;
        return;
      }
      const dx = (ev.clientX - gl.x) * gl.k, dy = (ev.clientY - gl.y) * gl.k;
      if (!gl.bouge && Math.hypot(dx, dy) < 4) return;
      if (!gl.bouge) { gl.bouge = true; this.fermerCarte(); this.bulle.hidden = true; }
      if (this.plat) return;                         // à plat, glisser ne déplace rien (et ce n'est plus un clic)
      const deg = 180 / Math.PI / this.vue.r;
      this.etat.lon = gl.lon - dx * deg;
      this.etat.lat = borne(gl.lat + dy * deg, -70, 70);
      this.dessiner();
    });
    S.addEventListener("pointerup", () => {
      const gl = this.glisse;
      this.glisse = null;
      if (gl && !gl.bouge && gl.volcan) this.dessins.ouvrirVolcan();
      else if (gl && !gl.bouge && gl.air) this.dessins.ouvrirAir();
      else if (gl && !gl.bouge && gl.thermo) this.dessins.ouvrirClimat();
      else if (gl && !gl.bouge && gl.baleine) this.dessins.ouvrirOcean();
      else if (gl && !gl.bouge && gl.cycles) this.dessins.ouvrirCycles();
      else if (gl && !gl.bouge && gl.motte) this.dessins.ouvrirSols();
      else if (gl && !gl.bouge && gl.cyclone) this.dessins.ouvrirRisques();
      else if (gl && !gl.bouge && gl.oiseau) this.dessins.ouvrirVivant();
      else if (gl && !gl.bouge && gl.arbre) this.dessins.ouvrirArbre();
      else if (gl && !gl.bouge && gl.abeille) this.dessins.ouvrirAbeille();
      else if (gl && !gl.bouge && gl.foret) this.dessins.ouvrirForet();
      else if (gl && !gl.bouge && gl.virus) this.dessins.ouvrirVirus();
      else if (gl && !gl.bouge && gl.personnes) this.dessins.ouvrirPopulation();
      else if (gl && !gl.bouge && gl.epi) this.dessins.ouvrirNourrir();
      else if (gl && !gl.bouge && gl.robinet) this.dessins.ouvrirEau();
      else if (gl && !gl.bouge && gl.rocher) this.dessins.ouvrirRessources();
      else if (gl && !gl.bouge && gl.pylone) this.dessins.ouvrirEnergie();
      else if (gl && !gl.bouge && gl.usine) this.dessins.ouvrirPollutions();
      else if (gl && !gl.bouge && gl.glacon) this.dessins.ouvrirRechauffement();
      else if (gl && !gl.bouge && gl.cite) this.dessins.ouvrirEmpreinte();
      if (!gl || gl.bouge || this.planete) return;
      if (gl.i == null) this.fermerCarte();
      else this.ouvrirCarte(gl.i, gl.p);
    });
    S.addEventListener("pointercancel", () => { this.glisse = null; });
    S.addEventListener("pointerleave", () => { this.survolGlobe = false; if (!this.glisse) this.bulle.hidden = true; });
  }

  // ---- La carte d'un pays, ou de la région et du département pris en exemple ----
  ouvrirCarte(i, p) {
    let it = this.items[i];
    if (it.groupe === "departement") {
      // le département exemple et sa région ouvrent leur carte ; les autres départements, celle de la France
      if (it.exemple) return this.ouvrirExemple("departement", p);
      if (it.dansExemple) return this.ouvrirExemple("region", p);
      it = this.france;
    }
    this.fermerCarte(false);
    this.bulle.hidden = true;
    const cfg = this.cfg, carte = cfg.carte || {};
    const lignes = [];
    const lien = (texte, f) => el("button", { class: "lien", texte, onclick: f });
    const puissance = a(it, "g") && this.appli.visible("Les grandes puissances"), france = it.code === "FRA" && carte.france;
    if (carte.ue && a(it, "u")) lignes.push(el("span", { texte: "Membre de l'Union européenne." }));
    if (carte.euro && a(it, "e")) lignes.push(el("span", { texte: "Dans la zone euro." }));
    if (a(it, "o")) lignes.push(el("span", { texte: "Membre de l'OTAN." }));
    if (france) lignes.push(lien(france.texte, () => (france.liste ? this.appli.ouvrirListe() : this.appli.aller(france.aller))));
    if (puissance) lignes.push(lien("Comment ce pays est gouverné", () => this.appli.ouvrirSujet("Les grandes puissances")));
    const fiche = this.pays && fichePays(this.pays, it.code, it.nom, new URL("../", import.meta.url));
    if (fiche) {
      // ses unions (OTAN, Union européenne) et ses liens, avant la ligne des sources
      const unions = lignes.filter((l) => l.tagName === "SPAN"), fin = fiche.corps.findIndex((c) => c.className === "sources");
      fiche.corps.splice(fin < 0 ? fiche.corps.length : fin, 0, ...(unions.length ? [el("div", { class: "appartient" }, unions)] : []), ...lignes.filter((l) => l.tagName !== "SPAN"));
      this.montrerCarte(fiche.tete, fiche.corps, p, it.el ? it.i : null, "pays-ouvert");
    } else this.montrerCarte(it.nom, lignes, p, it.el ? it.i : null);
  }

  ouvrirExemple(cle, p) {
    this.fermerCarte(false);
    const c = this.cfg.decoupage[cle], it = this.items.find((x) => x.groupe === cle && x.exemple);
    const lignes = [el("span", { class: "petit", texte: c.petit })];
    for (const l of c.liens) {
      lignes.push(el("button", { class: "lien", texte: l.sujet || l.texte, onclick: () => (l.sujet ? this.appli.ouvrirSujet(l.sujet) : this.appli.aller(l.aller)) }));
    }
    this.montrerCarte(c.etiquette || c.nom, lignes, p, it.i);
  }

  montrerCarte(titre, lignes, p, choix, classe) {
    this.fiche = el("div", { class: "fiche" + (classe ? " " + classe : ""), style: `left:${Math.round(borne(p.x + 16, 200, 966))}px;top:${Math.round(borne(p.y - 30, 84, 470))}px` },
      typeof titre === "string" ? el("b", { class: "t", texte: titre }) : titre, boutonFermer("Fermer", () => this.fermerCarte()), lignes);
    this.couche.append(this.fiche);
    if (classe) {
      // la fiche d'un pays, plus grande : à droite du pays s'il y a la place, sinon à sa gauche ; pour un pays trop large
      // (la Russie), à droite ou à gauche du clic ; toute dans le cadre
      const l = this.fiche.offsetWidth, h = this.fiche.offsetHeight, b = choix != null ? this.items[choix].el.getBBox() : { x: p.x, width: 0 };
      const places = [b.x + b.width + 16, b.x - 16 - l, p.x + 24, p.x - 24 - l];
      this.fiche.style.left = Math.round(places.find((x) => x >= 16 && x + l <= 1264) ?? 16) + "px";
      this.fiche.style.top = Math.round(borne(p.y - h / 3, 70, Math.max(70, 790 - h))) + "px";
    }
    this.etat.choix = choix;
    this.rendre();
  }

  fermerCarte(redessiner = true) {
    cacherAide();
    if (this.fiche) { this.fiche.remove(); this.fiche = null; }
    if (this.etat.choix != null) { this.etat.choix = null; if (redessiner) this.rendre(); }
  }

  // La Terre glisse de côté quand une fiche s'ouvre dans le panneau de droite, et revient quand il se ferme (demande du
  // 25/11/2026). La fin arrive aussi par la minuterie, si le navigateur ne dessine plus d'images.
  glisserVers(cx, r = this.g.r) {
    cancelAnimationFrame(this.glissement);
    clearTimeout(this.glissementFin);
    const x0 = this.vue.cx, r0 = this.vue.r;
    const poser = (k) => { const e = lisse(k); this.vue = { ...this.vue, cx: x0 + (cx - x0) * e, r: r0 + (r - r0) * e }; this.majDisque(); this.rendre(); };
    if (calme() || this.enVol) { poser(1); return; }
    const t0 = performance.now(), duree = 550;
    const pas = () => {
      const k = Math.min(1, (performance.now() - t0) / duree);
      poser(k);
      if (k < 1) this.glissement = requestAnimationFrame(pas);
    };
    this.glissement = requestAnimationFrame(pas);
    this.glissementFin = setTimeout(() => { cancelAnimationFrame(this.glissement); poser(1); }, duree + 60);
  }

  // Le panneau d'une fiche s'ouvre (son adresse) ou se ferme (null) : les plaques restent tant que leur fiche y est.
  suivreLecteur(page) {
    if (this.dessins) this.dessins.suivreLecteur(page);
  }

  // La fenêtre change de taille : le Soleil reste calé sur son haut.
  redimensionner() {
    if (this.dessins) { this.dessins.placerSoleil(); this.cle = null; this.rendre(); }
  }

  // Échap : fermer ce qui est ouvert dans le palier. Renvoie vrai si quelque chose a été fermé.
  echap() {
    if (this.fiche) { this.fermerCarte(); return true; }
    if (this.etat.outremer) { this.basculer("outremer"); return true; }
    return false;
  }

  detruire() {
    this.detruit = true;
    cacherAide();
    if (this.dessins) this.dessins.detruire();
    cancelAnimationFrame(this.glissement);
    clearTimeout(this.glissementFin);
    clearTimeout(this.finesse);
    this.etat.auto = false;
    clearTimeout(this.reprise);
    if (this.touches) removeEventListener("keydown", this.touches);
    this.enVol = false;
    cancelAnimationFrame(this.vol);
    clearTimeout(this.secours);
    cancelAnimationFrame(this.tourne);
    cancelAnimationFrame(this.anim);
    cancelAnimationFrame(this.prevu);
  }
}
