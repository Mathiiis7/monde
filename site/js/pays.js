// La petite fiche d'un pays, ouverte d'un clic sur une carte (27/12/2026, demande de l'auteur : « rapidement son nombre
// d'habitants, son drapeau, sa capitale... les mêmes pour chaque pays »). Les données : donnees/pays.json, fabriqué par
// outils/site/faire-pays.py ; un drapeau n'est chargé qu'au clic. globe.js pose la fiche et ses liens.
import { el } from "./outils.js";

const nb = (v, d = 0) => v.toLocaleString("fr-FR", { minimumFractionDigits: d, maximumFractionDigits: d });
// trois chiffres qui comptent, pas plus : 643 801 devient 644 000
const rond = (v, n = 3) => { if (v < 1) return nb(v, 2); const p = 10 ** Math.max(0, Math.floor(Math.log10(v)) + 1 - n); return nb(Math.round(v / p) * p); };
function habitants(v) {
  const unite = (x, mot) => { const d = x < 10 ? 1 : 0; return nb(x, d).replace(/,0$/, "") + " " + mot + (x >= 2 ? "s" : ""); };
  return v >= 1e9 ? nb(v / 1e9, 2) + " milliard" + (v >= 2e9 ? "s" : "") : v >= 1e6 ? unite(v / 1e6, "million") : rond(v);
}
const part = (v) => nb(v, v < 10 && v % 1 ? 1 : 0) + " %", dollars = (v) => rond(v, v < 1e4 ? 2 : 3) + " $", rang = (n) => (n === 1 ? "1er" : n + "e") + " sur 193";

const SANS_ENQUETE = " La Banque mondiale n'a pas d'enquête pour ce pays.";
const maj = (s) => s[0].toUpperCase() + s.slice(1);

const FORMES = [
  [/^République à parti/, "Un seul parti dirige le pays, et la Constitution lui réserve ce rôle."],
  [/^République dirigée/, "Un président est élu, mais un chef religieux est au-dessus de lui."],
  [/^République/, "Le chef de l'État n'est pas un roi. Le mot ne dit pas si le pays est démocratique : la ligne « Élections » le dit mieux."],
  [/^Monarchie constitutionnelle/, "Un roi, une reine ou un prince est chef de l'État, avec des pouvoirs fixés par une Constitution. Ils sont grands dans certains pays, presque nuls dans d'autres."],
  [/^Monarchie absolue/, "Un roi ou un sultan gouverne lui-même, sans opposition permise par la loi."],
  [/^Fédération de/, "Sept émirats réunis, chacun avec son émir."]
];
const ELECTIONS = [
  ["Pas de choix entre plusieurs partis", "Les habitants ne peuvent pas choisir ceux qui gouvernent ou qui font les lois entre plusieurs partis."],
  ["Plusieurs partis, mais pas libres", "On vote, mais il manque des libertés (s'exprimer, s'organiser) pour que le vote soit vraiment libre et juste."],
  ["Libres, entre plusieurs partis", "Les élections sont libres et justes. Les droits de chacun ou le contrôle du pouvoir sont moins bien garantis que dans la catégorie du dessus."],
  ["Libres, et des droits bien protégés", "Les élections sont libres et justes, les droits de chacun sont protégés, le Parlement et les juges contrôlent le gouvernement."]
];
const DE_VDEM = " Classement de 2025 de V-Dem, des chercheurs de l'université de Göteborg, d'après l'avis de spécialistes de chaque pays.";

const DE_FH = (n) => ` Classement de 2025 de Freedom House, une association américaine : ${n} sur 100. V-Dem, utilisé pour les autres pays, ne classe pas celui-ci.`;
const LIBRE = ["Libres, et des droits respectés", "Pays classé « libre » : des élections justes, et des libertés respectées."];
const PIB = "Tout ce que le pays produit en un an (son PIB), divisé par le nombre d'habitants. ";
const SANS_PRIX = PIB + "Ici, les prix ne sont pas pris en compte, faute de calcul publié : ce chiffre se compare mal avec celui des autres pays.";
const RICHESSE = {
  cours: SANS_PRIX, eur: SANS_PRIX,
  cuba: "Ce que gagne le pays en un an, divisé par le nombre d'habitants, d'après l'ONU. Cuba publie trop peu de chiffres pour un calcul sûr : les estimations vont presque du simple au triple."
};
const PARTICULIERS = { JEY: " C'est le chiffre de Jersey et de Guernesey réunis.", GGY: " C'est le chiffre de Jersey et de Guernesey réunis.", PRK: " C'est une estimation, car la Corée du Nord ne publie pas ses comptes." };

let bulle = null;
function aider(ligne, texte) {
  const montrer = () => {
    if (!bulle) { bulle = el("div", { class: "bulle-note", role: "tooltip" }); document.body.append(bulle); }
    bulle.textContent = texte;
    bulle.hidden = false;
    const r = ligne.closest(".fiche").getBoundingClientRect(), l = ligne.getBoundingClientRect(), b = bulle.getBoundingClientRect();
    const droite = r.right + 8 + b.width < innerWidth - 8;
    bulle.style.left = (droite ? r.right + 8 : r.left - 8 - b.width) + "px";
    bulle.style.top = Math.max(8, Math.min(innerHeight - b.height - 8, l.top - 6)) + "px";
  };
  ligne.addEventListener("pointerenter", montrer);
  ligne.addEventListener("pointerleave", cacherAide);
}
export function cacherAide() { if (bulle) bulle.hidden = true; }

// Le nom, le drapeau et les lignes de la fiche ; null si ce pays n'y est pas
export function fichePays(donnees, code, nom, base) {
  const p = donnees.pays[code], M = donnees.monde;
  if (!p) return null;
  const titre = p.t || maj(nom);
  const drapeau = p.z ? el("img", { class: "drapeau", src: new URL("dessins/drapeaux/" + p.z + ".svg", base).href, alt: "" }) : null;
  const tete = el("div", { class: "tete-pays" }, drapeau, el("div", {}, el("b", { class: "t", texte: titre }), p.o ? el("span", { class: "petit", texte: p.o }) : null));
  const lignes = [], corps = p.x ? [el("p", { class: "statut", texte: p.x })] : [];
  const complet = !!p.h;                             // un territoire sans habitants : seulement ce qu'on a
  // une année trop vieille se dit
  const an = (x) => (x[1] < 2024 ? el("small", { texte: " en " + x[1] }) : null);
  const ligne = (mot, valeur, aide, monde, suite, vide) => {
    if (valeur == null && !complet) return;
    const l = el("div", { class: "l" + (aide ? " aidee" : "") }, el("dt", { texte: mot }),
      el("dd", valeur == null ? { class: "vide", texte: vide || "pas de chiffre" } : {}, valeur, suite), monde === undefined ? null : el("dd", { class: "monde", texte: monde }));
    if (aide) aider(l, aide);
    lignes.push(l);
  };
  const bloc = (classe) => { if (lignes.length) corps.push(el("dl", { class: "donnees " + classe }, lignes.splice(0))); };

  if (p.c) ligne("Capitale", p.c, null, undefined, p.cn ? el("small", { texte: " (" + p.cn + ")" }) : null);
  if (p.f) ligne("Régime", p.f, (FORMES.find(([r]) => r.test(p.f)) || [])[1]);
  if (p.r != null) ligne("Élections", ELECTIONS[p.r][0], ELECTIONS[p.r][1] + DE_VDEM);
  if (p.e) { const e = p.e[1] === 3 ? LIBRE : ELECTIONS[p.e[1]]; ligne("Élections", e[0], e[1] + DE_FH(p.e[0])); }
  if (p.l) ligne(/,| et /.test(p.l) ? "Langues" : "Langue", maj(p.l), "Les langues officielles, ou la plus parlée quand aucune loi n'en fixe.");
  if (p.m) ligne("Monnaie", maj(p.m));
  bloc("mots");
  if (complet) lignes.push(el("div", { class: "l entete", "aria-hidden": "true" }, el("dt"), el("dd"), el("dd", { class: "monde", texte: "Monde" })));
  ligne("Habitants", p.h && habitants(p.h[0]), null, "");
  ligne("Superficie", p.s && rond(p.s) + " km²", "Terres, lacs et rivières." + (code === "FRA" ? " Les départements d'outre-mer sont compris. Sans eux : 551 500 km²." : ""), "");
  if (complet) {
    ligne("Âge médian", p.a && nb(p.a) + " ans", "La moitié des habitants est plus jeune que cet âge, l'autre moitié est plus vieille.", nb(M.a) + " ans");
    ligne("Espérance de vie", p.v && nb(p.v[0]) + " ans", "L'âge qu'atteindrait en moyenne un bébé né cette année-là, si les conditions de vie ne changeaient plus.", nb(M.v[0]) + " ans");
    const sansPrix = p.p && (p.p[2] === "cours" || p.p[2] === "eur");
    ligne(sansPrix ? "Richesse (prix ignorés)" : "Richesse par habitant", p.p && dollars(p.p[0]).replace("$", p.p[2] === "eur" ? "€" : "$"), !p.p ? "Aucun calcul n'est publié." : p.p[2] ? RICHESSE[p.p[2]] + (PARTICULIERS[code] || "") : PIB + "Les prix sont pris en compte : avec un dollar, on achète la même chose partout. Ce n'est pas un salaire, et ça ne dit pas comment cette richesse est partagée.", sansPrix ? "" : dollars(M.p[0]), p.p && an(p.p));
    ligne("Très grande pauvreté", p.w && part(p.w[0]), "La part des habitants qui vivent avec moins de 3 dollars par jour, une fois les prix pris en compte." + (p.w ? "" : SANS_ENQUETE), part(M.w[0]), p.w && an(p.w));
    const avant = p.d && p.d[2];
    ligne(avant ? "Part des 10 %, avant impôts" : "Part des 10 % les plus riches", p.d && part(p.d[0]), avant ? "La part des revenus qui va aux 10 % d'habitants les plus riches, avant de payer les impôts. Les autres fiches comptent le plus souvent après : ce chiffre est donc plus haut, et ne se compare pas avec elles." : "La part des revenus (ou des dépenses, selon les pays) qui va aux 10 % d'habitants les plus riches. Si tout le monde avait autant, ce serait 10 %. Ces enquêtes voient mal les plus riches de tous, donc la vraie part est souvent plus grande." + (p.d ? "" : SANS_ENQUETE), "", p.d && an(p.d));
    ligne("Développement humain", p.i && (p.i[2] ? p.i[1] + "e" : rang(p.i[1])), !p.i ? "Un classement de l'ONU qui réunit la santé, l'école et le revenu. L'ONU classe 193 pays et territoires, pas celui-ci." : p.i[2] ? `Un classement de l'ONU qui réunit la santé, l'école et le revenu. L'ONU ne classe pas Taïwan, qui a fait le calcul avec la même méthode : ${nb(p.i[0], 3)} sur 1.` : "Un classement de l'ONU qui réunit la santé, l'école et le revenu." + (p.i ? ` Ce pays a ${nb(p.i[0], 3)} sur 1, la moyenne du monde est de ${nb(M.i[0], 3)}.` : ""), "", p.i && p.i[2] ? el("small", { texte: " en " + p.i[2] }) : null, "pas classé");
  }
  bloc("chiffres");
  if (complet) corps.push(el("p", { class: "sources", texte: ["Banque mondiale", "ONU", ...(p.i ? ["PNUD"] : []), ...(p.r != null ? ["V-Dem"] : p.e ? ["Freedom House"] : []), "CIA World Factbook", "Union européenne", ...(p.q || [])].join(", ") + ". Relevé en décembre 2026." }));
  return { tete, corps };
}
