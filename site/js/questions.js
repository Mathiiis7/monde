// L'écran « Les grandes questions » (partie 2 de Monde) : un paysage où chaque question a sa scène (24/12/2026, choix de
// l'auteur). Depuis le 27/12/2026, rien n'est écrit sur le dessin au repos : la scène survolée s'éclaire, le reste s'assombrit
// et sa question apparaît (demande de l'auteur, à la place des étiquettes serrées). Le paysage est une image posée derrière
// (site/dessins/questions.svg) ; chaque scène a la sienne, à la même place (site/dessins/questions/<id>.svg), cachée tant qu'on
// ne la survole pas ; places et zones : site/donnees/questions.json. Un clic ouvre la fiche dans le panneau de droite
// (accueil.js, ouvrirLecteur) et le paysage glisse pour amener la scène dans la place qui reste.
import { el, borne, VERSION } from "./outils.js";

const GAUCHE = -500, DROITE = 2180, HAUT = -300;           // les bords du dessin, dans le cadre de 1280 x 800
const image = (nom, classe, x, y) => el("img", { class: classe, src: `site/dessins/${nom}.svg` + (VERSION ? "?v=" + VERSION : ""), alt: "", draggable: "false", style: `left:${x}px;top:${y}px` });

export class Questions {
  constructor(couche, cfg, donnees, appli) {
    this.appli = appli;
    this.g = { r: 300, cx: 640 };                          // pour placeLecteur et fermerLecteur (accueil.js)
    this.cx = 640;
    this.choisie = this.survolee = this.allumee = null;
    this.questions = donnees.questions.filter((q) => appli.visible(q.sujet)).map((q) => ({ ...q }));
    this.themes = donnees.themes.map((t, i) => {
      const siennes = this.questions.filter((q) => q.theme === i);
      return siennes.length ? el("section", { class: "theme" }, el("h2", { style: `left:${t.x}px`, texte: t.nom }), siennes.map((q) => this.scene(q))) : null;
    });
    const zones = [...this.questions].sort((a, b) => b.r[2] * b.r[3] - a.r[2] * a.r[3]).map((q) => q.zone);   // les petites scènes par-dessus les grandes
    this.bloc = el("div", { class: "questions-ecran" }, image("questions", "paysage", GAUCHE, HAUT), el("div", { class: "voile" }),
      ...this.questions.map((q) => q.image), ...zones, ...this.themes.filter(Boolean));
    couche.append(this.bloc, el("h1", { class: "titre-questions", texte: cfg.nom }));
  }

  // une scène : son image éclairée, la zone à survoler, et sa question, un bouton pour le clavier
  scene(q) {
    const ouvrir = () => this.appli.ouvrirSujet(q.sujet), [x, y, w, h] = q.r;
    const montrer = () => { clearTimeout(this.minuteur); this.survolee = q; this.eclairer(); };
    const quitter = () => { clearTimeout(this.minuteur); this.minuteur = setTimeout(() => { this.survolee = null; this.eclairer(); }, 120); };   // d'une scène à l'autre, le voile ne clignote pas
    q.image = image("questions/" + q.id, "scene-image", x, y);
    q.zone = el("div", { class: "scene-question", "data-id": q.id, style: `left:${x}px;top:${y}px;width:${w}px;height:${h}px` + (q.forme ? `;clip-path:polygon(${q.forme.map(([a, b]) => `${a - x}px ${b - y}px`).join(",")})` : ""), onclick: ouvrir });
    q.bouton = el("button", { class: "question" + (q.p[2] ? " au-dessus" : ""), style: `left:${q.p[0]}px;top:${q.p[1]}px`, onclick: ouvrir, "aria-label": q.sujet, texte: q.sujet.replace(/-(?=\p{L})/gu, "-\u2060").replace(/ (?=[:?])/g, "\u00a0") });   // jamais coupée après un trait d'union ni avant « : » ou « ? »
    q.zone.addEventListener("mouseenter", montrer);
    q.zone.addEventListener("mouseleave", quitter);
    q.bouton.addEventListener("focus", montrer);
    q.bouton.addEventListener("blur", quitter);
    return q.bouton;
  }

  // La scène éclairée : celle qu'on survole, sinon celle dont la fiche est ouverte
  eclairer() {
    const q = this.survolee || this.choisie;
    if (q === this.allumee) return;
    this.allumee = q;
    this.bloc.classList.toggle("survol", !!q);
    for (const e of this.questions) for (const f of [e.image, e.bouton]) f.classList.toggle("allumee", e === q);
    this.themes.forEach((t, i) => t && t.classList.toggle("allume", !!q && q.theme === i));
    if (!q) return;
    // le cadre serre le texte, coupé en lignes égales, et ne dépasse jamais du bord
    const b = q.bouton, texte = document.createRange();
    b.style.width = "";
    texte.selectNodeContents(b);
    b.style.width = Math.ceil(texte.getBoundingClientRect().width * b.offsetWidth / b.getBoundingClientRect().width) + 24 + "px";
    const l = b.offsetWidth / 2 + 14;
    b.style.left = borne(q.p[0], l, 1280 - l) + "px";
  }

  // Quelle fiche est ouverte (null : aucune) : sa question se cache (elle est le titre de la fiche), sa scène vient dans la place qui reste, aussi quand on y arrive par un renvoi
  suivreLecteur(page) {
    const q = page && this.questions.find((e) => this.appli.page(e.sujet) === page);
    if (q || !page) this.choisie = q || null;
    for (const e of this.questions) e.bouton.classList.toggle("ouverte", e === this.choisie);
    this.eclairer();
    this.poser();
  }

  glisserVers(cx) { this.cx = cx; this.poser(); }

  poser() {
    let d = 0;
    if (this.choisie) {
      const { dx } = this.appli.marges();
      d = borne(this.cx - this.choisie.p[0], 1280 + dx - DROITE, -dx - GAUCHE);   // le dessin couvre toujours la fenêtre
    }
    this.bloc.style.transform = d ? `translateX(${d}px)` : "";
  }

  detruire() { clearTimeout(this.minuteur); }
}
