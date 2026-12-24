// L'écran « Les grandes questions » (partie 2 de Monde) : un paysage où chaque question a sa scène (24/12/2026, choix de
// Mathis, à la place de la liste de boutons du 06/12/2026). Le dessin est une image posée derrière (site/dessins/questions.svg) ;
// les étiquettes et les zones à cliquer viennent de site/donnees/questions.json. Un clic ouvre la fiche dans le panneau de
// droite (accueil.js, ouvrirLecteur) et le paysage glisse pour amener la scène dans la place qui reste.
import { el, borne, VERSION } from "./outils.js";

const GAUCHE = -500, DROITE = 2180, HAUT = -300;           // les bords du dessin, dans le cadre de 1280 x 800

export class Questions {
  constructor(couche, cfg, donnees, appli) {
    this.appli = appli;
    this.g = { r: 300, cx: 640 };                          // pour placeLecteur et fermerLecteur (accueil.js)
    this.cx = 640;
    this.choisie = null;
    this.questions = donnees.questions.filter((q) => appli.visible(q.sujet)).map((q) => ({ ...q }));
    this.bloc = el("div", { class: "questions-ecran" },
      el("img", { class: "paysage", src: "site/dessins/questions.svg" + (VERSION ? "?v=" + VERSION : ""), alt: "", draggable: "false", style: `left:${GAUCHE}px;top:${HAUT}px` }));
    const themes = donnees.themes.map((t, i) => {
      const siennes = this.questions.filter((q) => q.theme === i);
      return siennes.length ? el("section", { class: "theme" }, el("h2", { style: `left:${t.x}px`, texte: t.nom }), siennes.map((q) => this.etiquette(q))) : null;
    });
    this.bloc.append(...this.questions.map((q) => q.zone), ...themes.filter(Boolean));
    couche.append(this.bloc, el("h1", { class: "titre-questions", texte: cfg.nom }));
  }

  // la zone de la scène et son étiquette font la même chose ; survoler l'une allume l'autre
  etiquette(q) {
    const ouvrir = () => this.appli.ouvrirSujet(q.sujet);
    const [x, y, w, h] = q.r, aDroite = q.p[0] > 1000;   // près du bord droit, l'étiquette s'allonge vers la gauche
    q.zone = el("div", { class: "scene-question", style: `left:${x}px;top:${y}px;width:${w}px;height:${h}px`, onclick: ouvrir });
    q.bouton = el("button", { class: "question" + (aDroite ? " a-droite" : ""), "aria-label": q.sujet, style: `${aDroite ? "right:" + (1280 - q.p[0] - 114) : "left:" + q.p[0]}px;top:${q.p[1]}px`, onclick: ouvrir },
      el("span", { class: "court", texte: q.court }), el("span", { class: "entiere", texte: q.sujet }));
    q.zone.addEventListener("mouseenter", () => q.bouton.classList.add("allumee"));
    q.zone.addEventListener("mouseleave", () => q.bouton.classList.remove("allumee"));
    return q.bouton;
  }

  // Quelle fiche est ouverte (null : aucune) : sa scène vient dans la place qui reste, aussi quand on y arrive par un renvoi
  suivreLecteur(page) {
    const q = page && this.questions.find((e) => this.appli.page(e.sujet) === page);
    if (q || !page) this.choisie = q || null;
    for (const e of this.questions) e.bouton.classList.toggle("ouverte", e === this.choisie);
    this.poser();
  }

  glisserVers(cx) { this.cx = cx; this.poser(); }

  poser() {
    let d = 0;
    if (this.choisie) {
      const [x, , w] = this.choisie.r, { dx } = this.appli.marges();
      d = borne(this.cx - (x + w / 2), 1280 + dx - DROITE, -dx - GAUCHE);   // le dessin couvre toujours la fenêtre
    }
    this.bloc.style.transform = d ? `translateX(${d}px)` : "";
  }

  detruire() {}
}
