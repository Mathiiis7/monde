// L'écran « La Terre » par enjeux (demande de l'auteur, 04/12/2026 ; plan dans docs/fiches/enjeux-plan.md, chaque
// entrée dans docs/fiches/enjeux-colonne.md) : à droite, une colonne qui va de comment marche la planète à ce que pèsent
// les humains ; en arrivant, le globe sans dessin ; un clic sur une entrée montre sur le globe son sujet réparti sur la
// Terre (les calques ; pour « Une planète faite pour la vie », le Soleil, la Lune et l'air), et la colonne dit l'enjeu en
// une ou deux phrases, avec le lien de ses fiches. Depuis le 04/12/2026, plus aucun dessin posé sur la Terre (voir
// CLASSES). Un clic sur une grande partie dit sa phrase, le globe tourne seul. Réglages et textes : site/donnees/enjeux.json.
import { el, svg } from "./outils.js";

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
// un point du globe : un rond, ou un triangle pointe en haut (un volcan), de rayon r en pixels
function tracePoint(x, y, r, forme) {
  if (forme === "triangle") return `M${R1(x)} ${R1(y - r)}L${R1(x + r * 0.95)} ${R1(y + r * 0.7)}L${R1(x - r * 0.95)} ${R1(y + r * 0.7)}Z`;
  return `M${R1(x - r)} ${R1(y)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
}
// une grille (lignes de la carte en suites « classe, longueur », classe 0 = vide) : un carreau par suite, recoupé tous
// les 6 degrés pour suivre la courbure ; seulement les carreaux de face. Une carte des seules terres (« surTerre » dans
// enjeux.json) est découpée à la forme des terres du globe (terre-dessins.js, clipTerres)
// Une grille plus grossière (f cases de côté en une : 1 degré pour f = 2), pour le globe qui bouge : quatre fois moins
// de carreaux à tracer et à peindre, la grille fine revient dès qu'il s'arrête (à-coups signalés par l'auteur,
// 05/12/2026 ; mesuré avec outils/site/mesurer-fluidite.mjs : f = 2 suffit, f = 1 laisse des à-coups sur le
// réchauffement et l'empreinte). Chaque grande case prend la classe la plus fréquente de ses petites cases remplies, si au moins un tiers
// le sont ; sinon elle reste vide.
export function grossir(d, f) {
  const { u, lon0, lat0, lignes } = d, rangees = lignes.map((suite) => {
    const r = [];
    for (let j = 0; j < suite.length; j += 2) for (let k = 0; k < suite[j + 1]; k++) r.push(suite[j]);
    return r;
  });
  const larg = rangees[0].length, out = [];
  for (let i = 0; i < rangees.length; i += f) {
    const suite = [];
    for (let x = 0; x < larg; x += f) {
      const n = {}; let pleines = 0, tout = 0, c = 0;
      for (let a = i; a < Math.min(i + f, rangees.length); a++) for (let b = x; b < Math.min(x + f, larg); b++) {
        const v = rangees[a][b]; tout++;
        if (v > 0) { pleines++; n[v] = (n[v] || 0) + 1; if (!c || n[v] > n[c]) c = v; }
      }
      if (3 * pleines < tout) c = 0;
      if (suite.length && suite[suite.length - 2] === c) suite[suite.length - 1]++; else suite.push(c, 1);
    }
    out.push(suite);
  }
  return { u: u * f, lon0, lat0, lignes: out };
}
// Le globe bouge-t-il ? Oui si la vue a changé il y a moins de 200 ms ; dans ce cas, une fois qu'il s'arrête, refaire
// (rappel) le dessin en grille fine.
const ARRET = 200;
export function enMouvement(objet, rappel) {
  const t = performance.now(), bouge = t - (objet.vuChange || 0) < ARRET;
  objet.vuChange = t;
  clearTimeout(objet.minuteurFin);
  if (bouge) objet.minuteurFin = setTimeout(() => { objet.vuChange = 0; rappel(); }, ARRET);
  return bouge;
}
function traceGrille(d, rp, g, nc) {
  const { u, lon0, lat0, lignes } = d, out = Array.from({ length: nc }, () => "");
  const pt = (lon, lat) => { const q = projeter(lon, lat, rp); return { x: R1(g.cx + g.r * q.x), y: R1(g.cy - g.r * q.y), z: q.z }; };
  lignes.forEach((suite, i) => {
    const haut = lat0 - i * u, bas = haut - u;
    let lon = lon0;
    for (let j = 0; j < suite.length; j += 2) {
      const c = suite[j], fin = lon + suite[j + 1] * u;
      if (c > 0 && c <= nc) for (let a = lon; a < fin - 1e-9; a += 6) {
        const b = Math.min(a + 6, fin), q = [pt(a, haut), pt(b, haut), pt(b, bas), pt(a, bas)];
        if (q[0].z + q[1].z + q[2].z + q[3].z > 0) out[c - 1] += "M" + q.map((v) => v.x + " " + v.y).join("L") + "Z";
      }
      lon = fin;
    }
  });
  return out;
}
// la moitié de la Terre dans la nuit, vue de face : le bord de la nuit (un grand cercle), puis le bord du globe côté nuit
// L'axe de la Terre, vu d'ici, quand le Soleil est dessiné à gauche (demande de l'auteur, 05/12/2026) : penché de
// 23,44° par rapport à la perpendiculaire à l'orbite, il garde toujours la même direction dans l'espace. Le Soleil restant
// à gauche, l'axe semble donc tourner au fil de l'année : au solstice de décembre, le pôle Nord penche à l'opposé du
// Soleil (à droite), à celui de juin vers lui, aux équinoxes vers nous ou loin de nous. Renvoie la latitude du point du
// globe qui nous fait face et le roulis (l'axe penché à l'écran, en degrés vers la droite).
const INCLINAISON = 23.44;
function axeDuJour(date = new Date()) {
  const solstice = Date.UTC(date.getUTCFullYear() - 1, 11, 21);
  const phi = 2 * Math.PI * (((date - solstice) / 864e5) % 365.25) / 365.25, i = INCLINAISON * D;
  const ax = Math.sin(i) * Math.cos(phi), ay = Math.cos(i), az = Math.sin(i) * Math.sin(phi);
  return { lat: Math.asin(az) / D, roulis: Math.atan2(ax, ay) / D };
}

function traceNuit(g, so) {
  const [sx, sy, sz] = directionSoleil(g, so), n = Math.hypot(sx, sy);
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
    this.d.devant.unshift(this.gCalques);              // sous les dessins et sous les autres calques
    this.d.devant.push(this.gReperes);                 // les lieux nommés, par-dessus
    this.couche.classList.add("enjeux");

    const col = el("aside", { class: "colonne", "aria-label": this.cfg.titre }, el("h2", { texte: this.cfg.titre }));
    const entrees = [];
    const ajouter = (e, niveau, parent) => {
      e.parent = parent;
      entrees.push(e);
      // une entrée qui en regroupe d'autres, sans fiche à elle (« groupe ») : son texte s'ouvre sans encadré, pour la
      // distinguer d'une entrée qui a sa fiche (demande de l'auteur, 05/12/2026)
      const groupe = e.entrees ? " groupe" : "";
      e.bouton = el("button", { class: "entree n" + niveau + groupe, "aria-expanded": "false", texte: e.titre, onclick: () => this.choisir(e) });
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
    const voulu = new URLSearchParams(location.search).get("enjeu");
    const e = voulu && entrees.find((x) => x.titre === voulu || x.autreTitre === voulu);
    if (e) requestAnimationFrame(() => requestAnimationFrame(() => this.choisir(e)));   // une fois l'écran posé
    // les légendes de l'entrée choisie : en bas à gauche, comme celles des climats et des courants avant (choix de l'auteur, 05/12/2026)
    this.legendes = el("div", { class: "legendes-globe", hidden: true });
    this.couche.append(col, this.legendes);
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
    // plus de point devant l'entrée choisie : les autres s'estompent, celles de sa grande partie un peu moins (demande
    // de l'auteur, 05/12/2026)
    const partie = (x) => (x.parent ? partie(x.parent) : x);
    for (const x of this.entrees) if (x !== e && partie(x) === partie(e)) x.bouton.classList.add("famille");
    this.colonne.classList.add("avec-choix");
    e.bouton.setAttribute("aria-expanded", "true");
    this.remplir(e);
    e.detail.hidden = false;
    // la colonne défile jusqu'au texte choisi quand il dépasse en bas (les entrées du bas)
    const col = this.colonne, bas = e.detail.offsetTop + e.detail.offsetHeight + 12 - col.clientHeight;
    if (bas > col.scrollTop) col.scrollTop = Math.min(bas, e.bouton.offsetTop - 8);
    for (const k of this.dessinsDe(e)) if (CLASSES[k]) this.couche.classList.add("voir-" + CLASSES[k]);
    this.actifs = e.entrees ? [] : e.calques || [];
    // dès que le Soleil est dessiné (une entrée qui le montre, ou la grande partie qui la contient), la nuit l'est aussi,
    // en face de lui, et l'axe de la Terre penche comme en vrai (demande de l'auteur, 05/12/2026)
    const soleil = this.dessinsDe(e).includes("ciel");
    if (soleil && !this.actifs.includes("nuit")) this.actifs = [...this.actifs, "nuit"];
    for (const c of this.actifs) {
      if (EXISTANTS[c]) this.couche.classList.add(EXISTANTS[c]);
      const def = this.cfg.calques[c];
      if (def && def.fichier && !this.donnees[c]) this.charger(c, def);
    }
    this.d.majPlaques(); this.d.majClimat(); this.d.majCourants();
    if (soleil) {
      // le Soleil et la Lune : l'axe penché de la saison du jour, et la Terre tourne sur elle-même autour de lui
      const a = axeDuJour();
      this.globe.roulisVise = a.roulis;
      this.globe.tenu = false;
      this.globe.allerVers(this.globe.etat.lon, a.lat);
    } else if (e.vue && !e.entrees && this.actifs.includes("reperes") && !this.reperesVus(e)) {
      // seule exception : des lieux nommés sur le globe, cachés de l'autre côté ; il se tourne alors vers eux
      this.globe.tenir(e.vue[0], e.vue[1]);
    } else if (e.vue && !e.entrees) {
      // le globe s'arrête là où il est, sans se tourner vers un endroit (demande du 05/12/2026 : le recentrage ne
      // servait à rien, et pendant qu'il tournait les cartes se dessinaient en grandes cases) ; la carte fine tout de suite
      this.globe.tenirIci();
      this.vuChange = 0;
      if (this.d.climats) this.d.climats.vuChange = 0;
    } else this.globe.lacher();
    this.cle = null;
    this.globe.rendre();
  }

  // les lieux nommés de l'entrée sont-ils tous sur la face visible ? (le centre de la vue est etat.lon, etat.lat ; un
  // repère est dessiné quand il est assez devant, q.z >= 0.2, comme dans maj)
  reperesVus(e) {
    const r = Math.PI / 180, { lon, lat } = this.globe.etat;
    return (e.reperes || []).every((m) => Math.sin(lat * r) * Math.sin(m.lat * r) + Math.cos(lat * r) * Math.cos(m.lat * r) * Math.cos((m.lon - lon) * r) >= 0.2);
  }

  vider() {
    this.cacherBulle();
    const e = this.choix;
    if (e) {
      e.bouton.classList.remove("choisi");
      for (const x of this.entrees) x.bouton.classList.remove("famille");
      this.colonne.classList.remove("avec-choix");
      e.bouton.setAttribute("aria-expanded", "false");
      e.detail.hidden = true;
      e.detail.replaceChildren();
    }
    this.legendes.replaceChildren();
    this.legendes.hidden = true;
    for (const c of [...this.couche.classList]) if (c.startsWith("voir-") || c.startsWith("calque-")) this.couche.classList.remove(c);
    this.choix = null; this.actifs = [];
    this.d.majPlaques(); this.d.majClimat(); this.d.majCourants();
    this.globe.roulisVise = 0;
    this.globe.lacher();
    this.cle = null;
    this.globe.rendre();
  }

  // la phrase de l'enjeu, ses fiches, ce que montre le globe et ses sources
  remplir(e) {
    const det = e.detail;
    det.append(el("p", { class: "phrase" }, e.note
      ? el("span", { class: "notee", tabindex: "0", role: "button", "aria-expanded": "false", texte: e.phrase })
      : e.phrase));
    const fiches = (e.fiches || []).filter((f) => this.appli.page(f));
    if (fiches.length) det.append(el("p", { class: "fiches" }, el("span", { texte: fiches.length > 1 ? "Les fiches : " : "La fiche : " }),
      fiches.flatMap((f, i) => [i ? el("span", { texte: " · " }) : null, el("a", { href: this.appli.page(f), texte: f, onclick: (ev) => { ev.preventDefault(); this.appli.ouvrirSujet(f); } })])));
    // un chiffre de l'enjeu, avec sa source (enjeux.json, « chiffre »)
    if (e.chiffre) det.append(el("p", { class: "chiffre", html: e.chiffre }));
    const legendes = (e.entrees ? [] : e.calques || []).map((c) => this.cfg.calques[c]).filter((c) => c && c.legende);
    // une pastille reste sur la même ligne que son nom, quand il est court
    // (et un grand nombre ne se coupe pas en fin de ligne, « 4 525 », 05/12/2026)
    const coller = (h) => h.replace(/(\d) (\d{3})/g, "$1 $2").replace(/(<span class="pastille[^"]*"[^>]*><\/span>)([^<;]{1,45}?)(?=\s*<span class="pastille|\s*;|$)/g, '<span class="cle">$1$2</span>');
    // ce que montre la carte, puis sa source sur une ligne à part (enjeux.json, « legende » et « source », 05/12/2026)
    this.legendes.replaceChildren(...legendes.map((c) => el("p", {},
      el("span", { class: "dit", html: coller(c.legende) }), c.source ? el("span", { class: "source", html: c.source }) : null)));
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
    const { note, pourquoi, pertes } = this.choix.note;
    const titre = el("b", { texte: "Fiabilité : " + note + " sur 10" });
    titre.style.color = couleurNote(note);
    p.after(el("div", { class: "detail-note" }, titre,
      pertes.length ? el("ul", { "aria-label": "Ce qui fait baisser la note" },
        pertes.map(([n, quoi]) => el("li", {}, el("b", { texte: "−" + n }), el("span", { texte: quoi })))) : null,
      el("p", { texte: pourquoi })));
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
      } else if (def.sorte === "grille") this.donnees[c] = d;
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
    this.pNuit.setAttribute("d", this.actifs.includes("nuit") ? traceNuit(g, this.d.soleil) : "");
    this.gAires.replaceChildren(); this.gMer.replaceChildren();
    // dessous les grilles, puis les aires, les lignes et les points par-dessus ; un chemin par classe de couleur
    const ORDRE = ["grille", "aires", "lignes", "points"];
    const actifs = this.actifs.filter((c) => this.cfg.calques[c] && this.donnees[c])
      .sort((a, b) => ORDRE.indexOf(this.cfg.calques[a].sorte) - ORDRE.indexOf(this.cfg.calques[b].sorte));
    const grilles = actifs.some((c) => this.cfg.calques[c].sorte === "grille");
    const bouge = grilles && enMouvement(this, () => { this.cle = null; this.globe.rendre(); });
    for (const c of actifs) {
      const def = this.cfg.calques[c], op = def.opacite ?? 1;
      let d = this.donnees[c];
      if (def.sorte === "grille" && bouge) d = d.gros ??= grossir(d, 2);
      // un voile sombre sur tout le globe, pour un calque qui se lit sur fond de nuit (les lumières)
      if (def.voile) this.gAires.append(svg("circle", { class: "voile", cx: g.cx, cy: g.cy, r: g.r, opacity: def.voile }));
      if (def.sorte === "aires") {
        this.gAires.append(svg("path", { fill: def.couleur, opacity: op, d: d.anneaux.map((pts) => traceAire(pts, rp, g)).join("") }));
        if (d.traits.length) this.gAires.append(svg("path", { class: "trait", stroke: def.couleur, d: d.traits.map((pts) => traceLigne(pts, rp, g)).join("") }));
      } else if (def.sorte === "grille") {
        // une carte des seules terres : ses chemins dans un groupe découpé une seule fois aux terres
        const dans = def.surMer ? this.gMer
          : def.surTerre ? this.gAires.appendChild(svg("g", { "clip-path": `url(#${this.d.id}-terres)` })) : this.gAires;
        traceGrille(d, rp, g, def.classes.length).forEach((s, i) => {
          if (s) dans.append(svg("path", { class: "case", fill: def.classes[i].couleur, stroke: def.classes[i].couleur, opacity: op * (def.classes[i].opacite ?? 1), d: s }));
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
