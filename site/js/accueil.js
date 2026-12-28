// L'accueil de Monde : une carte de la Terre qu'on zoome, en six paliers, de la planète à la maison (choix du
// 19/11/2026), précédée d'un sommaire, premier écran depuis le 26/11/2026 (sommaire.js). Une partie peut avoir son livre
// d'histoire, posé en bas à gauche de son écran (livre.js, 27/12/2026).
// Ce fichier tient la scène, la réglette des échelles, le passage d'un palier à l'autre et les panneaux.
// Les sujets de chaque palier sont lus dans index.html ; les réglages des paliers dans site/donnees/paliers.json.
import { Globe } from "./globe.js";
import { Plan } from "./plan.js";
import { Sommaire } from "./sommaire.js";
import { Questions } from "./questions.js";
import { el, boutonFermer, calme, VERSION } from "./outils.js";

const BASE = new URL("../", import.meta.url);
const PART_LECTEUR = 0.56;                            // la part de l'écran que prend le panneau d'une fiche (styles.css : 56vw)
const memoire = new Map();
function charger(chemin, texte = false) {
  if (!memoire.has(chemin)) {
    // « no-cache » : le navigateur redemande au serveur si le fichier a changé (sinon GitHub lui laisse garder
    // l'ancienne version 10 minutes, même après un rechargement) ; s'il n'a pas changé, rien n'est retéléchargé.
    memoire.set(chemin, fetch(new URL(chemin, BASE), { cache: "no-cache" }).then((r) => {
      if (!r.ok) throw new Error(chemin + " : " + r.status);
      return texte ? r.text() : r.json();
    }));
  }
  return memoire.get(chemin);
}

// la scène que construit un palier, et la vue d'une carte ou d'un globe (pour passage.js)
const classeDe = (cfg) => ({ plan: Plan, sommaire: Sommaire, questions: Questions }[cfg.type] || Globe);
const decrire = (o) => (o.plat ? { plat: true, ...o.vue } : { planete: o.planete, ...o.etatVue() });

class Accueil {
  async demarrer() {
    this.reglages = await charger("donnees/paliers.json");
    this.ordre = this.reglages.ordre;
    // les échelles de la réglette et du zoom : « Les grandes questions » n'en est pas une, elle s'ouvre depuis le sommaire (06/12/2026)
    this.echelles = this.ordre.filter((id) => this.reglages.paliers[id].type !== "questions");
    // Les sujets montrés : ceux d'index.html qui ne sont pas marqués hidden (une fiche à la fois, demande du 24/11/2026) ;
    // index.html?tout les montre tous (pour les essais).
    this.tout = new URLSearchParams(location.search).has("tout");
    this.listes = {};
    this.pages = {};
    for (const s of document.querySelectorAll("#sommaire section[data-palier]")) {
      this.listes[s.dataset.palier] = [...s.querySelectorAll("li")].filter((li) => this.tout || !li.hidden).map((li) => li.textContent.trim());
      // un sujet dont la fiche est publiée porte, dans index.html, un lien vers sa page
      s.querySelectorAll("li a[href]").forEach((a) => { this.pages[a.textContent.trim()] = a.getAttribute("href"); });
    }
    this.visibles = new Set(Object.values(this.listes).flat());
    this.scene = document.getElementById("scene");
    document.documentElement.classList.add("carte");
    this.scene.hidden = false;
    this.construireCadre();
    this.ajuster();
    addEventListener("resize", () => this.ajuster());
    addEventListener("hashchange", () => this.suivreAdresse());
    addEventListener("keydown", (ev) => {
      if (ev.key === "Escape") this.echap();
      // la fiche ouverte depuis le livre : les flèches gauche et droite lui sont passées quand elle n'a pas la main
      // (juste après l'ouverture, la croix l'a) ; elle change d'étape et le livre tourne la page (26/11/2026)
      if ((ev.key === "ArrowLeft" || ev.key === "ArrowRight") && this.lecteur && this.livre && this.livre.ouvert && !ev.altKey && !ev.ctrlKey && !ev.metaKey && !ev.shiftKey) {
        ev.preventDefault();
        this.lecteur.querySelector("iframe").contentWindow.postMessage({ type: "monde:fleche", sens: ev.key === "ArrowRight" ? 1 : -1 }, location.origin);
      }
    });
    addEventListener("message", (ev) => {
      if (ev.origin !== location.origin) return;
      if (ev.data === "monde:fermer-fiche") this.fermerLecteur();
      // la fiche a changé d'étape : le livre ouvert tourne la page (livre.js)
      else if (ev.data && ev.data.type === "monde:etape" && this.lecteur && this.livre && this.livre.ouvert) this.livre.etape(ev.data.k, ev.data.anime);
      // « Voir sur la carte » après une phrase, cliqué dans le panneau (06/12/2026) : la Terre à côté montre la carte ;
      // sur un autre écran que « La Terre », on y va
      else if (ev.data && ev.data.type === "monde:carte" && this.lecteur && ev.source === this.lecteur.querySelector("iframe").contentWindow) {
        const { enjeu, zone } = ev.data, enjeux = this.actuel === "planete" && this.objet.dessins && this.objet.dessins.enjeux;
        if (enjeux) {
          // depuis la fiche du livre : il se referme, la carte revient, la fiche reste ouverte
          if (this.livre && this.livre.ouvert) { this.livre.refermer(); this.objet.glisserVers(...this.placeLecteur()); }
          enjeux.montrerCarte(String(enjeu), String(zone));
        }
        else {
          const u = new URL(location.href);
          u.searchParams.set("enjeu", enjeu);
          u.searchParams.set("zone", zone);
          u.hash = "planete";
          location.href = u.href;
        }
      }
      // un renvoi vers une autre fiche, cliqué dans le panneau (03/12/2026) : l'autre fiche s'ouvre à sa place, à la
      // phrase visée ; seulement une fiche publiée de l'accueil, et seulement depuis le panneau
      else if (ev.data && ev.data.type === "monde:ouvrir-fiche" && this.lecteur && ev.source === this.lecteur.querySelector("iframe").contentWindow) {
        const page = Object.values(this.pages).find((p) => new URL(p, location.href).pathname === ev.data.page);
        if (page) {
          // la fiche d'où l'on part, et où on en était, pour pouvoir y revenir (06/12/2026)
          const cadre = this.lecteur.querySelector("iframe");
          let nom = "", defil = 0, ici = "";
          try {
            nom = cadre.contentDocument.title.replace(/ - Monde$/, "");
            defil = cadre.contentWindow.scrollY;
            ici = cadre.contentWindow.location.pathname;
          } catch (err) { /* page d'ailleurs */ }
          const avant = Object.values(this.pages).find((p) => new URL(p, location.href).pathname === ici);
          const depuis = /^p-\w+$/.test(ev.data.depuis) ? ev.data.depuis : "";
          const retours = avant ? [...this.retours, { page: avant, nom, defil, depuis }] : this.retours;
          this.ouvrirLecteur(page, /^p-\w+$/.test(ev.data.cible) ? ev.data.cible : "");
          this.retours = retours;
          this.majRetour();
        }
      }
    });
    this.jeton = 0;
    this.suivreAdresse();
  }

  // La carte est dessinée sur 1280 x 800 et s'agrandit ou se réduit pour tenir dans la fenêtre (échelle s). La scène,
  // elle, couvre toute la fenêtre (W x H en pixels de la carte) : les barres collent aux bords, et le cadre de la carte
  // est centré, à dx et dy des bords (demande du 24/11/2026 : plus de bandes vides en haut et en bas).
  ajuster() {
    this.s = Math.min(innerWidth / 1280, innerHeight / 800);
    this.W = innerWidth / this.s; this.H = innerHeight / this.s;
    this.dx = (this.W - 1280) / 2; this.dy = (this.H - 800) / 2;
    const st = this.scene.style;
    st.setProperty("--s", this.s);
    st.setProperty("--w", this.W + "px"); st.setProperty("--h", this.H + "px");
    st.setProperty("--dx", this.dx + "px"); st.setProperty("--dy", this.dy + "px");
    if (this.objet && this.objet.redimensionner) this.objet.redimensionner();
    if (this.livre && this.livre.ouvert) this.livre.glisserVers(...this.placeLecteur(this.livre));
    else if (this.lecteur && this.objet && this.objet.glisserVers) this.objet.glisserVers(...this.placeLecteur());
  }

  // Un point de l'écran, en pixels de la carte (le cadre de 1280 x 800).
  point(ev) {
    const r = this.scene.getBoundingClientRect(), k = this.k();
    return { x: (ev.clientX - r.left) * k - this.dx, y: (ev.clientY - r.top) * k - this.dy };
  }

  // Combien de pixels de la carte pour un pixel de l'écran.
  k() {
    return this.W / this.scene.getBoundingClientRect().width;
  }

  construireCadre() {
    const S = this.scene;
    // ni logo « Monde » ni bouton de liste sur la carte (demande du 25/11/2026 : rien d'inutile à l'écran ; la réglette
    // ramène à la planète) ; la liste reste dans la page sans JavaScript, et ?tout garde le bouton pour les essais
    // les grandes questions et les modèles restent cachés tant qu'on écrit les fiches une à une (?tout les montre).
    // Plus de « ? » (26/11/2026 : le lexique était vide, « Comment Monde est fait » n'est plus tenu à jour) ; les
    // mentions légales sont en bas du sommaire.
    if (this.tout) S.append(el("nav", { class: "cap", "aria-label": "À toutes les échelles", style: "right:24px" },
      ["Les modèles et leurs noms"].map((p) => el("button", { texte: p, onclick: (ev) => this.ouvrirPage(p, ev.currentTarget) }))));
    // « Sommaire » en haut à gauche de chaque écran, sauf du sommaire lui-même (demande du 26/11/2026)
    this.bSommaire = el("a", { class: "capbtn", href: "#" + this.ordre[0], texte: "Sommaire", style: "left:24px;right:auto" });
    this.bListe = el("button", { class: "capbtn", style: "left:150px;right:auto", "aria-expanded": "false", onclick: () => (this.pan ? this.fermerPanneaux() : this.ouvrirListe()) });
    S.append(this.bSommaire, this.bListe);
    // repliée, la réglette ne montre que le nom du palier : un clic dessus la déplie (pas le survol, qui déplaçait + et −
    // sous la souris, 26/11/2026) ; dépliée, un clic sur un palier y mène et la replie
    this.rail = this.echelles.map((id) => el("a", { class: "st", href: "#" + id, onclick: (ev) => {
      if (this.ech.classList.contains("deplie")) { this.deplier(false); return; }
      ev.preventDefault();
      this.deplier(true);
    } }, el("span", { class: "o" }), this.reglages.paliers[id].nom));
    this.bPlus = el("button", { class: "zb", "aria-label": "Zoomer", texte: "+", onclick: () => this.pas(1) });
    this.bMoins = el("button", { class: "zb", "aria-label": "Dézoomer", texte: "−", onclick: () => this.pas(-1) });
    this.ech = el("nav", { class: "ech", "aria-label": "Échelle de la carte" }, this.bPlus, el("div", { class: "rail" }, this.rail), this.bMoins);
    S.append(this.ech);
    addEventListener("pointerdown", (ev) => { if (!ev.target.closest(".ech")) this.deplier(false); });
  }

  // La réglette dépliée (tous les paliers) ou repliée (le palier où l'on est). Renvoie vrai si quelque chose a changé.
  deplier(ouvrir) {
    if (this.ech.classList.contains("deplie") === ouvrir) return false;
    this.ech.classList.toggle("deplie", ouvrir);
    this.rail.forEach((a) => { if (a.classList.contains("on")) a.setAttribute("aria-expanded", String(ouvrir)); });
    return true;
  }


  pas(sens) {
    const i = this.echelles.indexOf(this.actuel) + sens;
    if (i >= 0 && i < this.echelles.length) this.aller(this.echelles[i]);
  }

  // Le palier vient de l'adresse (#planete, #monde…) : le bouton « retour » du navigateur remonte d'un palier ; sans
  // adresse, le premier palier (le sommaire). L'ancien écran du livre (#histoire, jusqu'au 27/12/2026) mène à « La
  // Terre », son livre ouvert (paliers.json, « anciens »).
  suivreAdresse() {
    let h = decodeURIComponent(location.hash.slice(1));
    const ancien = (this.reglages.anciens || {})[h];
    if (ancien) { h = ancien; history.replaceState(history.state, "", "#" + h); this.livreVoulu = true; }
    const id = this.ordre.includes(h) ? h : this.ordre[0];
    const depart = this.depart;
    this.depart = null;
    if (id !== this.actuel) this.montrer(id, depart);
    else this.ouvrirLivreVoulu();
  }

  ouvrirLivreVoulu(attente = 0) {
    if (!this.livreVoulu || !this.livre) return;
    this.livreVoulu = false;
    const livre = this.livre;
    setTimeout(() => { if (this.livre === livre) livre.ouvrir(); }, attente);
  }

  aller(id, depart) {
    this.depart = depart || null;
    if (location.hash.slice(1) === id) this.suivreAdresse();
    else location.hash = id;
  }

  async montrer(id, depart) {
    const jeton = ++this.jeton, cfg = this.reglages.paliers[id];
    if (this.finirPassage) this.finirPassage();           // un autre palier demandé en plein mouvement
    const avant = this.actuel;
    this.actuel = id;
    this.fermerPanneaux();
    if (this.lecteur) { this.lecteur.remove(); this.lecteur = null; this.scene.classList.remove("lit"); }
    if (this.livre) { this.livre.detruire(); this.livre = null; this.livreOuvert(false); }
    this.majCadre();
    document.title = id === this.ordre[0] ? "Monde" : "Monde - " + cfg.nom;
    let attente = setTimeout(() => { attente = el("p", { class: "chargement", texte: "Chargement…" }); this.scene.append(attente); }, 200);
    let donnees;
    try {
      donnees = cfg.type === "sommaire" ? {}   // le sommaire n'a rien à charger
        : cfg.type === "plan"
        ? { dessin: await charger("dessins/" + cfg.dessin, true), lieux: await charger("donnees/" + cfg.lieux) }
        : await charger("donnees/" + cfg.donnees);
      // l'écran « La Terre » par enjeux (04/12/2026) : la colonne et ses textes (terre-enjeux.js)
      if (cfg.enjeux) donnees = { terres: donnees, enjeux: await charger("donnees/" + cfg.enjeux) };
      // les dessins de « La Terre » (terre-dessins.js et terre-enjeux.js, 38 Ko compressés) : chargés pour ce seul
      // écran, plus dans le socle de la première page (06/12/2026, le socle dépassait son budget de 85 Ko)
      if (cfg.dessins) this.DessinsTerre = (await import("./terre-dessins.js")).DessinsTerre;
      if (cfg.decoupage) {
        const [regions, departements] = await Promise.all([charger("donnees/" + cfg.decoupage.regions), charger("donnees/" + cfg.decoupage.departements)]);
        donnees = { ...donnees, decoupage: { regions, departements } };
      }
      if (this.pageLivre(cfg)) this.Livre = (await import("./livre.js")).Livre;   // hors du premier écran, comme les dessins
    } catch (err) {
      donnees = null;
      console.error(err);
    }
    if (typeof attente === "number") clearTimeout(attente); else attente.remove();
    if (jeton !== this.jeton) return;                     // un autre palier a été demandé entre-temps
    if (!donnees) {
      this.scene.append(el("p", { class: "chargement", texte: "Ce palier n'a pas pu être chargé." }));
      return;
    }
    const couche = el("div", { class: "couche", "data-palier": id });
    this.scene.prepend(couche);
    const appli = {
      DessinsTerre: this.DessinsTerre, depart, territoires: this.reglages.territoires, visible: (nom) => this.visibles.has(nom),
      ouvrirSujet: (nom) => this.ouvrirSujet(nom), ouvrirListe: () => this.ouvrirListe(), charger: (c) => charger(c),
      aller: (vers, dep) => this.aller(vers, dep), livreOuvert: (oui, doux) => this.livreOuvert(oui, doux), versGlobe: () => this.versGlobe(), point: (ev) => this.point(ev), k: () => this.k(), reglages: this.reglages,
      // l'adresse de la page d'une fiche publiée (le lien d'un dessin), les marges entre le cadre et la fenêtre
      page: (nom) => this.pages[nom], avant, marges: () => ({ dx: this.dx, dy: this.dy })
    };
    const ancien = this.objet, ancienne = this.couche;
    // entre un globe et la carte à plat des États : la carte se déroule ou grossit (passage.js, 28/12/2026), à la place
    // de l'ancien « plongeon » ; la vue de départ est prise avant que le nouveau palier ne soit construit
    let passage = null;
    if (ancien instanceof Globe && classeDe(cfg) === Globe && !!cfg.plat !== ancien.plat && !calme()) {
      try {
        const [jeu, monde, terres] = await Promise.all([import("./passage.js"), charger("donnees/monde.json"),
          charger("donnees/terres.json")]);
        passage = { jeu, monde, terres, de: decrire(ancien) };
      } catch (err) { console.error(err); }
      if (jeton !== this.jeton) { couche.remove(); return; }
    }
    // d'un globe à un globe : le nouveau part de l'image exacte de l'ancien et vole jusqu'à la sienne (un vrai zoom)
    const Classe = classeDe(cfg);
    // (vers ou depuis la carte à plat des États, 26/11/2026 : pas de vol, on plonge)
    appli.depuis = Classe === Globe && !cfg.plat && ancien && ancien.etatVue && !calme() ? ancien.etatVue() : null;
    const vol = !!appli.depuis && !passage;
    if (passage) appli.depuis = null;
    let [cfgVu, donneesVues] = this.filtrer(id, cfg, donnees);
    // (une copie des textes de la colonne à chaque arrivée : la colonne y accroche ses boutons)
    if (cfg.enjeux) { cfgVu = { ...cfgVu, enjeuxDonnees: structuredClone(donnees.enjeux) }; donneesVues = donnees.terres; }
    const objet = new Classe(couche, cfgVu, donneesVues, appli);
    this.objet = objet; this.couche = couche;
    if (passage) this.deroulerVers(passage, ancienne, ancien, couche, objet);
    else this.transition(ancienne, ancien, couche, this.ordre.indexOf(id) > this.ordre.indexOf(avant), vol);
    const page = this.pageLivre(cfg);
    if (page) this.livre = new this.Livre(this.scene, cfg.livre, page, appli);
    this.ouvrirLivreVoulu(ancienne && !calme() ? 700 : 0);   // une fois l'écran posé
    // une fois le premier écran posé, les dessins de « La Terre » se téléchargent en avance : l'écran s'ouvre aussi vite
    // qu'avant (06/12/2026)
    // de même, ce qu'il faut pour le passage vers la carte des États ou depuis elle (passage.js)
    if (objet instanceof Globe && !this.passageEnAvance) {
      this.passageEnAvance = true;
      setTimeout(() => Promise.all([import("./passage.js"), charger("donnees/monde.json")]).then(([jeu, monde]) => jeu.preparer(monde)).catch(() => {}), 1800);
    }
    if (!this.dessinsEnAvance) { this.dessinsEnAvance = true; setTimeout(() => { import("./terre-dessins.js").catch(() => {}); import("./livre.js").catch(() => {}); }, 1500); }
  }

  // ---- Le livre d'histoire de la partie (livre.js) ----
  // La page de sa fiche, si le livre se montre : ses dessins sont prêts (« planches ») et sa fiche est publiée et montrée.
  pageLivre(cfg) {
    const l = cfg.livre;
    return l && l.planches && this.visibles.has(l.sujet) ? this.pages[l.sujet] : undefined;
  }

  // Le livre s'ouvre en grand : la carte s'efface derrière lui (styles.css) ; il se referme : elle revient, en douceur
  // (doux) sauf quand le globe part du dessin.
  livreOuvert(oui, doux = false) {
    this.scene.classList.toggle("livre-ouvert", oui);
    if (oui) { this.fermerPanneaux(); this.livre.glisserVers(...this.placeLecteur(this.livre)); }
    else if (doux && !calme()) this.couche.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: 150, easing: "ease-out", fill: "backwards" });
  }

  // De la Terre dessinée sur la dernière page au globe : il part du dessin et vole jusqu'à sa place.
  versGlobe() {
    const vue = calme() ? null : this.livre.etatVue();
    if (!vue) { this.fermerLecteur(); return; }
    this.retirerLecteur();
    this.livre.disparaitre();
    this.livre.reprendreMain();
    this.objet.voler(vue);
  }

  // Les réglages d'un palier, sans ce qui mène à un sujet caché : sujets en orbite, repères, liens de « Ceux qui
  // décident », mots « Région » et « Département », lieux de la ville et objets de la maison. Rien n'est modifié
  // dans les réglages ni les données d'origine (elles servent encore au palier suivant).
  filtrer(id, cfg, donnees) {
    if (this.tout) return [cfg.type === "plan" ? { ...cfg, textes: [...cfg.textes, cfg.consigne] } : cfg, donnees];
    const vu = (nom) => this.visibles.has(nom);
    const c = structuredClone(cfg);
    if (c.orbite) c.orbite = c.orbite.filter((o) => vu(o.sujet));
    if (c.lieux && c.type !== "plan") c.lieux = c.lieux.filter((l) => vu(l.sujet));
    // le menu des « États » (menu.js) : seulement les sujets montrés ; une partie sans aucun disparaît
    if (c.menu) c.menu.parties = c.menu.parties.map((p) => ({ ...p, sujets: p.sujets.filter(vu) })).filter((p) => p.sujets.length);
    // les dessins de « La Terre » (le ciel, le volcan) : chacun seulement si sa fiche est montrée
    if (c.dessins) for (const cle of Object.keys(c.dessins)) if (!cle.startsWith("_") && !vu(c.dessins[cle].sujet)) delete c.dessins[cle];
    if (c.paris) {
      c.paris.liens = c.paris.liens.filter((l) => vu(l.sujet));
      if (!c.paris.liens.length) delete c.paris;
    }
    if (c.decoupage) for (const cle of ["region", "departement"]) {
      const e = c.decoupage[cle];
      e.liens = e.liens.filter((l) => !l.sujet || vu(l.sujet));
      if (!e.liens.some((l) => l.sujet)) e.masque = true;          // plus de fiche à porter : le mot disparaît
    }
    if (c.carte && c.carte.france && c.carte.france.liste && !this.listes[id].length) delete c.carte.france;
    if (c.type === "plan") {
      const sujets = donnees.lieux.sujets.map((s) => (typeof s === "string" ? s : s.nom));
      const lieux = donnees.lieux.lieux.filter((l) => vu(sujets[l.sujet]));
      if (!lieux.length) c.textes = c.textes.slice();                 // la consigne « Clique sur… » n'a plus d'objet
      else c.textes = [...c.textes, c.consigne];
      return [c, { ...donnees, lieux: { ...donnees.lieux, lieux } }];
    }
    return [c, donnees];
  }

  // Entre un globe et la carte des États : l'écran quitté s'efface, la toile de passage.js, posée dessus, fait le
  // mouvement, puis le palier arrivé apparaît dessous et la toile s'efface.
  deroulerVers({ jeu, monde, terres, de }, ancienne, ancien, nouvelle, objet) {
    const vers = decrire(objet);
    let enleve = false, fini = false, jeuEnCours = null;
    const enlever = () => { if (enleve) return; enleve = true; ancien.detruire(); ancienne.remove(); };
    const rendre = () => {
      if (fini) return;
      fini = true;
      this.finirPassage = null;
      enlever();
      nouvelle.style.opacity = "";
      objet.enVol = false;
      delete nouvelle.dataset.vol;
      jeuEnCours.arreter();
    };
    this.finirPassage = rendre;
    objet.enVol = true;
    nouvelle.dataset.vol = "1";                     // le palier est en train d'arriver
    nouvelle.style.opacity = "0";
    ancienne.style.pointerEvents = "none";
    jeuEnCours = jeu.jouer({
      scene: this.scene, apres: ancienne, monde, terres, de, vers, marges: { dx: this.dx, dy: this.dy, k: this.k() },
      fini: () => {
        // le palier arrivé apparaît sous la toile, puis la toile s'efface : la carte ne pâlit jamais
        nouvelle.style.opacity = "";
        const venir = nouvelle.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: "ease-out" });
        const partir = () => { if (fini) return; const a = jeuEnCours.toile.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: "forwards" }); a.finished.then(rendre, rendre); setTimeout(rendre, 400); };
        venir.finished.then(partir, partir);
        setTimeout(partir, 350);
      }
    });
    const efface = ancienne.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 280, easing: "ease-out", fill: "forwards" });
    efface.finished.then(enlever, enlever);
    setTimeout(enlever, 450);
  }

  // Le passage d'un palier à l'autre. D'un globe à un globe, le globe vole d'un point de vue à l'autre (globe.js) et
  // l'ancien palier s'efface seulement. Vers la ville ou la maison, et pour en sortir : on plonge en descendant,
  // on recule en remontant.
  transition(ancienne, ancien, nouvelle, descend, vol) {
    if (!ancienne) return;
    let a1 = null, a2 = null, fait = false;
    // La fin du passage : l'ancien palier s'en va. Elle arrive aussi par la minuterie si l'animation ne se termine pas
    // (onglet caché, navigateur sans fenêtre), pour ne jamais laisser l'ancien palier par-dessus le nouveau.
    const fin = () => {
      if (fait) return;
      fait = true;
      if (a2) a2.cancel();
      if (ancien) ancien.detruire();
      ancienne.remove();
    };
    ancienne.style.pointerEvents = "none";
    if (calme() || !ancienne.animate) { fin(); return; }
    if (vol) {
      a1 = ancienne.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 320, easing: "ease-out", fill: "both" });
      a1.finished.then(fin, fin);
      setTimeout(fin, 500);
      return;
    }
    const t = { duration: 520, easing: "cubic-bezier(.45,0,.25,1)", fill: "both" };
    a1 = ancienne.animate([{ transform: "scale(1)", opacity: 1 }, { transform: `scale(${descend ? 1.7 : 0.6})`, opacity: 0 }], t);
    a2 = nouvelle.animate([{ transform: `scale(${descend ? 0.6 : 1.7})`, opacity: 0 }, { transform: "scale(1)", opacity: 1 }], t);
    a1.finished.then(fin, fin);
    setTimeout(fin, 700);
  }

  majCadre() {
    const i = this.echelles.indexOf(this.actuel);
    this.ech.classList.remove("deplie");                              // un nouveau palier replie la réglette
    this.rail.forEach((a, k) => {
      a.className = "st" + (k === i ? " on" : "");
      if (k === i) { a.setAttribute("aria-current", "true"); a.setAttribute("aria-expanded", "false"); }
      else { a.removeAttribute("aria-current"); a.removeAttribute("aria-expanded"); }
    });
    this.bMoins.disabled = i === 0;
    // sur le sommaire, ses cases mènent partout : pas de réglette (26/11/2026)
    this.ech.hidden = this.bSommaire.hidden = this.reglages.paliers[this.actuel].type === "sommaire";
    this.ech.hidden = this.ech.hidden || i < 0;   // l'écran des grandes questions : pas de réglette
    this.bPlus.disabled = i === this.echelles.length - 1;
    const n = (this.listes[this.actuel] || []).length;   // le sommaire n'a pas de liste
    this.bListe.hidden = !this.tout || n === 0;                       // seulement pour les essais (?tout)
    this.bListe.textContent = n === 1 ? "1 sujet en liste" : `Les ${n} sujets en liste`;
  }

  // ---- Les panneaux : la liste des sujets d'une échelle, une fiche ----
  ouvrirListe() {
    this.fermerPanneaux();
    const cfg = this.reglages.paliers[this.actuel], sujets = this.listes[this.actuel];
    this.pan = el("aside", { class: "pan", "aria-label": "Les sujets à cette échelle" },
      boutonFermer("Fermer la liste", () => this.fermerPanneaux(), "top:8px;right:8px"),
      el("span", { class: "petit", texte: "À l'échelle " + cfg.echelle }),
      el("b", { class: "t", texte: sujets.length + (sujets.length === 1 ? " sujet" : " sujets") }),
      sujets.map((s) => el("button", { class: "lien", texte: s, onclick: () => this.ouvrirSujet(s, true) })));
    this.scene.append(this.pan);
    this.bListe.setAttribute("aria-expanded", "true");
    this.pan.querySelector(".lien").focus();
  }

  ouvrirSujet(nom, depuisListe = false) {
    const page = this.pages[nom];
    // le livre de la partie, choisi dans la liste (« La France ») : il s'ouvre, et ouvre sa fiche (27/12/2026)
    if (page && depuisListe && this.livre && this.livre.adresse === page) { this.livre.ouvrir(); return; }
    if (page) {
      // sur un globe, et pour la fiche du livre : le panneau de droite, la Terre ou le livre à gauche ; ailleurs : sa page
      if ((this.objet && this.objet.glisserVers) || (this.livre && this.livre.adresse === page)) this.ouvrirLecteur(page);
      else location.href = page;
      return;
    }
    this.panneau(nom, "Fiche", "Cette fiche n'est pas encore écrite.", depuisListe);
  }

  // ---- Le panneau de lecture d'une fiche (demande du 25/11/2026) : à droite, sur une part de l'écran (PART_LECTEUR),
  // hors de la scène mise à l'échelle, pour que le texte garde sa taille ; la page de la fiche y est chargée en mode
  // « panneau » (sans sa barre du haut). La croix, Échap ou un changement de palier le ferment.
  ouvrirLecteur(page, cible = "") {
    this.fermerPanneaux();
    this.retours = [];
    const src = page + "?panneau" + (VERSION ? "&v=" + VERSION : "") + (cible ? "#" + cible : "");  // cible : une phrase visée par un renvoi (#p-5b)
    if (this.lecteur) {
      this.lecteur.querySelector("iframe").src = src;
    } else {
      this.lecteur = el("aside", { class: "lecteur", "aria-label": "Fiche" },
        boutonFermer("Fermer la fiche", () => this.fermerLecteur()),
        el("iframe", { title: "Fiche", src }));
      document.body.append(this.lecteur);
      // revenir à la fiche d'avant, après un renvoi (06/12/2026) : en haut à gauche du panneau, montré seulement
      // quand on est arrivé par un renvoi
      this.boutonRetour = el("button", { class: "retour-fiche", hidden: true, onclick: () => this.revenir() });
      this.lecteur.append(this.boutonRetour);
      // la croix à 12 px de la barre de défilement de la fiche, comme du haut (sa largeur change selon le navigateur)
      const cadre = this.lecteur.querySelector("iframe"), croix = this.lecteur.querySelector(".fermer");
      cadre.addEventListener("load", () => {
        try { croix.style.right = (cadre.offsetWidth - cadre.contentDocument.documentElement.clientWidth) + 12 + "px"; } catch (err) { /* page d'ailleurs */ }
      });
      setTimeout(() => this.lecteur && this.lecteur.classList.add("ouvert"), 20);
    }
    this.majRetour();
    // la source des plaques passe à gauche, hors du panneau (styles.css)
    this.scene.classList.add("lit");
    this.suivreFiche(page);
    this.lecteur.querySelector(".fermer").focus();
  }

  // Ce qui est à gauche de la fiche ouverte : le livre pour la sienne, la carte pour les autres. En passant de l'une à
  // l'autre par un renvoi, le livre s'ouvre ou se referme.
  suivreFiche(page) {
    const o = this.objet, livre = this.livre, sienne = !!livre && livre.adresse === page;
    if (sienne) livre.deplier();
    else if (livre) livre.refermer();
    // la carte glisse à côté de la fiche ; derrière le livre ouvert, elle est au centre, où on la retrouvera
    if (!sienne && o.glisserVers) o.glisserVers(...this.placeLecteur());
    else if (sienne && o.vue && o.vue.cx !== o.g.cx) o.glisserVers(o.g.cx);
    if (o.suivreLecteur) o.suivreLecteur(sienne ? null : page);
  }

  // la Terre, ou le livre ouvert, au milieu de la place qui reste entre la réglette et le panneau, en pixels de la carte ;
  // elle rapetisse si elle n'y tient pas
  placeLecteur(objet = this.objet) {
    const k = this.k(), sc = this.scene.getBoundingClientRect();
    const gauche = (this.ech.getBoundingClientRect().right - sc.left) * k - this.dx + 24;
    const droite = this.W * (1 - PART_LECTEUR) - this.dx - 24;
    // une carte zoomée sur un pays (la France, 05/12/2026) garde son zoom, réduit juste assez pour que sa largeur à
    // l'écran (« large », paliers.json) tienne à côté du panneau ; sinon le globe entier tiendrait, le pays minuscule
    const g = objet.g;
    const r = g.large ? g.r * Math.min(1, (droite - gauche) / g.large)
      : Math.min(g.r, ((droite - gauche) / 2 - 24) / (objet.etire || 1));   // à plat, la carte est plus large que haute
    return [(gauche + droite) / 2, Math.max(120, r)];
  }

  majRetour() {
    if (!this.boutonRetour) return;
    const r = (this.retours || []).at(-1);
    this.boutonRetour.hidden = !r;
    this.boutonRetour.textContent = r ? (r.nom ? `Revenir à « ${r.nom} »` : "Revenir à la fiche d'avant") : "";
  }

  // la fiche d'avant, rouverte sur la phrase qui portait le lien, mise en avant comme une phrase visée (sinon là où on
  // en était)
  revenir() {
    const r = this.retours.pop();
    if (!r || !this.lecteur) return;
    const cadre = this.lecteur.querySelector("iframe");
    if (!r.depuis) cadre.addEventListener("load", () => {
      setTimeout(() => { try { cadre.contentWindow.scrollTo(0, r.defil); } catch (err) { /* page d'ailleurs */ } }, 300);
    }, { once: true });
    cadre.src = r.page + "?panneau" + (VERSION ? "&v=" + VERSION : "") + (r.depuis ? "#" + r.depuis : "");
    this.suivreFiche(r.page);
    this.majRetour();
    cadre.focus();
  }

  fermerLecteur() {
    if (!this.lecteur) return false;
    this.retirerLecteur();
    // le livre se referme, ou la Terre revient au centre
    if (this.livre && this.livre.ouvert) { this.livre.refermer(); this.livre.reprendreMain(); }
    else if (this.objet && this.objet.glisserVers) this.objet.glisserVers(this.objet.g.cx);
    return true;
  }

  retirerLecteur() {
    if (!this.lecteur) return;
    this.retours = [];
    this.lecteur.remove();
    this.lecteur = null;
    this.scene.classList.remove("lit");
    if (this.objet && this.objet.suivreLecteur) this.objet.suivreLecteur(null);
  }

  ouvrirPage(nom) {
    this.panneau(nom, "À toutes les échelles", "Cette partie n'est pas encore écrite.", false);
  }

  panneau(titre, sur, texte, depuisListe) {
    this.fermerPanneaux();
    const h = el("h2", { texte: titre, tabindex: "-1" });
    this.fiche = el("aside", { class: "panneau", "aria-label": titre },
      boutonFermer("Fermer", () => this.fermerPanneaux(), "top:12px;right:12px"),
      el("span", { class: "petit", texte: sur }), h, el("p", { texte }),
      depuisListe ? el("button", { class: "retour", texte: "Revenir à la liste", onclick: () => this.ouvrirListe() }) : null);
    this.scene.append(this.fiche);
    h.focus();
  }

  fermerPanneaux() {
    const ouvert = !!(this.pan || this.fiche);
    if (this.pan) { this.pan.remove(); this.pan = null; }
    if (this.fiche) { this.fiche.remove(); this.fiche = null; }
    if (this.bListe) this.bListe.setAttribute("aria-expanded", "false");
    return ouvert;
  }

  echap() {
    if (this.deplier(false)) return;
    if (this.fermerLecteur()) return;
    if (this.fermerPanneaux()) return;
    if (this.livre && this.livre.echap()) return;
    if (this.objet && this.objet.echap) this.objet.echap();
  }
}

new Accueil().demarrer().catch((err) => {
  // sans la carte, la liste des sujets reste lisible
  console.error(err);
  document.documentElement.classList.remove("carte");
  const scene = document.getElementById("scene");
  if (scene) scene.hidden = true;
});
