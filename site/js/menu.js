// Le menu d'un palier : à droite de la carte, ses sujets rangés par parties, avec l'allure de la colonne de « La Terre »
// (demande de l'auteur, 28/12/2026, à la place des petits dessins posés sur la carte des États). Les parties et leurs
// sujets sont dans paliers.json (« menu ») ; un sujet encore caché n'y est pas (accueil.js, filtrer). Un clic l'ouvre.
import { el } from "./outils.js";

export function colonneSujets(menu, appli) {
  return el("aside", { class: "colonne sujets", "aria-label": menu.titre }, el("h2", { texte: menu.titre }),
    menu.parties.map((p) => [el("h3", { class: "entree n0", texte: p.titre }),
      p.sujets.map((s) => el("button", { class: "entree n1", texte: s, onclick: () => appli.ouvrirSujet(s) }))]).flat(2));
}
