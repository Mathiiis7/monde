// L'écran « La Terre » par enjeux (demande de l'auteur, 04/12/2026 ; plan dans docs/fiches/enjeux-plan.md, chaque
// entrée dans docs/fiches/enjeux-colonne.md) : à droite, une colonne qui va de comment marche la planète à ce que pèsent
// les humains ; en arrivant, le globe sans dessin ; un clic sur une entrée montre sur le globe les dessins de ses fiches
// (chacun ouvre sa fiche) et, pour une fiche, son sujet réparti sur la Terre (les calques), et la colonne dit l'enjeu en
// une ou deux phrases. Un clic sur une grande partie ne montre que les dessins de ses fiches, sans calque : le globe
// tourne, ils passent devant l'un après l'autre. Réglages et textes : site/donnees/enjeux.json.
import { el, svg } from "./outils.js";

const D = Math.PI / 180;
// la classe de chaque dessin sur la couche (terre-dessins.js), d'après sa clé dans paliers.json (planete.dessins)
const CLASSES = { ciel: "ciel", air: "air", volcan: "volcan", climat: "thermo", ocean: "baleine", cycles: "cycles", sols: "motte",
  risques: "cyclone", vivant: "oiseau", evolution: "arbre", ecosystemes: "abeille", forets: "foret", microbes: "virus",
  population: "personnes", nourrir: "epi", eau: "robinet", ressources: "rocher", energie: "pylone", pollutions: "usine",
  rechauffement: "glacon", empreinte: "cite" };
// les calques déjà dessinés par terre-dessins.js : une classe sur la couche les montre
const EXISTANTS = { plaques: "calque-plaques", climat: "calque-climat", courants: "calque-courants" };
// le Soleil, vu du globe : en haut à gauche et un peu devant, comme le dessin du Soleil et la lumière du globe
const SOLEIL = (() => { const v = [-0.75, 0.55, 0.37], n = Math.hypot(...v); return v.map((c) => c / n); })();

function projeter(lon, lat, rp) {
  const p = lat * D, q = lon * D, { c, e, n } = rp;
  const X = Math.cos(p) * Math.cos(q), Y = Math.cos(p) * Math.sin(q), Z = Math.sin(p);
  return { x: X * e[0] + Y * e[1], y: X * n[0] + Y * n[1] + Z * n[2], z: X * c[0] + Y * c[1] + Z * c[2] };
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
// la moitié de la Terre dans la nuit, vue de face : le bord de la nuit (un grand cercle), puis le bord du globe côté nuit
function traceNuit(g) {
  const [sx, sy, sz] = SOLEIL, n = Math.hypot(sx, sy);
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
    this.gReperes = svg("g", { class: "reperes", "aria-hidden": "true" });
    this.d.devant.unshift(this.gCalques);              // sous les dessins et sous les autres calques
    this.d.devant.push(this.gReperes);                 // les lieux nommés, par-dessus
    this.couche.classList.add("enjeux");

    const col = el("aside", { class: "colonne", "aria-label": this.cfg.titre }, el("h2", { texte: this.cfg.titre }));
    const ajouter = (e, niveau, parent) => {
      e.parent = parent;
      e.bouton = el("button", { class: "entree n" + niveau, "aria-expanded": "false", texte: e.titre, onclick: () => this.choisir(e) });
      e.detail = el("div", { class: "detail", hidden: true });
      col.append(e.bouton, e.detail);
      for (const f of e.entrees || []) ajouter(f, niveau + 1, e);
    };
    // le bilan n'a qu'une fiche : une seule entrée, au titre de la partie
    for (const p of this.cfg.parties) ajouter(p.seule ? { ...p.entrees[0], titre: p.titre } : p, 0, null);
    this.colonne = col;
    this.couche.append(col);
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
    e.bouton.setAttribute("aria-expanded", "true");
    this.remplir(e);
    e.detail.hidden = false;
    // la colonne défile jusqu'au texte choisi quand il dépasse en bas (les entrées du bas)
    const col = this.colonne, bas = e.detail.offsetTop + e.detail.offsetHeight + 12 - col.clientHeight;
    if (bas > col.scrollTop) col.scrollTop = Math.min(bas, e.bouton.offsetTop - 8);
    for (const k of this.dessinsDe(e)) if (CLASSES[k]) this.couche.classList.add("voir-" + CLASSES[k]);
    this.actifs = e.entrees ? [] : e.calques || [];
    for (const c of this.actifs) {
      if (EXISTANTS[c]) this.couche.classList.add(EXISTANTS[c]);
      const def = this.cfg.calques[c];
      if (def && def.fichier && !this.donnees[c]) this.charger(c, def);
    }
    this.d.majPlaques(); this.d.majClimat(); this.d.majCourants();
    if (e.vue && !e.entrees) this.globe.tenir(e.vue[0], e.vue[1]);
    else this.globe.lacher();
    this.cle = null;
    this.globe.rendre();
  }

  vider() {
    const e = this.choix;
    if (e) {
      e.bouton.classList.remove("choisi");
      e.bouton.setAttribute("aria-expanded", "false");
      e.detail.hidden = true;
      e.detail.replaceChildren();
    }
    for (const c of [...this.couche.classList]) if (c.startsWith("voir-") || c.startsWith("calque-")) this.couche.classList.remove(c);
    this.choix = null; this.actifs = [];
    this.d.majPlaques(); this.d.majClimat(); this.d.majCourants();
    this.globe.lacher();
    this.cle = null;
    this.globe.rendre();
  }

  // la phrase de l'enjeu, ses fiches, ce que montre le globe et ses sources
  remplir(e) {
    const det = e.detail;
    det.append(el("p", { class: "phrase", texte: e.phrase }));
    const fiches = (e.fiches || []).filter((f) => this.appli.page(f));
    if (fiches.length) det.append(el("p", { class: "fiches" }, el("span", { texte: fiches.length > 1 ? "Les fiches : " : "La fiche : " }),
      fiches.flatMap((f, i) => [i ? el("span", { texte: " · " }) : null, el("a", { href: this.appli.page(f), texte: f, onclick: (ev) => { ev.preventDefault(); this.appli.ouvrirSujet(f); } })])));
    const legendes = (e.entrees ? [] : e.calques || []).map((c) => this.cfg.calques[c]).filter((c) => c && c.legende);
    if (legendes.length) det.append(el("div", { class: "sur-globe" }, legendes.map((c) => el("p", { html: c.legende }))));
  }

  charger(c, def) {
    this.appli.charger("donnees/" + def.fichier).then((d) => {
      this.donnees[c] = { anneaux: (d.anneaux || []).map((r) => decoder(r, d.u)), traits: (d.traits || []).map((r) => decoder(r, d.u)) };
      this.cle = null;
      this.globe.rendre();
    }).catch((err) => console.error(err));
  }

  // À chaque dessin du globe : les calques de l'entrée choisie, seulement quand la vue a changé.
  maj(rp, g, cle) {
    if (cle === this.cle) return;
    this.cle = cle;
    this.disque.setAttribute("cx", g.cx); this.disque.setAttribute("cy", g.cy); this.disque.setAttribute("r", g.r);
    this.pNuit.setAttribute("d", this.actifs.includes("nuit") ? traceNuit(g) : "");
    this.gAires.replaceChildren();
    for (const c of this.actifs) {
      const def = this.cfg.calques[c], d = this.donnees[c];
      if (!def || def.sorte !== "aires" || !d) continue;
      const style = { fill: def.couleur, opacity: def.opacite ?? 1 };
      this.gAires.append(svg("path", { ...style, d: d.anneaux.map((pts) => traceAire(pts, rp, g)).join("") }));
      if (d.traits.length) this.gAires.append(svg("path", { class: "trait", stroke: def.couleur, d: d.traits.map((pts) => traceLigne(pts, rp, g)).join("") }));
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
