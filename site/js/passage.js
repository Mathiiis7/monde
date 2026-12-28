// Les passages entre un globe et la carte à plat des États (demande de l'auteur, 28/12/2026 ; avant, on « plongeait » :
// une image grossissait en s'effaçant, l'autre arrivait). Deux mouvements, chacun dans les deux sens :
// - avec « La Terre », le globe se tourne face à l'Afrique, puis se déroule en planisphère ;
// - avec « L'Europe » et « La France », la carte grossit vers le pays et se courbe en globe.
// Le temps du mouvement, la carte est peinte sur une toile posée par-dessus (en SVG, deux cents pays redessinés à chaque
// image saccaderaient), avec les couleurs des deux écrans ; à la fin elle s'efface sur le palier arrivé.
// Une vue : { plat, cx, cy, r } pour la carte, plus { lon, lat, planete } pour un globe.
import { aPlat, LARGEUR_PLAT, contourAngles, tonPays } from "./globe.js";
import { borne } from "./outils.js";

const D = Math.PI / 180, DEMI = Math.PI / 2;
const P0 = LARGEUR_PLAT / Math.PI;
const lisse = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const part = (u, a, b) => lisse(borne((u - a) / (b - a), 0, 1));
const mele = (a, b, t) => a + (b - a) * t;
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const couleur = (a, b, t, o = 1) => { const x = hex(a), y = hex(b); return `rgba(${x.map((v, i) => Math.round(mele(v, y[i], t))).join(",")},${o})`; };

// les contours des pays, une fois pour toutes, en angles : [λ, φ, λ, φ…]
let mondeLu = null, contours = null;
function lire(monde) {
  if (mondeLu === monde) return contours;
  mondeLu = monde;
  contours = monde.pays.map((p) => ({ ton: tonPays(p[0]), glace: p[2].indexOf("i") >= 0, anneaux: p[4].map((r) => contourAngles(r, monde.u || 20)) }));
  return contours;
}

// ---- Du globe à la carte : on tourne le globe, puis on l'enroule à plat ----
// Une sphère regardée de face a pour largeur cos φ · sin λ ; en laissant l'angle enroulé k tendre vers 0 (et le rayon de
// l'enroulement vers l'infini), sin(λk)/k devient λ : les méridiens s'écartent, le dos du globe apparaît sur les côtés.
function deroulement(u, globe, carte) {
  const tourne = part(u, 0, 0.45), t = part(u, 0.22, 1), k = 1 - t;
  const tour = ((0 - globe.lon) % 360 + 540) % 360 - 180;
  const lon0 = (globe.lon + tour * tourne) * D, lat0 = mele(globe.lat, 0, tourne) * D;
  const haut = carte.r / P0;                                    // la sphère a la hauteur de la carte
  const rayon = mele(mele(globe.r, haut, part(u, 0, 0.45)), carte.r, t);
  const cx = mele(globe.cx, carte.cx, part(u, 0, 0.8)), cy = mele(globe.cy, carte.cy, part(u, 0, 0.8));
  const bord = k > 0.5 ? DEMI / k : Math.PI;                    // au-delà de cet angle, on est derrière
  const large = (phi) => mele(Math.cos(phi), P0, t), hauteur = 1 - t + t / P0;
  const x = (l, phi) => cx + rayon * large(phi) * (k < 1e-4 ? l : Math.sin(l * k) / k);
  const y = (phi) => cy - rayon * Math.sin(phi) * hauteur;
  const s0 = Math.sin(lat0), c0 = Math.cos(lat0);
  // un anneau : ses points vus face au centre, les longitudes suivies sans saut ; null s'il est tout entier derrière
  const anneau = (v) => {
    const n = v.length / 2, ls = new Float64Array(n), ps = new Float64Array(n);
    let avant = v[0] - lon0, somme = 0;               // la suite part de la longitude vraie du premier point
    for (let i = 0; i < n; i++) {
      const phi = v[2 * i + 1], l = v[2 * i] - lon0, cp = Math.cos(phi), sp = Math.sin(phi), cl = Math.cos(l);
      const X = cp * Math.sin(l), Y = c0 * sp - s0 * cp * cl, Z = s0 * sp + c0 * cp * cl;
      ps[i] = Math.asin(borne(Y, -1, 1));
      let lr = Math.atan2(X, Z);
      // près d'un pôle, la longitude tourne sur place : on ne la « suit » pas (l'Antarctique fait le tour complet)
      if (!i || Math.abs(ps[i]) < 1.55) { while (lr - avant > Math.PI) lr -= 2 * Math.PI; while (lr - avant < -Math.PI) lr += 2 * Math.PI; }
      ls[i] = avant = lr;
      somme += lr;
    }
    const decale = tourne < 1 ? Math.round(somme / n / (2 * Math.PI)) * 2 * Math.PI : 0;
    const q = new Float64Array(2 * n);
    let vus = 0;
    for (let i = 0; i < n; i++) {
      const l = ls[i] - decale;
      if (Math.abs(l) <= bord + 1e-9) vus++;
      q[2 * i] = x(borne(l, -bord, bord), ps[i]);
      q[2 * i + 1] = y(ps[i]);
    }
    return vus ? q : null;
  };
  const cote = [];
  for (let i = 0; i <= 90; i++) { const phi = -DEMI + Math.PI * i / 90; cote.push([x(bord, phi), y(phi)]); }
  const contour = [...cote, ...cote.slice().reverse().map(([px, py]) => [2 * cx - px, py])];
  return { anneau, contour, grilles: [[GRILLE20, 1 - t], [GRILLE30, t]], plat: t, coins: carte.r * 0.13 * part(u, 0.8, 1), rond: [cx, cy, rayon] };
}
function ligne(point, n) {
  const v = new Float64Array(2 * n + 2);
  for (let i = 0; i <= n; i++) { const [lon, lat] = point(i); v[2 * i] = lon * D; v[2 * i + 1] = lat * D; }
  return v;
}
// les méridiens et les parallèles, tous les « pas » degrés ; « tours » : la longueur des parallèles
function quadrillage(pas, tours = 1) {
  const g = [];
  for (let lon = -180; lon < 180; lon += pas) g.push(ligne((i) => [lon, -90 + i * 3], 60));
  for (let lat = -90 + pas; lat < 90; lat += pas) g.push(ligne((i) => [-180 * tours + i * 3, lat], 120 * tours));
  return g;
}
const GRILLE20 = quadrillage(20, 2), GRILLE30 = quadrillage(30, 2), MONDE30 = quadrillage(30), MONDE5 = quadrillage(5);

// ---- De la carte au globe d'un pays : on grossit vers lui, et la carte se courbe ----
// Les deux images gardent le même point (le centre du globe d'arrivée) au même endroit et à la même échelle ; on passe de
// l'une à l'autre en les mêlant, point par point. La projection de la carte conserve les surfaces : même r, même taille.
function grossissement(u, carte, globe) {
  const e = part(u, 0, 1), m = part(u, 0.15, 0.85);
  const s = Math.exp(mele(Math.log(carte.r), Math.log(globe.r), e));
  const vise = aPlat(globe.lon, globe.lat);
  const qx = mele(carte.cx + carte.r * vise.x, globe.cx, part(u, 0, 0.75)), qy = mele(carte.cy - carte.r * vise.y, globe.cy, part(u, 0, 0.75));
  const lon0 = globe.lon * D, lat0 = globe.lat * D, s0 = Math.sin(lat0), c0 = Math.cos(lat0);
  const anneau = (v, trait) => {
    const n = v.length / 2, q = new Float64Array(2 * n);
    let vus = 0, gauche = 1e9, droite = -1e9, dessus = 1e9, dessous = -1e9;
    for (let i = 0; i < n; i++) {
      const lam = v[2 * i], phi = v[2 * i + 1], cp = Math.cos(phi), sp = Math.sin(phi), l = lam - lon0, cl = Math.cos(l);
      let X = cp * Math.sin(l), Y = c0 * sp - s0 * cp * cl;
      const Z = s0 * sp + c0 * cp * cl;
      if (Z < 0) {
        if (trait && m > 0.02) { q[2 * i] = NaN; continue; }
        const h = Math.hypot(X, Y) || 1; X /= h; Y /= h;
      } else vus++;
      const px = mele(qx + s * (lam * P0 - vise.x), qx + s * X, m), py = mele(qy - s * (sp / P0 - vise.y), qy - s * Y, m);
      q[2 * i] = px; q[2 * i + 1] = py;
      if (px < gauche) gauche = px; if (px > droite) droite = px; if (py < dessus) dessus = py; if (py > dessous) dessous = py;
    }
    // hors de la fenêtre (avec de la marge), ou derrière le globe une fois courbé : pas peint
    if (droite < -700 || gauche > 1980 || dessous < -400 || dessus > 1200 || (m > 0.5 && !vus)) return null;
    return q;
  };
  // le bord : le rectangle de la carte, aux coins arrondis, qui devient le disque du globe
  const mx = qx - s * vise.x, my = qy + s * vise.y;
  const demiL = mele(s * LARGEUR_PLAT, s, m), demiH = mele(s / P0, s, m);
  const rect = [mele(mx, qx, m), mele(my, qy, m), demiL, demiH, mele(s * 0.13, Math.min(demiL, demiH), m)];
  // la carte garde ses couleurs et ses frontières d'un bout à l'autre : les deux écrans les montrent
  return { anneau, rect, grilles: [[MONDE30, 1 - m], [MONDE5, m]], plat: 1, rond: [qx, qy, s] };
}

// ---- La peinture d'une image ----
function peindre(ctx, lueur, image, pays, glaces, terre) {
  const { contour, rect, plat, coins, rond: [cx, cy, r] } = image;
  let bord = new Path2D(), cadre;
  if (rect) {
    const [x, y, l, h, c] = rect;
    cadre = [x - l, y - h, x + l, y + h];
    bord.roundRect(x - l, y - h, 2 * l, 2 * h, c);
  } else if (coins > 0.5) {
    // la carte, et ses coins arrondis
    const xs = contour.map((p) => p[0]), ys = contour.map((p) => p[1]);
    const a = Math.min(...xs), c = Math.min(...ys);
    cadre = [a, c, Math.max(...xs), Math.max(...ys)];
    bord.roundRect(a, c, cadre[2] - a, cadre[3] - c, coins);
  } else {
    contour.forEach(([x, y], i) => (i ? bord.lineTo(x, y) : bord.moveTo(x, y)));
    bord.closePath();
    const xs = contour.map((p) => p[0]), ys = contour.map((p) => p[1]);
    cadre = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  }
  ctx.save();
  // la mer : en rond sur un globe, en biais sur la carte
  const rondeur = ctx.createRadialGradient(cx - r * 0.28, cy - r * 0.4, 0, cx - r * 0.28, cy - r * 0.4, r * 1.6);
  rondeur.addColorStop(0, "#4a7d9b"); rondeur.addColorStop(0.55, "#2a5068"); rondeur.addColorStop(1, "#132a39");
  ctx.fillStyle = rondeur;
  if (plat < 0.98) ctx.fill(bord);
  const biais = ctx.createLinearGradient(cx - r * 2.5, cy - r * 1.3, cx + r * 2.5, cy + r * 1.3);
  biais.addColorStop(0, "#3b6a86"); biais.addColorStop(1, "#1d3b4f");
  ctx.globalAlpha = plat;
  ctx.fillStyle = biais;
  if (plat > 0.02) ctx.fill(bord);
  ctx.globalAlpha = 1;
  ctx.clip(bord);
  // la grille
  ctx.lineWidth = 1;
  for (const [grille, o] of image.grilles) {
   if (o < 0.02) continue;
   ctx.strokeStyle = `rgba(220,235,243,${0.14 * o})`;
   ctx.beginPath();
   for (const g of grille) {
    const q = image.anneau(g, true);
    if (!q) continue;
    for (let i = 0; i < q.length; i += 2) {
      if (Number.isNaN(q[i])) continue;
      // un trait qui saute d'un bord à l'autre (la ligne passe derrière) n'est pas tiré
      if (i && Math.abs(q[i] - q[i - 2]) < r && Math.abs(q[i + 1] - q[i - 1]) < r) ctx.lineTo(q[i], q[i + 1]);
      else ctx.moveTo(q[i], q[i + 1]);
    }
   }
   ctx.stroke();
  }
  // les pays : d'un seul ton sur « La Terre », chacun le sien sur les cartes
  const chemins = [];
  for (const p of pays) {
    const chemin = new Path2D();
    let vide = true;
    for (const a of p.anneaux) {
      const q = image.anneau(a);
      if (!q) continue;
      vide = false;
      chemin.moveTo(q[0], q[1]);
      for (let i = 2; i < q.length; i += 2) chemin.lineTo(q[i], q[i + 1]);
      chemin.closePath();
    }
    if (!vide) chemins.push([p, chemin]);
  }
  // la mer plus claire le long des côtes : un seul trait large, peint quatre fois plus petit puis agrandi (deux traits
  // en pleine taille sur deux cents pays prenaient les neuf dixièmes de chaque image : 100 ms au lieu de 17)
  const { toile, pinceau } = lueur, m = ctx.getTransform();
  pinceau.setTransform(1, 0, 0, 1, 0, 0);
  pinceau.clearRect(0, 0, toile.width, toile.height);
  pinceau.setTransform(m.a / 4, 0, 0, m.d / 4, m.e / 4, m.f / 4);
  const tout = new Path2D();
  for (const [, chemin] of chemins) tout.addPath(chemin);
  pinceau.lineJoin = "round";
  pinceau.strokeStyle = "rgba(169,211,238,.2)";
  pinceau.lineWidth = 11;
  pinceau.stroke(tout);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(toile, 0, 0, toile.width * 4, toile.height * 4);
  ctx.restore();
  ctx.lineJoin = "round";
  for (const [p, chemin] of chemins) {
    ctx.fillStyle = p.glace ? "#e3e7ea" : couleur(terre, p.ton, plat);
    ctx.fill(chemin);
  }
  if (plat < 0.98 && glaces.length) {
    ctx.fillStyle = `rgba(227,231,234,${1 - plat})`;
    const g = new Path2D();
    for (const a of glaces) {
      const q = image.anneau(a);
      if (!q) continue;
      g.moveTo(q[0], q[1]);
      for (let i = 2; i < q.length; i += 2) g.lineTo(q[i], q[i + 1]);
      g.closePath();
    }
    ctx.fill(g);
  }
  // les frontières, qui apparaissent en quittant « La Terre »
  ctx.lineWidth = 0.6;
  for (const [p, chemin] of chemins) {
    ctx.strokeStyle = couleur(terre, p.glace ? "#aeb6bc" : "#6c7355", plat);
    ctx.stroke(chemin);
  }
  // la lumière : ronde sur « La Terre », en biais sur les cartes, comme sur les deux écrans
  const voile = (peinture, etapes, o) => {
    if (o < 0.02) return;
    etapes.forEach(([ou, c]) => peinture.addColorStop(ou, c));
    ctx.globalAlpha = o;
    ctx.fillStyle = peinture;
    ctx.fill(bord);
    ctx.globalAlpha = 1;
  };
  voile(ctx.createRadialGradient(cx - r * 0.32, cy - r * 0.44, 0, cx - r * 0.32, cy - r * 0.44, r * 1.64),
    [[0, "rgba(255,255,255,.2)"], [0.4, "rgba(255,255,255,.02)"], [0.7, "rgba(11,17,24,.12)"], [1, "rgba(11,17,24,.62)"]], 1 - plat);
  voile(ctx.createLinearGradient(cadre[0], cadre[1], cadre[2], cadre[3]),
    [[0, "rgba(255,255,255,.16)"], [0.55, "rgba(255,255,255,0)"], [1, "rgba(20,23,27,.2)"]], plat);
  ctx.restore();
  ctx.strokeStyle = `rgba(207,227,238,${mele(0.4, 0.45, plat)})`;
  ctx.lineWidth = mele(1.6, 2, plat);
  ctx.stroke(bord);
}

// Une image du passage, pour u de 0 (la vue de départ) à 1 (celle d'arrivée)
export function image(u, de, vers) {
  const [carte, globe] = de.plat ? [de, vers] : [vers, de];
  // « La Terre » se déroule ; « L'Europe » et « La France » se rejoignent en grossissant
  if (globe.planete) return deroulement(de.plat ? 1 - u : u, globe, carte);
  return grossissement(de.plat ? u : 1 - u, carte, globe);
}

export const duree = (de, vers) => {
  const [carte, globe] = de.plat ? [de, vers] : [vers, de];
  return globe.planete ? 1700 : Math.min(1600, 500 + 300 * Math.abs(Math.log2(globe.r / carte.r)));
};

// Les contours lus d'avance, pour que le premier passage parte sans attendre
export const preparer = (monde) => { lire(monde); };

// Joue le passage sur une toile ajoutée à la scène (après « apres »). marges : { dx, dy, k } du cadre dans la fenêtre.
// fini() est appelé quand l'image d'arrivée est peinte. Renvoie { toile, arreter }.
export function jouer({ scene, apres, monde, terres, de, vers, marges, fini }) {
  const pays = lire(monde);
  const glaces = (de.planete || vers.planete) && terres ? terres.filter((r) => r[0] === 1).map((r) => contourAngles(r, 20, 1)) : [];
  const { dx, dy, k } = marges, L = 1280 + 2 * dx, H = 800 + 2 * dy;
  // en mouvement, un point d'image par point de la scène suffit (au-delà, les grands écrans saccadent)
  const nettete = Math.min(1, (window.devicePixelRatio || 1) / k);
  const toile = document.createElement("canvas");
  toile.className = "toile-passage";
  toile.setAttribute("aria-hidden", "true");
  toile.width = Math.round(L * nettete); toile.height = Math.round(H * nettete);
  toile.style.cssText = `position:absolute;left:0;top:0;width:${L}px;height:${H}px;pointer-events:none`;
  const ctx = toile.getContext("2d");
  const petite = document.createElement("canvas");              // la mer claire des côtes (peindre)
  petite.width = Math.ceil(toile.width / 4); petite.height = Math.ceil(toile.height / 4);
  const lueur = { toile: petite, pinceau: petite.getContext("2d") };
  const terre = "#adb48f", total = duree(de, vers);
  let t0 = null, boucle = 0, secours = 0, finiDit = false;
  const poser = (u) => {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, toile.width, toile.height);
    ctx.setTransform(nettete, 0, 0, nettete, dx * nettete, dy * nettete);
    peindre(ctx, lueur, image(u, de, vers), pays, glaces, terre);
  };
  const arriver = () => {
    if (finiDit) return;
    finiDit = true;
    cancelAnimationFrame(boucle);
    clearTimeout(secours);
    poser(1);
    fini();
  };
  const pas = (maintenant) => {
    if (t0 === null) t0 = maintenant;                      // le premier dessin ne mange pas le début du mouvement
    const u = (maintenant - t0) / total;
    if (u >= 1) { arriver(); return; }
    poser(u);
    boucle = requestAnimationFrame(pas);
  };
  poser(0);
  if (apres && apres.parentNode === scene) apres.after(toile); else scene.prepend(toile);
  boucle = requestAnimationFrame(pas);
  secours = setTimeout(arriver, total + 600);             // onglet caché : les images ne viennent plus
  return { toile, arreter: () => { finiDit = true; cancelAnimationFrame(boucle); clearTimeout(secours); toile.remove(); } };
}
