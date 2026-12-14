// Petits outils communs : créer des éléments, des icônes, borner un nombre.

export function el(tag, attrs = {}, ...enfants) {
  return remplir(document.createElement(tag), attrs, enfants);
}

export function svg(tag, attrs = {}, ...enfants) {
  return remplir(document.createElementNS("http://www.w3.org/2000/svg", tag), attrs, enfants);
}

function remplir(e, attrs, enfants) {
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === "class") e.setAttribute("class", v);
    else if (k === "texte") e.textContent = v;
    else if (k === "html") e.innerHTML = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? "" : v);
  }
  for (const c of enfants.flat()) if (c != null && c !== false) e.append(c);
  return e;
}

const TRAITS = {
  fermer: '<path d="M4 4l10 10M14 4 4 14"></path>',
  ouest: '<path d="M12.5 4.5 7 10l5.5 5.5"></path>',
  nord: '<path d="M4.5 12.5 10 7l5.5 5.5"></path>',
  sud: '<path d="M4.5 7.5 10 13l5.5-5.5"></path>',
  est: '<path d="M7.5 4.5 13 10l-5.5 5.5"></path>',
  pause: '<path d="M7.5 5v10M12.5 5v10"></path>',
  lecture: '<path d="M7 5l8 5-8 5z"></path>'
};

// Une icône en traits, de la couleur du texte (décorative : le bouton porte son nom).
export function icone(nom) {
  const t = nom === "fermer" ? 18 : 20;
  const s = svg("svg", { "aria-hidden": "true", width: t, height: t, viewBox: `0 0 ${t} ${t}`, fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round" });
  s.innerHTML = TRAITS[nom];
  return s;
}

export function boutonFermer(nom, action, style) {
  return el("button", { class: "fermer", "aria-label": nom, style, onclick: action }, icone("fermer"));
}

export const borne = (v, a, b) => Math.max(a, Math.min(b, v));

export const calme = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

// L'orientation du globe à l'écran, vu au-dessus du point (lon, lat) : c vers nous, e vers la droite, n vers le haut.
// roulis : l'axe de la Terre penché à l'écran, en degrés vers la droite (0 : le nord en haut). Sert quand le Soleil est
// dessiné, l'axe penché de 23,44° comme en vrai (terre-enjeux.js, demande de l'auteur du 05/12/2026).
export function repere(lon, lat, roulis = 0) {
  const D = Math.PI / 180, l = lon * D, p = lat * D;
  const c = [Math.cos(p) * Math.cos(l), Math.cos(p) * Math.sin(l), Math.sin(p)];
  const e = [-Math.sin(l), Math.cos(l), 0], n = [-Math.sin(p) * Math.cos(l), -Math.sin(p) * Math.sin(l), Math.cos(p)];
  if (!roulis) return { c, e, n };
  const r = roulis * D, cr = Math.cos(r), sr = Math.sin(r);
  return { c, e: e.map((v, i) => cr * v + sr * n[i]), n: n.map((v, i) => cr * v - sr * e[i]) };
}

// le numéro de version du site (outils/site/estampiller.py), ajouté à l'adresse d'une fiche ouverte dans le panneau
// pour que le navigateur ne serve pas une ancienne version gardée en mémoire (06/12/2026)
export const VERSION = (typeof document === "undefined" ? null : document)?.querySelector('meta[name="monde-version"]')?.content || "";   // sans document : lu par un outil de node (faire-vignettes.mjs)
