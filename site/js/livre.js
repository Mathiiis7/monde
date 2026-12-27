// Le livre d'histoire d'une partie (choix du 27/12/2026 : un livre par partie ; avant, un seul livre, écran à lui seul depuis
// le 25/11/2026). Un petit livre fermé, posé en bas à gauche de l'écran de la partie, par-dessus la carte ; un clic, ou
// Entrée, l'ouvre en grand : la carte s'efface, la couverture tourne, puis la fiche arrive dans le panneau de droite de
// l'accueil (accueil.js, ouvrirLecteur). La croix et Échap le referment et ramènent à la carte. Un vieux livre légèrement
// usé (dessin-livre.js, maquette outils/maquette/livre/vieux.html) ; rien ne bouge tout seul.
// Ouvert, un dessin par étape de la fiche sur la page de droite, de fausses lignes à gauche. Quand la fiche change
// d'étape, elle prévient l'accueil, qui le dit au livre (etape) : une feuille tourne vers l'avant ou vers l'arrière.
// Chaque livre est décrit dans paliers.json, « livre » de sa partie : sujet (le titre et le nom de la fiche dans
// index.html), planches (le nombre de dessins ; sans lui, le livre ne se montre pas), dossier (ses dessins, dans
// site/dessins/), largeur (celle du livre fermé), usure et tirage (son dessin), terre (la dernière page mène au globe).
import { el, calme } from "./outils.js";
import { dessinerLivre, masqueTexte, LIGNES, hasard } from "./dessin-livre.js";

const LARGEUR = 300;          // le livre tel qu'il est dessiné, en pixels de la carte (300 x 400) ; fermé, il est réduit à « largeur »
const RANGE = 0.72;           // la taille du livre ouvert, rangé à gauche du panneau, au plus (maquette)
const AVANT_FICHE = 650;      // millisecondes : la couverture s'ouvre (0,8 s), la fiche arrive avant la fin (maquette)
const DORURE = -0.75;         // l'usure du titre doré : à peine, sinon des lettres entières s'effacent sur le petit livre (27/12/2026)
const OUVERT = -172;          // l'angle de la couverture ouverte (styles.css) : la feuille tournée s'y pose
// La Terre d'aujourd'hui, dernier dessin : son centre et son rayon dans le dessin (en fraction de sa largeur et de sa
// hauteur) et le point de vue d'où elle est vue (outils/maquette/livre/terre-aujourdhui.py : boule de rayon 82 centrée
// en 115, 150 sur 230 x 300, vue de 12° E, 12° N). Le globe part de là (etatVue).
const TERRE = { x: 115 / 230, y: 150 / 300, r: 82 / 230, lon: 12, lat: 12 };
const TOUR = 1300;            // millisecondes : une feuille qui tourne (styles.css, .livre .tourne ; 0,75 s jugé trop vite le 26/11/2026)

// Les fausses lignes de la page de gauche : celles d'avant à la première étape, d'autres ensuite (toujours les mêmes
// pour une étape donnée), pour qu'on voie la page changer.
function lignesDe(k) {
  if (k === 0) return LIGNES.gauche;
  const r = hasard(500 + k), l = [];
  while (l.length < 19) {
    const n = 3 + Math.floor(r() * 4);
    for (let i = 0; i < n && l.length < 19; i++) l.push(i === n - 1 ? 38 + Math.round(r() * 40) : 92 + Math.round(r() * 8));
    if (l.length < 18) l.push(0);
  }
  return l;
}
const remplir = (div, l) => div.replaceChildren(...l.map((w) => (w ? el("i", { style: `width:${w}%` }) : el("b"))));
const montrer = (imgs, k) => imgs.forEach((i, j) => { i.hidden = j !== k; });

export class Livre {
  // adresse : la page de sa fiche, pour que l'accueil sache quand elle est ouverte
  constructor(scene, cfg, adresse, appli) {
    this.cfg = cfg;
    this.adresse = adresse;
    this.appli = appli;
    this.etat = "ferme";
    this.page = 0;   // l'étape de la fiche que montre le livre ouvert
    // la demi-largeur du livre ouvert : l'accueil la réduit si la place manque (placeLecteur)
    this.g = { r: LARGEUR * RANGE };
    // le vieux livre dessiné (dessin-livre.js), le titre de la couverture, les pages par-dessus
    const d = dessinerLivre({ u: cfg.usure, graine: cfg.tirage });
    const dessin = (code) => { const t = document.createElement("template"); t.innerHTML = code; return t.content.firstElementChild; };
    const lignes = () => { const div = el("div", { class: "lignes" }); remplir(div, LIGNES.gauche); return div; };
    // une image par étape, une seule visible ; leur adresse n'est posée qu'à la première ouverture (le premier écran
    // ne les télécharge pas)
    const planches = () => Array.from({ length: cfg.planches }, (_, k) => el("img", { class: "planche", alt: "", hidden: k !== 0, decoding: "sync" }));
    const cadre = el("div", { class: "cadre" }, el("span", { class: "titre", texte: cfg.sujet.replace(" de la ", " de\u00a0la ") }));
    cadre.style.webkitMaskImage = cadre.style.maskImage = masqueTexte(cfg.tirage, DORURE);   // la dorure un peu passée
    this.droite = planches();
    this.surRecto = planches();
    this.gauche = lignes();
    this.surVerso = lignes();
    // sur la dernière page de « L'histoire de la Terre », la Terre dessinée mène au globe (demande du 26/11/2026 : « une
    // bonne transition ») ; rien ne bouge au survol, seule la main du pointeur le dit
    this.versTerre = el("button", { class: "vers-terre", type: "button", hidden: true, "aria-label": "Aller à la Terre", title: "Aller à la Terre",
      onclick: (ev) => { ev.stopPropagation(); this.appli.versGlobe(); },
      onkeydown: (ev) => ev.stopPropagation() });
    // la feuille qui tourne : à côté de la couverture (jamais dedans), un recto au même endroit que la page de droite et
    // un verso au même endroit que la page de gauche, chacun avec une copie exacte de son papier (dessin-livre.js)
    this.tourne = el("div", { class: "tourne", hidden: true },
      el("div", { class: "recto" }, dessin(d.recto), this.surRecto),
      el("div", { class: "verso" }, dessin(d.verso), this.surVerso));
    this.livre = el("div", { class: "livre", tabindex: "0", role: "button", "aria-label": "Ouvrir « " + cfg.sujet + " »",
      onclick: () => this.ouvrir(),
      onkeydown: (ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); this.ouvrir(); } } },
      el("div", { class: "feuille" }, dessin(d.bloc), this.droite, this.versTerre),
      el("div", { class: "couv" },
        el("div", { class: "dedans" }, dessin(d.interieur), this.gauche),
        el("div", { class: "face" }, dessin(d.couverture), cadre)),
      this.tourne);
    // fermé, sa taille, et celle du titre, toujours lisible (13 px au moins à l'échelle de la carte)
    const largeur = cfg.largeur || 108, k = largeur / LARGEUR;
    this.livre.style.setProperty("--k", k);
    this.livre.style.setProperty("--titre-livre", Math.max(13, largeur * .13) / k + "px");
    this.boite = el("div", { class: "scene-livre" }, this.livre);
    scene.append(this.boite);
  }

  get ouvert() { return this.etat !== "ferme"; }

  // Un clic sur le petit livre : il s'ouvre et prend sa place, puis sa fiche arrive
  ouvrir() {
    if (this.ouvert) return;
    this.deplier();
    this.etat = "ouvre";
    this.attente = setTimeout(() => this.appli.ouvrirSujet(this.cfg.sujet), calme() ? 0 : AVANT_FICHE);
  }

  // Le livre s'ouvre en grand (sa fiche est là, ou va arriver) ; déjà ouvert, il ne fait que se remettre à sa place
  deplier() {
    clearTimeout(this.attente);
    clearTimeout(this.fin);
    if (!this.droite[0].src) [this.droite, this.surRecto].forEach((imgs) => imgs.forEach((i, k) => { i.src = `site/dessins/${this.cfg.dossier}/etape-${k + 1}.webp`; }));
    this.etat = "lu";
    this.boite.classList.remove("parti");
    this.livre.classList.add("ouvert");
    this.appli.livreOuvert(true);
  }

  // La fiche a changé d'étape (k, à partir de 0). anime : faux quand la fiche se pose sur son étape sans qu'on ait rien
  // fait (à son ouverture, ou par une adresse) ; avec « moins d'animations », la page change sans tourner.
  etape(k, anime = true) {
    k = Math.max(0, Math.min(this.cfg.planches - 1, k | 0));
    this.finirTour();
    if (k === this.page) return;
    const de = this.page, avant = k > de;
    this.page = k;
    this.versTerre.hidden = true;   // revient quand la feuille est posée
    if (!anime || calme() || !this.livre.classList.contains("ouvert")) return this.poser();
    // la feuille : au recto, le dessin qui part (en avant) ou qui revient (en arrière) ; au verso, les lignes de gauche qui
    // arrivent (en avant) ou qui partent (en arrière) ; dessous, la page d'arrivée est déjà en place
    montrer(this.surRecto, avant ? de : k);
    remplir(this.surVerso, lignesDe(avant ? k : de));
    if (avant) montrer(this.droite, k); else remplir(this.gauche, lignesDe(k));
    const t = this.tourne;
    t.style.transition = "none";
    t.style.transform = `rotateY(${avant ? 0 : OUVERT}deg)`;
    t.hidden = false;
    void t.offsetWidth;   // la feuille est posée à son départ avant de tourner
    t.style.transition = "";
    t.style.transform = `rotateY(${avant ? OUVERT : 0}deg)`;
    this.tour = setTimeout(() => this.finirTour(), TOUR + 40);
  }

  // une feuille en train de tourner se pose tout de suite (une autre étape arrive, ou le tour est fini)
  finirTour() {
    if (!this.tour) return;
    clearTimeout(this.tour);
    this.tour = 0;
    this.poser();
  }

  // les deux pages montrent l'étape en cours, sans feuille qui tourne
  poser() {
    montrer(this.droite, this.page);
    remplir(this.gauche, lignesDe(this.page));
    this.tourne.hidden = true;
    this.versTerre.hidden = !this.surTerre();
  }

  // La dernière page montre la Terre d'aujourd'hui (« L'histoire de la Terre » seulement)
  surTerre() { return !!this.cfg.terre && this.page === this.cfg.planches - 1; }

  // Le point de vue de la Terre dessinée sur la dernière page, en pixels de la carte : le globe en part et vole jusqu'à
  // sa place (accueil.js, versGlobe ; globe.js, voler). Rien ailleurs.
  etatVue() {
    if (!this.ouvert || this.tour || !this.surTerre()) return null;
    const b = this.droite[this.page].getBoundingClientRect();
    if (!b.width) return null;
    const c = this.appli.point({ clientX: b.left + b.width * TERRE.x, clientY: b.top + b.height * TERRE.y });
    return { lon: TERRE.lon, lat: TERRE.lat, cx: c.x, cy: c.y, r: b.width * TERRE.r * this.appli.k() };
  }

  // La place du livre ouvert, et à chaque changement de taille de la fenêtre : son dos va au centre de la place libre à
  // gauche du panneau (cx, en pixels de la carte), sa largeur ouverte ne dépasse pas 2 r. Fermé, styles.css le pose dans
  // son coin.
  glisserVers(cx, r) {
    this.livre.style.transform = `translate(${cx}px, 200px) scale(${Math.min(RANGE, r / LARGEUR)})`;
  }

  // La fiche se ferme (croix, Échap, ou la fiche elle-même), ou une autre la remplace : le livre retourne dans son coin en
  // refermant sa couverture ; il reviendra à la première étape, comme la fiche qu'on rouvrira.
  refermer() {
    if (!this.ouvert) return;
    clearTimeout(this.attente);
    this.etat = "ferme";
    this.livre.style.transform = "";
    this.fin = setTimeout(() => this.ranger(), calme() ? 0 : 150);
    this.appli.livreOuvert(false, true);
  }

  ranger() {
    this.livre.classList.remove("ouvert");
    clearTimeout(this.tour);
    this.tour = 0;
    this.page = 0;
    this.poser();
  }

  // Le globe part de la dernière page : le livre s'efface sur place, puis revient fermé dans son coin
  disparaitre() {
    if (!this.ouvert) return;
    this.etat = "ferme";
    this.boite.classList.add("parti");
    this.fin = setTimeout(() => {
      this.livre.classList.add("d-un-coup");
      this.livre.style.transform = "";
      this.ranger();
      void this.livre.offsetWidth;
      this.livre.classList.remove("d-un-coup");
      this.boite.classList.remove("parti");
    }, calme() ? 0 : 400);
    this.appli.livreOuvert(false);
  }

  reprendreMain() { this.livre.focus({ preventScroll: true }); }

  // Échap pendant que la couverture s'ouvre, avant que la fiche n'arrive
  echap() {
    if (!this.ouvert) return false;
    this.refermer();
    this.reprendreMain();
    return true;
  }

  detruire() {
    clearTimeout(this.attente);
    clearTimeout(this.fin);
    clearTimeout(this.tour);
    this.boite.remove();
  }
}
