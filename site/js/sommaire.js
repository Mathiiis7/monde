// Le sommaire, premier écran de Monde (26/11/2026), refait le 24/12/2026 (choix de l'auteur, croquis outils/maquette/accueil/
// etoiles.html) : les six échelles, de la Terre à la maison, sur une courbe qui s'éloigne. Celle de devant est grande et
// nette, les autres de plus en plus transparentes. Un petit cadre montre où se trouve la suivante, comme l'encart d'un atlas,
// et deux traits vont jusqu'à elle. Un clic amène une partie devant, un second l'ouvre ; on peut aussi faire glisser, tourner
// la molette, ou prendre les flèches du clavier. L'histoire et Les grandes questions ne sont pas des échelles : à part,
// dans une barre en bas, un seul clic les ouvre.
// Une partie qui a des fiches est en clair ; les autres disent seulement leur nombre de sujets.
// Les sujets sont comptés dans index.html, cachés compris (ce qui est prévu) ; une fiche est un sujet qui porte un lien
// et n'est pas caché : une fiche retirée par un regroupement garde son lien mais est cachée (05/12/2026).
import { el, borne, calme, VERSION } from "./outils.js";
import { dessinerLivre } from "./dessin-livre.js";

const PETIT = { l: 60, h: 80 };   // le petit livre, en pixels de la carte (le grand fait 300 x 400)

// Les échelles : r, la largeur de l'image pour une hauteur de 1 ; h, sa hauteur à côté des autres ; cadre, où se trouve la
// suivante sur l'image [gauche, haut, largeur, hauteur], en parts de l'image. La Terre n'en a pas : les États montrent le même
// monde. Le cadre de la France est posé au milieu, pas sur une vraie ville : la ville de Monde n'en est pas une.
const ECHELLES = {
  planete: { r: 1, h: 1 },
  monde: { r: 760 / 432, h: .8, cadre: [.4767, .0919, .1183, .15], bord: .0587 },   // à plat, tailles justes (Hobo-Dyer) ; bord : le vide au-dessus et au-dessous
  europe: { r: 599 / 432, h: .86, cadre: [.212, .4433, .2611, .3864] },   // la France entière, Corse comprise (27/12/2026, demande de Mathis) : le cadre suit le pays, pas la forme de l'image suivante
  france: { r: 599 / 432, h: .86, cadre: [.56, .47, .06, .06] },
  ville: { r: 599 / 432, h: .86, cadre: [.834, .8405, .067, .067] },
  maison: { r: 599 / 432, h: .86 }
};
// La courbe : z = 0 devant, z = 1 la suivante, z = -1 la précédente. [z, x, y, hauteur, taille du nom]
const COURBE = [[-7, 190, 70, 14, 14], [-6, 160, 110, 24, 14], [-5, 112, 160, 36, 14], [-4, 76, 220, 50, 14], [-3, 62, 302, 70, 15], [-2, 84, 416, 104, 17], [-1, 188, 566, 160, 21],
  [0, 585, 372, 440, 44], [1, 1020, 440, 190, 24], [2, 1152, 262, 120, 18], [3, 1206, 152, 78, 15], [4, 1232, 86, 52, 14], [5, 1246, 42, 36, 14], [6, 1255, 0, 26, 14], [7, 1262, -40, 14, 14]];
const NET_IMAGE = [[0, 1], [.12, 1], [1, .6], [2, .32], [3, .17], [4, .09], [5, .05]];
const NET_NOM = [[0, 1], [1, .9], [2, .6], [2.7, 0], [5, 0]];

// Toute la courbe est réduite vers le haut, pour laisser sa place à la barre du bas (24/12/2026)
const REDUIT = .87, VERS = { x: 640, y: 30 };

// Une valeur entre des repères [z, valeurs…], en courbe douce
function suivre(reperes, z) {
  const n = reperes.length - 1;
  z = borne(z, reperes[0][0], reperes[n][0]);
  let i = 0;
  while (i < n - 1 && z > reperes[i + 1][0]) i++;
  const a = reperes[Math.max(0, i - 1)], b = reperes[i], c = reperes[i + 1], e = reperes[Math.min(n, i + 2)], u = (z - b[0]) / (c[0] - b[0]);
  return b.slice(1).map((p1, k) => {
    const p0 = a[k + 1], p2 = c[k + 1], p3 = e[k + 1];
    return .5 * (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (3 * p1 - p0 - 3 * p2 + p3) * u * u * u);
  });
}

export class Sommaire {
  constructor(couche, cfg, donnees, appli) {
    const reglages = appli.reglages;
    this.appli = appli;
    this.couche = couche;
    this.parties = [];     // les échelles, dans l'ordre
    const cases = reglages.ordre.filter((id) => reglages.paliers[id].type !== "sommaire").map((id) => {
      const section = document.querySelector(`#sommaire section[data-palier="${id}"]`);
      const sujets = section ? section.querySelectorAll("li").length : 0;
      const fiches = section ? section.querySelectorAll("li:not([hidden]) a[href]").length : 0;
      const p = reglages.paliers[id], echelle = ECHELLES[id];
      // une partie écrite dit juste son nombre de fiches, sans leurs titres (26/11/2026)
      const compte = fiches ? (fiches === 1 ? "1 fiche" : fiches + " fiches") : (sujets === 1 ? "1 sujet" : sujets + " sujets") + ", aucune fiche";
      // une partie close (« clos » dans paliers.json : tout y est validé) ajoute « , fini » à son compte (07/12/2026)
      const lignes = p.clos ? [compte + ", ", el("span", { class: "fini", texte: "fini" })] : [compte];
      const image = p.type === "livre" ? petitLivre(p, appli) : echelle ? toile(`site/dessins/sommaire/${id}.webp`)
        : el("img", { src: `site/dessins/sommaire/${id}.svg` + (VERSION ? "?v=" + VERSION : ""), alt: "", "aria-hidden": "true", draggable: "false" });
      const a = el("a", { class: "partie" + (echelle ? " portee" : " a-part") + (fiches ? " ecrite" : " vide") + (p.clos ? " clos" : ""), href: "#" + id, draggable: "false" },
        el("div", { class: "image" }, image), el("div", { class: "nom" }, el("h2", { texte: p.nom }), el("p", { class: "compte" }, lignes)));
      const dit = p.nom + " : " + compte + (p.clos ? ", fini" : "");
      a.setAttribute("aria-label", dit);
      if (echelle) this.parties.push({ id, a, image, dit, ...echelle });
      return { a, echelle };
    });
    this.lien = el("canvas", { class: "liens", "aria-hidden": "true" });
    couche.append(el("div", { class: "sommaire-ecran" }, el("h1", { texte: "Monde" }),
      el("nav", { class: "parties", "aria-label": "Les parties de Monde" }, cases.filter((c) => c.echelle).map((c) => c.a),
        el("div", { class: "barre" }, cases.filter((c) => !c.echelle).map((c) => c.a))), this.lien));
    // en revenant d'une échelle, elle est devant ; sinon, la Terre
    this.t = this.but = Math.max(0, this.parties.findIndex((p) => p.id === appli.avant));
    for (const p of this.parties) p.image.prete.then(() => this.poser());
    this.ecouter();
    this.poser();
  }

  redimensionner() { this.poser(); }

  detruire() {
    this.fini.abort();
    cancelAnimationFrame(this.image);
  }

  // ---- Les gestes ----
  ecouter() {
    this.fini = new AbortController();
    const signal = this.fini.signal, couche = this.couche;
    let prise = null, glisse = false, repos = 0;
    couche.addEventListener("pointerdown", (ev) => {
      glisse = false;
      if (ev.button === 0) prise = { x: ev.clientX, but: this.but };
    }, { signal });
    // vers la gauche, la suivante vient ; au lâcher, la plus proche se met devant
    addEventListener("pointermove", (ev) => {
      if (!prise) return;
      const d = (prise.x - ev.clientX) * this.appli.k();
      if (Math.abs(d) > 6) glisse = true;
      if (glisse) { couche.classList.add("tire"); this.aller(prise.but + d / 300); }
    }, { signal });
    const lacher = () => {
      if (!prise) return;
      if (glisse) { const e = this.but - prise.but; this.aller(Math.abs(e) > .15 && Math.abs(e) < .5 ? prise.but + Math.sign(e) : Math.round(this.but)); }
      prise = null;
      couche.classList.remove("tire");
    };
    addEventListener("pointerup", lacher, { signal });
    addEventListener("pointercancel", lacher, { signal });
    couche.addEventListener("wheel", (ev) => {
      if (ev.ctrlKey) return;                              // le zoom du navigateur
      ev.preventDefault();
      if (!ev.deltaY) return;
      // un cran de molette, une partie ; sur un pavé tactile, un geste continu (une suite de petits mouvements) aussi
      const continu = Date.now() < repos;
      repos = Date.now() + 160;
      if (continu) return;
      this.aller(Math.round(this.but) + Math.sign(ev.deltaY));
    }, { signal, passive: false });
    addEventListener("keydown", (ev) => {
      const s = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[ev.key];
      if (!s || ev.altKey || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
      ev.preventDefault();
      this.aller(Math.round(this.but) + s);
    }, { signal });
    couche.addEventListener("click", (ev) => {
      const a = ev.target.closest(".partie");
      if (!a || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
      if (glisse && ev.detail) { ev.preventDefault(); return; }       // la fin d'un glissement n'est pas un clic
      const i = this.parties.findIndex((p) => p.a === a);
      if (i >= 0 && i !== Math.round(this.but)) { ev.preventDefault(); this.aller(i); }   // déjà devant, ou à part : le lien s'ouvre
    }, { signal });
  }

  aller(but) {
    this.but = borne(but, 0, this.parties.length - 1);
    if (calme()) { this.t = this.but; this.poser(); return; }
    if (this.enRoute || this.t === this.but) return;
    this.enRoute = true;
    this.couche.classList.add("bouge");
    let avant = performance.now();
    const pas = (h) => {
      // la même vitesse quel que soit l'écran (60 ou 144 images par seconde)
      this.t += (this.but - this.t) * (1 - Math.pow(.89, borne((h - avant) / 16.7, .2, 4)));
      avant = h;
      if (Math.abs(this.but - this.t) < .002) this.t = this.but;
      this.enRoute = this.t !== this.but;
      this.couche.classList.toggle("bouge", this.enRoute);
      this.poser();
      if (this.enRoute) this.image = requestAnimationFrame(pas);
    };
    this.image = requestAnimationFrame(pas);
  }

  // ---- Le dessin : chaque partie à sa place pour la position t ----
  poser() {
    const net = (devicePixelRatio || 1) / (this.appli.k() || 1);
    this.boites = this.parties.map((p, i) => {
      const z = i - this.t, az = Math.abs(z), [x0, y0, g0, f] = suivre(COURBE, z), h0 = g0 * REDUIT;
      const x = VERS.x + (x0 - VERS.x) * REDUIT, y = VERS.y + (y0 - VERS.y) * REDUIT, h = h0 * p.h, w = h * p.r, st = p.a.style;
      st.left = x - w / 2 + "px"; st.top = y - h / 2 + "px"; st.width = w + "px"; st.height = h + "px";
      st.zIndex = 30 - Math.round(az * 4);
      st.setProperty("--net", suivre(NET_IMAGE, az)[0]);
      st.setProperty("--net-nom", suivre(NET_NOM, az)[0]);
      st.setProperty("--net-compte", borne(z < 0 ? 1 + z * 2 : 2.4 - z * 1.4, 0, 1));
      st.setProperty("--f", Math.max(14, f * .92) + "px");
      st.setProperty("--ecart", 6 + h0 * .025 + "px");
      const devant = i === Math.round(this.but);
      p.a.classList.toggle("devant", devant);
      p.a.setAttribute("aria-label", p.dit + (devant ? ", ouvrir" : ", amener devant"));
      p.image.montrer(w * net);
      return [x - w / 2, y - h / 2, w, h];
    });
    this.relier(net);
  }

  forme(g, i) {
    const [x, y, w, h] = this.boites[i], p = this.parties[i];
    g.beginPath();
    if (p.id === "planete") g.arc(x + w / 2, y + h / 2, h * .4444, 0, 7);
    else { const b = (p.bord || 0) * h; g.roundRect(x, y + b, w, h - 2 * b, h * (p.bord ? .046 : .06)); }
  }

  // Les liens de la partie de devant : du petit cadre à la suivante, et, plus pâle, depuis la précédente
  relier(net) {
    const c = this.lien, L = Math.round(1280 * net), H = Math.round(800 * net), g = c.getContext("2d");
    if (c.width !== L || c.height !== H) { c.width = L; c.height = H; }
    g.setTransform(net, 0, 0, net, 0, 0);
    g.clearRect(0, 0, 1280, 800);
    const effacer = (tracer) => { g.save(); g.globalCompositeOperation = "destination-out"; g.globalAlpha = 1; g.fillStyle = "#000"; tracer(); g.fill(); g.restore(); };
    for (let i = 0; i < this.parties.length - 1; i++) {
      const e = i - this.t, vif = e >= 0 ? borne(1 - e, 0, 1) : e > -1 ? 1 + e * .6 : borne(.4 * (2 + e), 0, 1);
      if (vif < .01) continue;
      const A = this.boites[i], B = this.boites[i + 1], cd = this.parties[i].cadre;
      const k = cd && [A[0] + cd[0] * A[2], A[1] + cd[1] * A[3], cd[2] * A[2], cd[3] * A[3]];
      const de = k ? [[k[0], k[1]], [k[0] + k[2], k[1]], [k[0] + k[2], k[1] + k[3]], [k[0], k[1] + k[3]]]
        : Array.from({ length: 60 }, (_, j) => [A[0] + A[2] / 2 + Math.cos(j * Math.PI / 30) * A[3] * .4444, A[1] + A[3] / 2 + Math.sin(j * Math.PI / 30) * A[3] * .4444]);
      // les traits vont au bord de l'image suivante qui fait face au cadre, jamais sur son nom, écrit dessous
      const cx = k ? k[0] + k[2] / 2 : A[0] + A[2] / 2, cy = k ? k[1] + k[3] / 2 : A[1] + A[3] / 2, b = (this.parties[i + 1].bord || 0) + .06;
      const xb = B[0] + borne(.5 + (cx - B[0] - B[2] / 2) / 90, 0, 1) * B[2], vers = [[xb, B[1] + b * B[3], 1], [xb, B[1] + (1 - b) * B[3], 1]];
      const o = enveloppe([...de, ...vers]);
      const degrade = (a, z) => { const q = g.createLinearGradient(cx, cy, xb, B[1] + B[3] / 2); q.addColorStop(0, `rgb(238 240 242 / ${a})`); q.addColorStop(1, `rgb(238 240 242 / ${z})`); return q; };
      g.globalAlpha = vif;
      g.fillStyle = degrade(.13, .03);
      g.beginPath(); o.forEach((p) => g.lineTo(p[0], p[1])); g.fill();
      effacer(() => this.forme(g, i));                     // le voile ne ternit pas la carte
      g.strokeStyle = degrade(.85, .35); g.lineWidth = 1.1;
      g.beginPath();
      o.forEach((p, j) => { const q = o[(j + 1) % o.length]; if (p[2] !== q[2]) { g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); } });
      g.stroke();
      if (k) {
        const n = borne(A[3] / 200, .7, 1.8), cadre = () => { g.beginPath(); g.roundRect(...k, 2); };
        effacer(cadre);
        cadre();
        g.strokeStyle = "rgb(20 23 27 / .55)"; g.lineWidth = n + 2; g.stroke();
        g.strokeStyle = "#fff"; g.lineWidth = n; g.stroke();
      }
      effacer(() => this.forme(g, i + 1));
      if (k && e > -.5) { this.forme(g, i + 1); g.globalAlpha = vif * .6; g.strokeStyle = "#eef0f2"; g.lineWidth = 1.2; g.stroke(); }   // le même filet que son cadre
    }
  }
}

// Le contour le plus court autour de points
function enveloppe(pts) {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), tourne = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const moitie = (l) => { const o = []; for (const q of l) { while (o.length > 1 && tourne(o[o.length - 2], o[o.length - 1], q) <= 0) o.pop(); o.push(q); } o.pop(); return o; };
  return [...moitie(p), ...moitie([...p].reverse())];
}

// L'image d'une échelle, réduite d'avance en plusieurs tailles : lisse en petit, et rien à redessiner pendant le trajet
function toile(adresse) {
  const c = el("canvas", { "aria-hidden": "true" }), tailles = [], img = new Image();
  let la = -1, voulue = 0;
  c.montrer = (l) => {
    voulue = l;
    if (!tailles.length) return;
    let n = 0;
    while (n < tailles.length - 1 && tailles[n + 1].width >= l) n++;
    if (n === la) return;
    la = n;
    c.width = tailles[n].width; c.height = tailles[n].height;
    c.getContext("2d").drawImage(tailles[n], 0, 0);
  };
  c.prete = new Promise((fini) => {
    img.onload = () => {
      let avant = img, l = img.naturalWidth, h = img.naturalHeight;
      while (l > 50) {
        const t = document.createElement("canvas"), g = t.getContext("2d");
        t.width = Math.round(l); t.height = Math.round(h);
        g.imageSmoothingQuality = "high";
        g.drawImage(avant, 0, 0, t.width, t.height);
        tailles.push(t);
        avant = t; l /= 1.5; h /= 1.5;
      }
      c.montrer(voulue);
      c.dataset.prete = "";
      fini();
    };
    img.onerror = () => fini();
    img.src = adresse + (VERSION ? "?v=" + VERSION : "");
  });
  return c;
}

// Le vieux livre du palier de l'histoire, en petit : même dessin, même tirage, sans titre ni frise.
// Réduit tel quel, son grain de cuir (des filtres de bruit) tombe sous le pixel et fait du crépi (26/11/2026 :
// « très pixellisé ») : on le dessine donc en grand dans une image, puis on la réduit par moitiés, en lissant.
function petitLivre(p, appli) {
  const d = dessinerLivre({ u: p.usure, graine: p.tirage });
  const toile = el("canvas", { class: "petit-livre", "aria-hidden": "true" });
  const code = d.couverture.replace("<svg ", `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="400" `);
  const img = new Image();
  img.onload = () => {
    // la taille à l'écran, en pixels réels : celle de la carte, agrandie ou réduite à la fenêtre, fois la densité de l'écran
    const k = (devicePixelRatio || 1) / (appli.k ? appli.k() || 1 : 1);
    const L = Math.round(PETIT.l * k), H = Math.round(PETIT.h * k);
    let c = document.createElement("canvas");
    c.width = 600; c.height = 800;
    c.getContext("2d").drawImage(img, 0, 0, 600, 800);
    while (c.width / 2 >= L) {
      const n = document.createElement("canvas");
      n.width = Math.round(c.width / 2); n.height = Math.round(c.height / 2);
      const g = n.getContext("2d");
      g.imageSmoothingQuality = "high";
      g.drawImage(c, 0, 0, n.width, n.height);
      c = n;
    }
    toile.width = L; toile.height = H;
    const g = toile.getContext("2d");
    g.imageSmoothingQuality = "high";
    g.drawImage(c, 0, 0, L, H);
  };
  img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(code);
  return toile;
}
