// L'écran « Les grandes questions » (partie 2 de Monde, 06/12/2026, choix de Mathis : une case du sommaire qui ouvre
// la liste des fiches de la partie). Pas de carte : un titre, une phrase et un bouton par fiche montrée ; un clic ouvre
// la fiche dans le panneau de droite, comme sur la Terre et dans le livre (accueil.js, ouvrirLecteur).
import { el } from "./outils.js";

export class Questions {
  constructor(couche, cfg, donnees, appli) {
    this.appli = appli;
    // la demi-largeur du bloc à sa taille rangée et son centre, pour placeLecteur et fermerLecteur (accueil.js)
    this.g = { r: 300, cx: 640 };
    const sujets = [...document.querySelectorAll('#sommaire section[data-palier="questions"] li')]
      .map((li) => li.textContent.trim()).filter((s) => appli.visible(s));
    this.bloc = el("div", { class: "questions-ecran" },
      el("h1", { texte: cfg.nom }),
      cfg.phrase ? el("p", { class: "phrase", texte: cfg.phrase }) : null,
      el("ul", {}, sujets.map((s) => el("li", {}, el("button", { class: "question", texte: s, onclick: () => appli.ouvrirSujet(s) })))));
    couche.append(this.bloc);
  }

  // La fiche s'ouvre à droite : le bloc va au milieu de la place qui reste (cx, en pixels de la carte) ; r est sa demi-largeur
  // permise
  glisserVers(cx, r) {
    const k = Math.min(1, (r || this.g.r) / this.g.r);
    this.bloc.style.transform = `translateX(${cx - 640}px) scale(${k})`;
  }

  detruire() {}
}
