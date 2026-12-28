// Une fiche, présentation « l'horloge » (choix du 25/11/2026) : un cadran de 24 heures en haut, au centre ; le texte
// dessous, une étape à la fois. Depuis le 26/11/2026, on passe d'une étape à l'autre par deux flèches, à gauche et à
// droite de l'horloge (ou les flèches du clavier) : plus de défilement d'étape en étape ni d'aiguille tirée à la main.
// Rien ne se déroule tout seul (leçon de l'ancien « voyage dans le temps », retiré). Sans JavaScript, la page se lit de
// haut en bas.
const racine = document.documentElement, etapes = [...document.querySelectorAll(".f-etape")];
const avecHorloge = racine.classList.contains("horloge") && etapes.length > 0;
const dansPanneau = racine.classList.contains("en-panneau") && window.parent !== window;   // ouverte dans l'accueil (?panneau)

// ---- Les notes : chaque phrase porte la sienne (plus de rond après elle depuis le 26/11/2026). Au survol, ou au
// clavier, la phrase se surligne (CSS) et une bulle donne la note et pourquoi ; un clic, ou Entrée, ouvre sous son
// paragraphe ce qui fait baisser la note et les sources (copie du bloc de la partie « Fiabilité et sources », masquée).
const phraseDe = (ev) => ev.target instanceof Element ? ev.target.closest(".f-phrase") : null;
// un renvoi vers une autre fiche, dans une phrase (03/12/2026) : un vrai lien, qui n'ouvre pas le détail de la note
const renvoiDe = (ev) => ev.target instanceof Element ? ev.target.closest(".f-renvoi") : null;
// « Voir sur la carte » après une phrase (06/12/2026) : un vrai lien, qui n'ouvre pas le détail de la note
const carteDe = (ev) => ev.target instanceof Element ? ev.target.closest(".f-carte") : null;
let defileMoi = 0;  // quand fiche.js fait défiler lui-même, la bulle reste
function basculer(phrase, x, y) {
  cacherBulle();
  // le détail s'ouvre sous le paragraphe de la phrase ; pour une phrase d'un exemple de la marge, sous le paragraphe qu'il
  // accompagne, et pour une phrase de l'encadré « Ce que ça change », sous l'encadré (structure par enjeux, 04/12/2026)
  // Dans un tableau (28/12/2026), la phrase est la rangée elle-même : le détail s'ouvre dans une rangée posée dessous
  const n = phrase.dataset.ligne, rang = phrase.matches("tr");
  const p = rang ? phrase : phrase.closest(".f-exemple") ? phrase.closest(".f-bloc") : phrase.closest(".f-change") || phrase.closest("p");
  const suivant = p.nextElementSibling;
  const ouvert = !suivant ? null : rang ? suivant.matches(".f-detail-rang") ? suivant.querySelector(".f-detail") : null
    : suivant.matches(".f-detail") ? suivant : null;
  const memeNote = ouvert && ouvert.dataset.ligne === n;
  defileMoi = performance.now();  // si la page raccourcit en refermant, son défilement ne cache pas la bulle
  fermerDetails();
  if (!memeNote) {
    const detail = document.createElement("div");
    detail.className = "f-detail";
    detail.dataset.ligne = n;
    remplirDetail(detail, document.getElementById("n-" + n), phrase.dataset.couleur);
    if (rang) p.after(el("tr", { class: "f-detail-rang" }, el("td", { colspan: String(phrase.cells.length) }, detail)));
    else p.after(detail);
    phrase.setAttribute("aria-expanded", "true");
    phrase.classList.add("actif");
  }
  if (memeNote) montrerBulle(phrase, x, y);  // le détail se ferme : la bulle revient tout de suite (demande du 25/11/2026)
}
// Le détail mis en ordre (demande du 05/12/2026, « trop brouillon, on ne voit pas l'essentiel ») : la note en grand,
// ce qui la fait baisser en lignes séparées, ce qu'on en sait, puis les sources repliées (un clic les ouvre). Le bloc
// du bas de page, lui, reste entier.
function remplirDetail(detail, src, couleur) {
  const titre = src.querySelector(":scope > h3"), pertes = src.querySelector(":scope > .f-pertes");
  const m = titre && titre.textContent.match(/(\d+)\s*sur\s*10/);
  if (m) {
    const note = el("span", { class: "f-d-note" }, m[1], el("small", {}, "/10"));
    if (couleur) note.style.color = couleur;
    detail.append(el("div", { class: "f-d-tete" }, note, el("span", { class: "f-d-titre" }, "Fiabilité")));
  } else if (titre) detail.append(titre.cloneNode(true));
  if (pertes) detail.append(el("p", { class: "f-d-sous" }, "Ce qui fait baisser la note"), pertes.cloneNode(true));
  const textes = [...src.querySelectorAll(":scope > p")];
  if (textes.length) detail.append(el("p", { class: "f-d-sous" }, "Ce qu'on en sait"), ...textes.map((t) => { const c = t.cloneNode(true); c.classList.add("f-d-resume"); return c; }));
  const listes = [...src.querySelectorAll(":scope > ul:not(.f-pertes)")];
  if (listes.length) detail.append(el("details", { class: "f-d-sources" }, el("summary", {}, "Voir les sources"), ...listes.map((u) => u.cloneNode(true))));
}
function fermerDetails() {
  document.querySelectorAll(".f-detail-rang, .f-detail").forEach((d) => d.remove());
  document.querySelectorAll(".f-phrase[aria-expanded='true']").forEach((s) => s.setAttribute("aria-expanded", "false"));
  document.querySelectorAll(".f-phrase.actif").forEach((s) => s.classList.remove("actif"));
}
document.addEventListener("click", (ev) => {
  const renvoi = renvoiDe(ev);
  if (renvoi) {
    cacherBulle();
    // dans le panneau de l'accueil, c'est l'accueil qui ouvre l'autre fiche à la place de celle-ci (le dessin de la
    // fiche ouverte suit) ; un clic avec Ctrl ou Maj garde son effet habituel
    if (dansPanneau && !ev.ctrlKey && !ev.metaKey && !ev.shiftKey && !ev.altKey) {
      ev.preventDefault();
      const u = new URL(renvoi.href);
      // depuis : la phrase qui porte le lien, pour y revenir (06/12/2026)
      const depuis = renvoi.closest(".f-phrase[id]");
      window.parent.postMessage({ type: "monde:ouvrir-fiche", page: u.pathname, cible: u.hash.slice(1), depuis: depuis ? depuis.id : "" }, location.origin);
    }
    return;
  }
  const carte = carteDe(ev);
  if (carte) {
    cacherBulle();
    // dans le panneau de l'accueil, la fiche reste ouverte et c'est la Terre à côté qui montre la carte (accueil.js)
    if (dansPanneau && !ev.ctrlKey && !ev.metaKey && !ev.shiftKey && !ev.altKey) {
      ev.preventDefault();
      window.parent.postMessage({ type: "monde:carte", enjeu: carte.dataset.enjeu, zone: carte.dataset.zone }, location.origin);
    }
    return;
  }
  const phrase = phraseDe(ev);
  if (String(getSelection())) return;  // on sélectionnait du texte : rien ne s'ouvre ni ne se ferme
  // un clic ailleurs que sur une phrase ou dans le détail ouvert le referme (demande du 05/12/2026)
  if (!phrase) { if (!(ev.target instanceof Element && ev.target.closest(".f-detail"))) fermerDetails(); return; }
  basculer(phrase, ev.clientX, ev.clientY);
  // un clic de souris ne laisse pas le focus sur la phrase : sinon la barre d'espace, qui fait défiler la page,
  // ouvrirait ou fermerait son détail
  if (ev.detail > 0) phrase.blur();
});
document.addEventListener("keydown", (ev) => {
  if (renvoiDe(ev) || carteDe(ev)) return;  // Entrée sur un renvoi ou un lien de carte suit le lien
  const phrase = phraseDe(ev);
  if (phrase && (ev.key === "Enter" || ev.key === " ")) { ev.preventDefault(); basculer(phrase); }
});

// La bulle : sous la ligne de la phrase que survole la souris, à sa hauteur (une phrase tient souvent sur deux ou trois
// lignes : sous la dernière, elle cacherait la phrase suivante) ; au clavier, sous la première ligne.
let bulle = null, bullePour = null, bulleLigne = -1;
function montrerBulle(phrase, x, y) {
  // pas de bulle quand le détail de cette note est déjà ouvert : il dit la même chose (demande du 25/11/2026)
  if (phrase.getAttribute("aria-expanded") === "true") return cacherBulle();
  const lignes = [...phrase.getClientRects()];
  if (!lignes.length) return;
  // au clavier (sans position de souris), sous la dernière ligne : sous la première, la bulle cachait la suite d'une
  // phrase de plusieurs lignes (audit du 30/11/2026)
  let k = y == null ? lignes.length - 1 : lignes.findIndex((r) => y >= r.top - 2 && y <= r.bottom + 2);
  if (k < 0) k = 0;
  if (bulle && !bulle.hidden && bullePour === phrase && bulleLigne === k) return;  // même ligne : la bulle ne bouge pas
  if (!bulle) { bulle = document.createElement("div"); bulle.className = "f-bulle"; bulle.setAttribute("role", "tooltip"); document.body.append(bulle); }
  if (bullePour !== phrase) {
    bulle.innerHTML = "";
    const renvoi = phrase.classList.contains("f-renvoi");
    bulle.classList.toggle("renvoi", renvoi);
    if (renvoi) {
      // « À lire dans : Les océans », et dessous la partie quand le renvoi vise une phrase précise (03/12/2026)
      const ou = document.createElement("span"), b = document.createElement("b");
      b.textContent = phrase.dataset.fiche;
      ou.append("À lire dans : ", b);
      bulle.append(ou);
      if (phrase.dataset.partie) { const s = document.createElement("span"); s.textContent = `partie « ${phrase.dataset.partie} »`; bulle.append(s); }
    } else {
      const b = document.createElement("b"); b.textContent = phrase.dataset.note; b.style.color = phrase.dataset.couleur || "";
      const s = document.createElement("span"); s.textContent = phrase.dataset.pourquoi;
      bulle.append(b, s);
    }
  }
  bullePour = phrase; bulleLigne = k;
  bulle.hidden = false;
  const r = lignes[k], w = bulle.offsetWidth, h = bulle.offsetHeight, cx = x == null ? r.left + r.width / 2 : x;
  bulle.style.left = Math.max(8, Math.min(innerWidth - w - 8, cx - w / 2)) + "px";
  // sans place dessous : au-dessus de la ligne, ou au clavier au-dessus de la première, pour ne cacher aucune ligne
  const dessus = y == null ? lignes[0].top : r.top;
  bulle.style.top = (r.bottom + 8 + h < innerHeight ? r.bottom + 8 : dessus - h - 8) + "px";
}
function cacherBulle() { if (bulle) bulle.hidden = true; }
// mousemove plutôt que mouseover : la bulle suit la ligne survolée, et revient sans attendre après un défilement.
// Elle n'apparaît qu'après une demi-seconde sur la même phrase (14/12/2026 : la souris qui passe sur le texte
// ne doit pas tout allumer) ; le surlignage attend autant (fiche.css). Une fois là, elle suit la souris sans attendre.
const ATTENTE_BULLE = 500;
let attente = 0, attendu = null, souris = [0, 0];
function oublierAttente() { clearTimeout(attente); attendu = null; }
document.addEventListener("mousemove", (ev) => {
  if (carteDe(ev)) { oublierAttente(); return cacherBulle(); }
  const quoi = renvoiDe(ev) || phraseDe(ev);
  if (!quoi) return oublierAttente();
  souris = [ev.clientX, ev.clientY];
  if (bulle && !bulle.hidden && bullePour === quoi) return montrerBulle(quoi, ev.clientX, ev.clientY);
  if (attendu === quoi) return;
  oublierAttente(); attendu = quoi;
  attente = setTimeout(() => { attendu = null; if (quoi.matches(":hover")) montrerBulle(quoi, souris[0], souris[1]); }, ATTENTE_BULLE);
});
document.addEventListener("mouseout", (ev) => { const phrase = phraseDe(ev); if (phrase && !phrase.contains(ev.relatedTarget)) { oublierAttente(); cacherBulle(); } });
// au clavier seulement (un clic donne aussi le focus à la phrase : la bulle est déjà là, sous la souris)
document.addEventListener("focusin", (ev) => { if (carteDe(ev)) return cacherBulle(); const quoi = renvoiDe(ev) || phraseDe(ev); if (quoi && quoi.matches(":focus-visible")) montrerBulle(quoi); });
document.addEventListener("focusout", (ev) => { if (bullePour === ev.target && !ev.target.matches(":hover")) cacherBulle(); });
addEventListener("scroll", () => { if (performance.now() - defileMoi > 150) cacherBulle(); }, { passive: true });

// ---- Le cadran : l'histoire de la Terre ramenée à 24 heures (une comparaison, que le titre « Si l'histoire de la Terre
// tenait en une journée » annonce comme telle ; la ligne « Calcul de Monde » est retirée le 26/11/2026). Dessin du 26/11/2026
// (maquette outils/maquette/horloge/directions.html, « Au trait, avec l'aiguille ») : un cercle fin, l'aiguille remplit
// la part passée, un trait jaune sur le bord. À partir de 23 h, un petit cadran pour la dernière minute (le genre Homo,
// notre espèce, la sortie d'Afrique y tiennent) : sur le grand cadran, elle ferait moins d'un pixel. ----
const DUREE = 4.5e9, JOUR = 86400;
const R = 118, PX = 150, PY = 193, PR = 37, DEBUT_PETIT = JOUR - 3600;   // le petit cadran arrive à 23 h
const ages = etapes.map((e) => Number(e.dataset.age));
const sec = (age) => (DUREE - age) / DUREE * JOUR;
function heure(s) {
  if (s >= JOUR - 0.5) return "minuit";
  const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = Math.floor(s % 60), mm = String(m).padStart(2, "0");
  return h === 23 && m >= 57 ? `${h} h ${mm} min ${String(x).padStart(2, "0")} s` : `${h} h ${mm}`;
}
const ns = (t, a = {}) => { const e = document.createElementNS("http://www.w3.org/2000/svg", t); for (const k in a) e.setAttribute(k, a[k]); return e; };
const el = (t, a = {}, ...enf) => { const e = document.createElement(t); for (const k in a) e.setAttribute(k, a[k]); e.append(...enf); return e; };
const pol = (a, r, cx = 150, cy = 150) => [cx + r * Math.sin(a), cy - r * Math.cos(a)];
// la part passée (secteur) et le trait sur le bord (arc), depuis minuit, dans le sens des aiguilles
const arc = (cx, cy, r, a) => {
  if (a <= 0.0005) return "";
  if (a >= 2 * Math.PI - 1e-4) return `M${cx} ${cy - r} A${r} ${r} 0 1 1 ${cx} ${cy + r} A${r} ${r} 0 1 1 ${cx} ${cy - r}`;
  const [x, y] = pol(a, r, cx, cy);
  return `M${cx} ${cy - r} A${r} ${r} 0 ${a > Math.PI ? 1 : 0} 1 ${x.toFixed(2)} ${y.toFixed(2)}`;
};
const secteur = (cx, cy, r, a) => {
  if (a <= 0.0005) return "";
  if (a >= 2 * Math.PI - 1e-4) return arc(cx, cy, r, a) + " Z";
  const [x, y] = pol(a, r, cx, cy);
  return `M${cx} ${cy} L${cx} ${cy - r} A${r} ${r} 0 ${a > Math.PI ? 1 : 0} 1 ${x.toFixed(2)} ${y.toFixed(2)} Z`;
};
const traits = (g, cx, cy, r, n, long, gros) => {
  for (let k = 0; k < n; k++) {
    const a = k / n * 2 * Math.PI, g6 = gros(k), [x1, y1] = pol(a, r - long(g6), cx, cy), [x2, y2] = pol(a, r, cx, cy);
    g.append(ns("line", { x1, y1, x2, y2, class: "trait" + (g6 ? " gros" : "") }));
  }
};

let peindre = () => {};
const fleches = {};
// les autres livres d'histoire (27/12/2026) : mêmes flèches, la date de l'étape à la place du cadran
const livre = document.getElementById("horloge")?.dataset.livre;
// les deux flèches, à gauche et à droite du cadran (demande du 26/11/2026)
function fleche(sens, nom) {
  const b = el("button", { type: "button", class: "h-fleche", "aria-label": nom, title: nom }), dessin = ns("svg", { viewBox: "0 0 24 24", "aria-hidden": "true" });
  dessin.append(ns("path", { d: sens > 0 ? "M9 5 L16 12 L9 19" : "M15 5 L8 12 L15 19" }));
  b.append(dessin);
  b.addEventListener("click", () => allerA(ici + sens));
  return b;
}
function poserFleches() {
  fleches.arriere = fleche(-1, "Étape précédente");
  fleches.avant = fleche(1, "Étape suivante");
}
function construireDate() {
  const boite = document.getElementById("horloge"), date = el("p", { class: "h-date", "aria-live": "polite" });
  poserFleches();
  boite.classList.add("h-livre");
  boite.append(el("div", { class: "h-rangee" }, fleches.arriere, date, fleches.avant), el("p", { class: "h-titre" }, livre));
  boite.hidden = false;
  peindre = (k) => { date.textContent = etapes[k].dataset.date; };
}
function construireHorloge() {
  if (livre) return construireDate();
  const boite = document.getElementById("horloge");
  const svg = ns("svg", { viewBox: "0 0 300 300", "aria-hidden": "true", class: "h-principal" });
  const zone = ns("path", { class: "passe" }), bordPasse = ns("path", { class: "passe-bord" });
  svg.append(ns("circle", { cx: 150, cy: 150, r: R, class: "bord" }), zone, bordPasse);
  traits(svg, 150, 150, R, 24, (g) => g ? 12 : 6, (k) => k % 6 === 0);
  // le petit cadran de la dernière minute
  const petit = ns("g", { class: "h-petit" });
  const pZone = ns("path", { class: "passe" }), pBord = ns("path", { class: "passe-bord fin" });
  petit.append(ns("circle", { cx: PX, cy: PY, r: PR, class: "bord" }), pZone, pBord);
  traits(petit, PX, PY, PR, 6, () => 5, () => true);
  const pAig = ns("line", { class: "aiguille fine", x1: PX, y1: PY, x2: PX, y2: PY - PR + 4 }), pNom = ns("text", { x: PX, y: PY + PR + 14, class: "h" });
  pNom.textContent = "la dernière minute";
  petit.append(pAig, ns("circle", { cx: PX, cy: PY, r: 2.5, class: "axe" }), pNom);
  const aig = ns("line", { class: "aiguille", x1: 150, y1: 150, x2: 150, y2: 150 - R + 8 });
  svg.append(petit, aig, ns("circle", { cx: 150, cy: 150, r: 4.5, class: "axe" }));
  poserFleches();
  const lu = el("p", { class: "h-lu" }, "");
  boite.append(el("div", { class: "h-rangee" }, fleches.arriere, el("div", { class: "h-cadrans" }, svg), fleches.avant),
    lu, el("p", { class: "h-titre" }, "Si l'histoire de la Terre tenait en une journée"));
  boite.hidden = false;

  peindre = (s) => {
    const a = s / JOUR * 2 * Math.PI;
    zone.setAttribute("d", secteur(150, 150, R, a)); bordPasse.setAttribute("d", arc(150, 150, R, a));
    aig.setAttribute("transform", `rotate(${(s / JOUR * 360).toFixed(3)} 150 150)`);
    lu.firstChild.textContent = heure(s);
    petit.classList.toggle("on", s >= DEBUT_PETIT);
    const ds = Math.max(0, Math.min(60, s - (JOUR - 60))), as = ds / 60 * 2 * Math.PI;
    pZone.setAttribute("d", secteur(PX, PY, PR, as)); pBord.setAttribute("d", arc(PX, PY, PR, as));
    pAig.setAttribute("transform", `rotate(${(ds * 6).toFixed(2)} ${PX} ${PY})`);
  };
}

// La taille du cadran suit la hauteur de la fenêtre ; on mesure la barre et l'horloge pour placer le texte dessous.
function mesurer() {
  const barre = document.querySelector(".f-barre"), hBarre = barre && getComputedStyle(barre).display !== "none" ? barre.offsetHeight : 0;
  racine.style.setProperty("--barre", hBarre + "px");
  racine.style.setProperty("--d", Math.round(Math.max(160, Math.min(290, (innerHeight - hBarre) * 0.34))) + "px");
  racine.style.setProperty("--horloge", document.getElementById("horloge").offsetHeight + "px");
}

// ---- D'une étape à l'autre : par les flèches de l'horloge, ou celles du clavier (26/11/2026, à la place du
// défilement et de l'aiguille tirée à la main). Le texte de l'étape s'efface en montant un peu et le suivant arrive
// juste après (fiche.css) ; l'aiguille va de l'heure de l'une à celle de l'autre. ----
let ici = -1, sIci = 0, anim = 0;
function allerA(k, anime = true) {
  k = Math.max(0, Math.min(etapes.length - 1, k));
  if (k === ici) return;
  cacherBulle();
  fermerDetails();
  ici = k;
  // ouverte dans le panneau de l'accueil : le livre ouvert à gauche tourne la page et montre le dessin de l'étape
  if (dansPanneau) window.parent.postMessage({ type: "monde:etape", k, anime }, location.origin);
  etapes.forEach((e, j) => { e.classList.toggle("ici", j === k); e.classList.toggle("passe", j < k); e.classList.toggle("avenir", j > k); });
  fleches.arriere.disabled = k === 0;
  fleches.avant.disabled = k === etapes.length - 1;
  if (scrollY > 0) scrollTo({ top: 0, behavior: "instant" });  // une note ouverte avait pu faire défiler la page
  if (livre) return peindre(k);
  const depart = sIci, but = sec(ages[k]), t0 = performance.now();
  const duree = anime && !matchMedia("(prefers-reduced-motion: reduce)").matches ? 900 : 0;
  cancelAnimationFrame(anim);
  const pas = (t) => {
    const f = duree ? Math.min(1, (t - t0) / duree) : 1, e = f < .5 ? 2 * f * f : 1 - (-2 * f + 2) ** 2 / 2;
    sIci = depart + (but - depart) * e;
    peindre(sIci);
    if (f < 1) anim = requestAnimationFrame(pas);
  };
  if (!duree) return pas(t0);
  anim = requestAnimationFrame(pas);
  // si la page est en arrière-plan, les images ne se dessinent plus : l'aiguille arrive quand même à son heure
  setTimeout(() => { if (ici === k && sIci !== but) { cancelAnimationFrame(anim); sIci = but; peindre(but); } }, duree + 150);
}
addEventListener("keydown", (ev) => {
  if (!avecHorloge || ev.altKey || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
  if (ev.target instanceof Element && ev.target.closest("input, textarea, select, [contenteditable]")) return;
  if (ev.key === "ArrowRight" || ev.key === "ArrowLeft") { ev.preventDefault(); allerA(ici + (ev.key === "ArrowRight" ? 1 : -1)); }
});

// Une adresse qui vise une phrase (#p-N) : on montre son étape, et la phrase est surlignée 3 secondes.
function cibler() {
  const m = location.hash.match(/^#(p-\w+)$/), s = m && document.getElementById(m[1]);
  if (!s) return;
  const etape = s.closest(".f-etape"), repliee = s.closest(".f-reponse > details");
  if (repliee) repliee.open = true;  // une grande réponse repliée (24/12/2026) s'ouvre sur la phrase visée
  if (avecHorloge && etape) allerA(etapes.indexOf(etape), false);
  // un livre d'histoire : la date, collée en haut, cachait la phrase visée ; la page se recentre sur elle (27/12/2026)
  if (!(avecHorloge && etape) || livre) s.scrollIntoView({ block: "center" });
  // arrivée par un lien (renvoi d'une autre fiche, 03/12/2026) : le navigateur donne le focus à la phrase visée, ce qui
  // l'entourait d'un contour jaune dans le panneau ; le surlignage de 3 secondes suffit à la montrer
  // (au premier chargement, le navigateur le donne après la fin du chargement : on le retire aussi à ce moment-là)
  const lacher = () => { if (document.activeElement === s) s.blur(); };
  lacher();
  if (document.readyState !== "complete") addEventListener("load", () => setTimeout(lacher, 0), { once: true });
  // la phrase visée reste mise en avant jusqu'au premier clic ou à la première touche du lecteur (06/12/2026 :
  // surlignée 3 secondes en jaune pâle, on ne voyait pas de quel passage parlait le lien) ; et la page se recentre sur
  // elle une fois les polices chargées, qui la décalaient
  s.classList.remove("fin-cible");
  s.classList.add("cible");
  const recentrer = () => { if (s.classList.contains("cible") && (!(avecHorloge && etape) || livre)) s.scrollIntoView({ block: "center" }); };
  if (document.fonts) document.fonts.ready.then(recentrer);
  if (document.readyState !== "complete") addEventListener("load", recentrer, { once: true });
  const finir = () => {
    s.classList.add("fin-cible"); s.classList.remove("cible");
    removeEventListener("pointerdown", finir, true); removeEventListener("keydown", finir, true);
  };
  addEventListener("pointerdown", finir, true); addEventListener("keydown", finir, true);
}

if (avecHorloge) {
  construireHorloge();
  mesurer();
  addEventListener("resize", mesurer);
  if (document.fonts) document.fonts.ready.then(mesurer);
  if (!/^#p-/.test(location.hash)) allerA(0, false);
}
addEventListener("hashchange", cibler);
cibler();
if (avecHorloge && ici < 0) allerA(0, false);

// Ouverte dans le panneau de droite de l'accueil (?panneau) : Échap demande à l'accueil de fermer le panneau.
// Et les flèches gauche et droite que l'accueil lui passe quand c'est lui qui a la main (26/11/2026).
if (dansPanneau) {
  addEventListener("keydown", (ev) => { if (ev.key === "Escape") window.parent.postMessage("monde:fermer-fiche", location.origin); });
  addEventListener("message", (ev) => {
    if (ev.origin === location.origin && ev.source === window.parent && ev.data && ev.data.type === "monde:fleche" && avecHorloge) allerA(ici + (ev.data.sens > 0 ? 1 : -1));
  });
}

// ---- Écouter la fiche (06/12/2026) : le texte lu par une voix de synthèse (outils/voix/faire-son-fiche.py). Le son ne
// se télécharge qu'au premier clic ; le bouton passe de « Écouter » à « Pause » puis « Reprendre », et la durée
// devient le temps restant.
const ecouter = document.querySelector(".f-ecouter");
if (ecouter) {
  const mot = ecouter.querySelector(".f-ecouter-mot"), duree = ecouter.querySelector(".f-ecouter-duree");
  let son = null;
  const reste = () => {
    if (!son || !isFinite(son.duration)) return;
    const s = Math.max(0, Math.round(son.duration - son.currentTime));
    duree.textContent = s >= 60 ? Math.round(s / 60) + " min" : s + " s";
  };
  const maj = () => {
    const joue = son && !son.paused;
    ecouter.classList.toggle("joue", !!joue);
    mot.textContent = joue ? "Pause" : son && son.currentTime > 0 && !son.ended ? "Reprendre" : "Écouter la fiche";
    reste();
  };
  ecouter.addEventListener("click", () => {
    if (!son) {
      son = new Audio(ecouter.dataset.son);
      for (const t of ["play", "pause", "ended", "loadedmetadata"]) son.addEventListener(t, maj);
      son.addEventListener("timeupdate", reste);
      son.addEventListener("ended", () => { son.currentTime = 0; maj(); });
    }
    if (son.paused) son.play(); else son.pause();
  });
}

// ---- Dans le panneau de l'accueil, la barre de défilement est fine et sans fond : on y voit le fond de la page. La
// partie « Ce que les humains y changent » a un fond plus clair qui ne passe pas sous la barre (06/12/2026, remarque de
// l'auteur) : quand elle occupe le bas de l'écran, la barre prend sa couleur (classe piste-humains, fiche.css).
const zoneHumains = document.querySelector(".f-humains");
if (dansPanneau && zoneHumains) {
  const piste = () => racine.classList.toggle("piste-humains", zoneHumains.getBoundingClientRect().top < innerHeight / 2);
  addEventListener("scroll", piste, { passive: true });
  addEventListener("resize", piste);
  piste();
}
