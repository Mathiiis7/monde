// Les dessins de l'écran « La Terre » qui ouvrent ses fiches (maquette validée par l'auteur le 30/11/2026,
// outils/maquette/terre-dessins/version-finie.html) :
//   - un grand Soleil coupé par le haut de la fenêtre, d'où vient la lumière du globe, et la Lune à sa vraie taille par
//     rapport à la Terre (pas à sa vraie distance) sur son orbite en pointillé : ils ouvrent « La Terre dans l'espace » ;
//   - un petit volcan posé sur le Piton de la Fournaise, seul accès à « Les plaques de la Terre » : survolé, il fait
//     apparaître les bords des plaques avec leur source ; ils restent tant que la fiche est ouverte dans le panneau ;
//   - l'air, la fine couche bleutée qui entoure le globe (choix de l'auteur, 30/11/2026) : survolé, il s'éclaire ; il
//     ouvre « Ce qui rend la Terre habitable ». Seul l'anneau autour du globe y réagit, sous la Lune et le volcan ;
//   - un thermomètre planté dans le sol du Sahara (choix de l'auteur, 02/12/2026), qui ouvre « Météo et climat » : comme le
//     volcan et ses plaques, survolé ou la fiche ouverte, il fait apparaître sur les terres les cinq grands groupes de
//     climats (carte de Beck et al., 2018) ; sous le volcan et sous l'air ;
//   - une queue de baleine à bosse dans l'Atlantique Sud (choix de l'auteur, 02/12/2026), qui ouvre « Les océans » :
//     survolée, ou la fiche ouverte, elle fait apparaître les grands courants de surface, chauds et froids (d'après la
//     carte de la NOAA, JetStream), sous le volcan et ses plaques ;
//   - une goutte, une feuille et un rocher qui se suivent en rond, au cœur de l'Afrique (choix de l'auteur,
//     02/12/2026 : un dessin qui montre un cycle), qui ouvrent « Les grands cycles » ; pas de calque au survol ;
//   - une motte de terre coupée en tranche, dans les grandes plaines d'Amérique du Nord (choix du 02/12/2026 :
//     des dessins tout autour du monde), qui ouvre « Les sols » ; pas de calque au survol ;
//   - un cyclone vu d'en haut, comme sur une photo de satellite, en mer des Philippines (choix du 02/12/2026), qui ouvre
//     « Les risques naturels » ; pas de calque au survol ;
//   - un oiseau sur sa branche, dans l'est de l'Australie (choix du 02/12/2026), qui ouvre « La diversité du vivant » ;
//     pas de calque au survol ;
//   - un arbre dont les branches portent des espèces, en Asie centrale (choix du 03/12/2026), qui ouvre « L'évolution » ;
//     pas de calque au survol ;
//   - une abeille sur une fleur, en Amérique du Sud (dessin choisi le 03/12/2026), qui ouvre « Les écosystèmes » ;
//     pas de calque au survol ;
//   - un grand arbre de forêt tropicale au-dessus du sous-bois, en Amazonie (dessin choisi le 03/12/2026), qui
//     ouvre « Les forêts » ; pas de calque au survol ;
//   - un virus, une boule hérissée de pointes, dans l'océan Pacifique (dessin choisi le 03/12/2026), qui ouvre
//     « Microbes, virus et pandémies » ; pas de calque au survol ;
//   - trois personnes debout, en Inde (dessin choisi le 04/12/2026), qui ouvrent « La population humaine » ; pas de
//     calque au survol ;
//   - un épi de blé, en Europe (dessin choisi le 04/12/2026), qui ouvre « Nourrir les humains » ; pas de calque au
//     survol ;
//   - un robinet qui goutte, en Australie-Occidentale (dessin choisi le 04/12/2026), qui ouvre « L'eau douce » ; pas de calque au survol ;
//   - un rocher et ses cristaux, dans la péninsule Arabique (dessin choisi le 04/12/2026), qui ouvre « Les ressources » ; pas de calque au survol ;
//   - un pylône électrique, en Nouvelle-Zélande (dessin choisi le 04/12/2026), qui ouvre « L'énergie dans le monde » ; pas de calque au survol ;
//   - une usine qui fume, dans l'ouest du Canada (dessin choisi le 04/12/2026), qui ouvre « Les pollutions » ; pas de calque au survol ;
//   - un glaçon qui fond, dans l'Atlantique Nord (dessin choisi le 04/12/2026), qui ouvre « Le changement climatique » ; pas de calque au survol ;
//   - une ville, dans l'est de l'Asie (dessin choisi le 04/12/2026), qui ouvre « L'empreinte des humains » ; pas de calque au survol.
// Réglages dans paliers.json (planete.dessins) ; un dessin dont le sujet est caché dans index.html n'est pas posé
// (filtrer() dans accueil.js). Le Soleil reste en place ; l'orbite, la Lune, les plaques et le volcan suivent le globe
// quand il glisse de côté pour le panneau d'une fiche.
// La Terre s'arrête de tourner quand la souris est dessus (pour viser le volcan) ; le volcan n'est de face qu'environ
// 40 % du temps : il se signale (son contour jaune passe une fois) peu après l'arrivée et chaque fois qu'il revient de face.
import { el, svg, borne, calme } from "./outils.js";
import { Enjeux, traceCases } from "./terre-enjeux.js";

const D = Math.PI / 180;
// les dessins posés sur le globe (même nom que leur état de survol, « survol-… ») : voir la fin de maj()
const DESSINS_GLOBE = ["volcan", "thermo", "baleine", "cycles", "motte", "cyclone", "oiseau", "arbre", "abeille", "foret", "virus",
  "personnes", "epi", "robinet", "rocher", "pylone", "usine", "glacon", "cite"];
// la Lune à sa vraie taille : rayon moyen 1 737,4 km pour 6 371,0 km à la Terre (NASA, « Moon Fact Sheet »,
// nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html, lu le 30/11/2026)
const TAILLE_LUNE = 1737.4 / 6371.0;

// Le volcan, debout sur son point (0, 0 = le pied), dessiné pour Monde.
const VOLCAN =
  '<g class="d-fumee"><circle cx="1" cy="-31" r="5"></circle><circle cx="7" cy="-36" r="6"></circle><circle cx="2" cy="-43" r="4.5"></circle><circle cx="9" cy="-46" r="3.5"></circle></g>' +
  '<path class="d-cone" d="M-22 0 L-7 -24 Q0 -27 7 -24 L22 0 Z"></path>' +
  '<path class="d-ombre" d="M1 -25.6 L7 -24 L22 0 L5 0 Z"></path>' +
  '<path class="d-lave" d="M-6 -24.6 Q-3 -26.4 3 -25.8 L4 -22 Q2 -17 4 -11 Q1 -14 0 -19 Q-3 -15 -6 -9 Q-6 -17 -4 -21 Z"></path>' +
  '<path class="d-bord" d="M-22 0 L-7 -24 Q0 -27 7 -24 L22 0"></path>';

// Les cinq grands groupes de climats de la carte de Beck et al. (2018), dans l'ordre de climats.json (1 à 5) : [couleur, nom]
const ZONES = [["#05884e", "tropical"], ["#de9222", "sec"], ["#aedc72", "tempéré"], ["#6f87d6", "froid"], ["#eef4fa", "polaire"]];
const PAS_BANDES = 8;                               // degrés de longitude au plus d'un carreau (pour suivre la courbure du globe)
// La carte des climats prolongée sur la mer de n cases (chaque case de mer prend le groupe d'une case voisine), pour
// que le lissage des limites (filtre « lisse ») ne laisse pas de liseré le long des côtes : ce qui déborde sur la mer
// est coupé par les terres du globe. Une copie : la carte chargée n'est pas modifiée.
function etendreSurMer(c, n) {
  const larg = c.lignes[0].reduce((s, v, j) => (j % 2 ? s + v : s), 0), nl = c.lignes.length;
  let g = new Uint8Array(larg * nl);
  c.lignes.forEach((suite, i) => {
    let x = 0;
    for (let j = 0; j < suite.length; j += 2) { g.fill(suite[j], i * larg + x, i * larg + x + suite[j + 1]); x += suite[j + 1]; }
  });
  for (let t = 0; t < n; t++) {
    const h = g.slice();
    for (let i = 0; i < nl; i++) for (let x = 0; x < larg; x++) {
      if (g[i * larg + x]) continue;
      const v = g[i * larg + (x + 1) % larg] || g[i * larg + (x + larg - 1) % larg] ||
        (i > 0 && g[(i - 1) * larg + x]) || (i < nl - 1 && g[(i + 1) * larg + x]) || 0;
      if (v) h[i * larg + x] = v;
    }
    g = h;
  }
  const lignes = [];
  for (let i = 0; i < nl; i++) {
    const suite = [];
    for (let x = 0; x < larg;) { const v = g[i * larg + x]; let y = x; while (y < larg && g[i * larg + y] === v) y++; suite.push(v, y - x); x = y; }
    lignes.push(suite);
  }
  return { u: c.u, lon0: c.lon0, lat0: c.lat0, lignes };
}
const SOURCE_CLIMATS = 'Groupes de climats : carte de <a href="https://doi.org/10.1038/sdata.2018.214">Beck et al. (2018)</a>, <a href="https://creativecommons.org/licenses/by/4.0/">licence CC BY 4.0</a>';

// Le thermomètre, planté dans le sol sur son point (0, 0 = le pied), dessiné pour Monde : même taille que le volcan.
const THERMO =
  '<ellipse class="d-socle" cx="0" cy="-1" rx="9" ry="3"></ellipse>' +
  '<path class="d-tube" d="M-4 -12 V-39 A4 4 0 0 1 4 -39 V-12 A7.5 7.5 0 1 1 -4 -12 Z"></path>' +
  '<path class="d-mercure" d="M-1.6 -12 V-29 H1.6 V-12 A4.6 4.6 0 1 1 -1.6 -12 Z"></path>' +
  '<path class="d-graduation" d="M6 -36 H10 M6 -30 H9 M6 -24 H10 M6 -18 H9"></path>' +
  '<path class="d-bord" d="M-4 -12 V-39 A4 4 0 0 1 4 -39 V-12 A7.5 7.5 0 1 1 -4 -12 Z"></path>';

// La queue de baleine, qui sort de l'eau sur son point (0, 0 = la surface), dessinée pour Monde : même taille que le volcan.
const BALEINE =
  '<ellipse class="d-ecume" cx="0" cy="-1" rx="12" ry="3.2"></ellipse>' +
  '<g class="d-ecume"><circle cx="-11" cy="-4" r="2.3"></circle><circle cx="10" cy="-5" r="2.7"></circle><circle cx="14.5" cy="-2.5" r="1.7"></circle></g>' +
  '<path class="d-queue" d="M-3.6 -1 Q-3.6 -11 -2.3 -19 L2.3 -19 Q3.6 -11 3.6 -1 Z"></path>' +
  '<path class="d-queue" d="M0 -17 Q-12 -21 -22 -40 Q-12 -37.5 -6 -35.5 Q-2 -34 0 -31 Q2 -34 6 -35.5 Q12 -37.5 22 -40 Q12 -21 0 -17 Z"></path>' +
  '<path class="d-ombre" d="M0 -31 Q2 -34 6 -35.5 Q12 -37.5 22 -40 Q12 -21 0 -17 Z M0 -19 L2.3 -19 Q3.6 -11 3.6 -1 L0 -1 Z"></path>' +
  '<path class="d-bord" d="M-3.6 -1 Q-3.6 -11 -2.5 -18 Q-13 -22 -22 -40 Q-12 -37.5 -6 -35.5 Q-2 -34 0 -31 Q2 -34 6 -35.5 Q12 -37.5 22 -40 Q13 -22 2.5 -18 Q3.6 -11 3.6 -1"></path>';

// La goutte, la feuille et le rocher qui se suivent en rond (« Les grands cycles »), dessinés pour Monde ; le bas du
// rond est près du point (0, 0).
const CYCLES =
  '<path class="d-goutte" d="M0 -52 Q8 -42 8 -38.5 A8 8 0 0 1 -8 -38.5 Q-8 -42 0 -52 Z"></path>' +
  '<path class="d-goutte-ombre" d="M0 -52 Q8 -42 8 -38.5 A8 8 0 0 1 0 -30.5 Z"></path>' +
  '<path class="d-feuille" d="M9 -8 Q9 -22 26 -21 Q26 -6 9 -8 Z"></path>' +
  '<path class="d-feuille-ombre" d="M9 -8 L26 -21 Q26 -6 9 -8 Z"></path>' +
  '<path class="d-roche" d="M-26 -6 L-23 -16 L-17 -20 L-11 -17 L-8 -6 Z"></path>' +
  '<path class="d-roche-ombre" d="M-17 -20 L-11 -17 L-8 -6 H-17 L-14 -13 Z"></path>' +
  '<path class="d-fleche" d="M11.3 -42.1A21.3 21.3 0 0 1 19.1 -33.3L20.6 -34.0L19.3 -27.1L14.5 -31.0L15.9 -31.8A17.7 17.7 0 0 0 9.4 -39.0Z M9.7 -5.0A21.3 21.3 0 0 1 -4.1 -3.1L-4.4 -1.5L-9.2 -6.8L-3.1 -8.2L-3.4 -6.6A17.7 17.7 0 0 0 8.0 -8.2Z M-21.1 -27.0A21.3 21.3 0 0 1 -15.8 -38.3L-17.0 -39.3L-10.0 -40.7L-11.9 -34.8L-13.2 -35.8A17.7 17.7 0 0 0 -17.5 -26.5Z"></path>' +
  '<path class="d-bord" d="M0 -52 Q8 -42 8 -38.5 A8 8 0 0 1 -8 -38.5 Q-8 -42 0 -52 Z M9 -8 Q9 -22 26 -21 Q26 -6 9 -8 Z M-26 -6 L-23 -16 L-17 -20 L-11 -17 L-8 -6 Z"></path>';

// La motte de terre coupée en tranche (« Les sols »), dessinée pour Monde : l'herbe, la terre noire et ses racines, la
// terre claire et son ver, la roche (sans la jeune pousse du croquis, retirée le 02/12/2026 : une plante, ce n'est pas
// vraiment le sol) ; le bas de la motte est sur le point (0, 0).
const MOTTE_HAUT = 'Q-8 -22.5 0 -21 Q8 -19.5 16 -21';
const MOTTE =
  '<g transform="scale(1.5)">' +                      // 1,25 avec la pousse : sans elle, un peu plus grande
  '<path class="d-roche" d="M-16 0 L-16 -20 ' + MOTTE_HAUT + ' L16 0 Z"></path>' +
  '<path class="d-claire" d="M-16 -6 L-16 -20 ' + MOTTE_HAUT + ' L16 -7 Q8 -5 0 -6.5 Q-8 -8 -16 -6 Z"></path>' +
  '<path class="d-noire" d="M-16 -13 L-16 -20 ' + MOTTE_HAUT + ' L16 -14 Q8 -12 0 -13.5 Q-8 -15 -16 -13 Z"></path>' +
  '<path class="d-herbe" d="M-16 -18 L-16 -20 ' + MOTTE_HAUT + ' L16 -18.5 Q8 -17 0 -18.5 Q-8 -20 -16 -18 Z"></path>' +
  '<g class="d-cailloux"><circle cx="-9" cy="-3" r="2"></circle><circle cx="5" cy="-2.5" r="2.4"></circle><circle cx="11.5" cy="-4" r="1.5"></circle></g>' +
  '<circle class="d-gravier" cx="9" cy="-9.5" r="1.2"></circle>' +
  '<path class="d-racines" d="M0.2 -20 Q-1 -16 -4 -13.5 M0.2 -19 Q2 -15.5 3 -11.5 M-1.8 -16.5 Q-5 -15.5 -7.5 -16.5"></path>' +
  '<path class="d-ver" d="M-12.5 -9.5 Q-10 -12 -7 -9.5 Q-4 -7 -1 -9.5"></path>' +
  '<path class="d-ombre" d="M0 -21 Q8 -19.5 16 -21 L16 0 L0 0 Z"></path>' +
  '<path class="d-bord" d="M-16 0 L-16 -20 ' + MOTTE_HAUT + ' L16 0 Z"></path>' +
  '</g>';

// Le cyclone vu d'en haut (« Les risques naturels »), dessiné pour Monde : centré sur son œil (0, 0), il tourne comme dans
// l'hémisphère nord. Le contour jaune est tracé sous les nuages : seul son bord de dehors se voit.
const CYCLONE_NUAGES = 'M15 -5.5Q15.9 -2.9 16.2 -1.6Q16.5 -0.2 16.7 1.2Q16.8 2.6 16.7 4.1Q16.6 5.5 16.3 7Q16 8.5 15.5 10Q14.9 11.5 14.1 12.9Q13.3 14.3 12.3 15.7Q11.2 17 9.9 18.2Q8.5 19.4 7 20.4Q5.4 21.4 3.6 22.2Q1.8 22.9 -0.1 23.4L-2.1 23.9Q1.8 22.4 3.5 21.4Q5.2 20.4 6.5 19.2Q7.9 18 9 16.7Q10.1 15.3 10.9 13.9Q11.6 12.5 12.1 11.1Q12.6 9.6 12.8 8.2Q12.9 6.9 12.9 5.6Q12.9 4.3 12.6 3.1Q12.4 1.9 11.9 0.9Q11.5 -0.2 11 -1.1Q10.5 -1.9 10 -2.7L9.4 -3.4ZM2.8 -15.8Q5.4 -15.3 6.7 -14.9Q8.1 -14.4 9.4 -13.9Q10.6 -13.3 11.9 -12.5Q13.1 -11.7 14.2 -10.7Q15.4 -9.6 16.4 -8.4Q17.4 -7.2 18.2 -5.8Q19.1 -4.4 19.7 -2.8Q20.3 -1.2 20.7 0.6Q21.1 2.3 21.2 4.2Q21.2 6 21 8Q20.8 9.9 20.2 11.8L19.7 13.8Q20.3 9.7 20.3 7.7Q20.3 5.8 19.9 3.9Q19.6 2.1 19 0.5Q18.3 -1.1 17.5 -2.4Q16.6 -3.8 15.6 -4.9Q14.6 -6.1 13.5 -6.9Q12.4 -7.8 11.3 -8.4Q10.1 -9 9 -9.4Q7.8 -9.7 6.7 -9.9Q5.6 -10.1 4.6 -10.1Q3.6 -10.1 2.7 -10L1.7 -9.8ZM-12.3 -10.3Q-10.5 -12.3 -9.5 -13.3Q-8.5 -14.2 -7.3 -15Q-6.2 -15.8 -4.9 -16.5Q-3.5 -17.2 -2.1 -17.7Q-0.7 -18.1 0.9 -18.4Q2.5 -18.7 4.1 -18.7Q5.7 -18.7 7.4 -18.4Q9.1 -18.2 10.8 -17.6Q12.5 -17.1 14.2 -16.2Q15.8 -15.4 17.4 -14.2Q19 -13.1 20.4 -11.6L21.8 -10.1Q18.5 -12.8 16.8 -13.7Q15.1 -14.7 13.4 -15.3Q11.6 -15.9 9.9 -16.1Q8.2 -16.4 6.6 -16.4Q5 -16.3 3.5 -16Q2.1 -15.7 0.8 -15.2Q-0.5 -14.6 -1.6 -14Q-2.7 -13.3 -3.6 -12.5Q-4.5 -11.7 -5.2 -10.8Q-5.9 -9.9 -6.4 -9Q-6.9 -8.1 -7.3 -7.3L-7.7 -6.4ZM-15 5.5Q-15.9 2.9 -16.2 1.6Q-16.5 0.2 -16.7 -1.2Q-16.8 -2.6 -16.7 -4.1Q-16.6 -5.5 -16.3 -7Q-16 -8.5 -15.5 -10Q-14.9 -11.5 -14.1 -12.9Q-13.3 -14.3 -12.3 -15.7Q-11.2 -17 -9.9 -18.2Q-8.5 -19.4 -7 -20.4Q-5.4 -21.4 -3.6 -22.2Q-1.8 -22.9 0.1 -23.4L2.1 -23.9Q-1.8 -22.4 -3.5 -21.4Q-5.2 -20.4 -6.5 -19.2Q-7.9 -18 -9 -16.7Q-10.1 -15.3 -10.9 -13.9Q-11.6 -12.5 -12.1 -11.1Q-12.6 -9.6 -12.8 -8.2Q-12.9 -6.9 -12.9 -5.6Q-12.9 -4.3 -12.6 -3.1Q-12.4 -1.9 -11.9 -0.9Q-11.5 0.2 -11 1.1Q-10.5 1.9 -10 2.7L-9.4 3.4ZM-2.8 15.8Q-5.4 15.3 -6.7 14.9Q-8.1 14.4 -9.4 13.9Q-10.6 13.3 -11.9 12.5Q-13.1 11.7 -14.2 10.7Q-15.4 9.6 -16.4 8.4Q-17.4 7.2 -18.2 5.8Q-19.1 4.4 -19.7 2.8Q-20.3 1.2 -20.7 -0.6Q-21.1 -2.3 -21.2 -4.2Q-21.2 -6 -21 -8Q-20.8 -9.9 -20.2 -11.8L-19.7 -13.8Q-20.3 -9.7 -20.3 -7.7Q-20.3 -5.8 -19.9 -3.9Q-19.6 -2.1 -19 -0.5Q-18.3 1.1 -17.5 2.4Q-16.6 3.8 -15.6 4.9Q-14.6 6.1 -13.5 6.9Q-12.4 7.8 -11.3 8.4Q-10.1 9 -9 9.4Q-7.8 9.7 -6.7 9.9Q-5.6 10.1 -4.6 10.1Q-3.6 10.1 -2.7 10L-1.7 9.8ZM12.3 10.3Q10.5 12.3 9.5 13.3Q8.5 14.2 7.3 15Q6.2 15.8 4.9 16.5Q3.5 17.2 2.1 17.7Q0.7 18.1 -0.9 18.4Q-2.5 18.7 -4.1 18.7Q-5.7 18.7 -7.4 18.4Q-9.1 18.2 -10.8 17.6Q-12.5 17.1 -14.2 16.2Q-15.8 15.4 -17.4 14.2Q-19 13.1 -20.4 11.6L-21.8 10.1Q-18.5 12.8 -16.8 13.7Q-15.1 14.7 -13.4 15.3Q-11.6 15.9 -9.9 16.1Q-8.2 16.4 -6.6 16.4Q-5 16.3 -3.5 16Q-2.1 15.7 -0.8 15.2Q0.5 14.6 1.6 14Q2.7 13.3 3.6 12.5Q4.5 11.7 5.2 10.8Q5.9 9.9 6.4 9Q6.9 8.1 7.3 7.3L7.7 6.4ZM-16.2 0a16.2 16.2 0 1 1 32.4 0a16.2 16.2 0 1 1 -32.4 0Z';
const CYCLONE =
  '<path class="d-bord" d="' + CYCLONE_NUAGES + '"></path>' +
  '<path class="d-nuage" d="' + CYCLONE_NUAGES + '"></path>' +
  '<path class="d-bande" d="M1.1 -1Q2.8 -1.1 3.6 -0.6Q4.5 -0.2 5.1 0.7Q5.7 1.7 5.8 2.9Q5.8 4.1 5.3 5.3Q4.7 6.5 3.7 7.5Q2.7 8.6 1.2 9.3Q-0.2 10.1 -2 10.3Q-3.8 10.5 -5.8 10Q-7.7 9.6 -9.5 8.4Q-11.4 7.2 -12.8 5.4Q-14.3 3.5 -15.1 1.1L-15.9 -1.4Q-14.1 3.4 -12.5 5.2Q-11 7 -9.1 8Q-7.2 9 -5.4 9.3Q-3.5 9.5 -1.8 9.2Q-0.2 8.8 1 8Q2.3 7.2 3 6.1Q3.7 5.1 3.9 4Q4.2 2.9 4 2Q3.9 1.1 3.4 0.5Q3 -0.1 2.5 -0.5Q2 -0.8 1.6 -0.9L1.1 -1ZM-0.6 -1.4Q-0.2 -2.9 0.5 -3.6Q1.2 -4.3 2.3 -4.6Q3.4 -5 4.5 -4.6Q5.7 -4.3 6.7 -3.4Q7.6 -2.5 8.3 -1.2Q9 0.1 9.3 1.7Q9.5 3.3 9.1 5.1Q8.8 6.9 7.8 8.6Q6.7 10.3 5.1 11.7Q3.4 13.1 1.1 13.9Q-1.1 14.7 -3.7 14.7L-6.3 14.7Q-1.1 14.4 1.1 13.5Q3.3 12.6 4.8 11.1Q6.3 9.7 7.2 8Q8 6.3 8.2 4.6Q8.3 2.9 7.9 1.5Q7.5 0.1 6.7 -1Q6 -2 5 -2.5Q4.1 -3.1 3.2 -3.2Q2.3 -3.3 1.5 -3.1Q0.8 -2.9 0.3 -2.5Q-0.1 -2.1 -0.3 -1.8L-0.6 -1.4ZM-1.5 0.1Q-2.9 -0.8 -3.3 -1.6Q-3.7 -2.5 -3.7 -3.6Q-3.7 -4.7 -3 -5.7Q-2.3 -6.7 -1.2 -7.4Q0 -8 1.4 -8.3Q2.9 -8.5 4.5 -8.3Q6.1 -8 7.7 -7.1Q9.2 -6.2 10.6 -4.7Q11.9 -3.2 12.7 -1.2Q13.5 0.8 13.5 3.2Q13.6 5.6 12.9 8L12.1 10.5Q13.4 5.5 13.2 3.1Q13 0.8 12.1 -1.1Q11.1 -3 9.8 -4.4Q8.4 -5.7 6.9 -6.3Q5.3 -7 3.9 -7.1Q2.4 -7.1 1.2 -6.7Q0 -6.3 -0.8 -5.6Q-1.7 -4.8 -2.1 -4Q-2.5 -3.2 -2.5 -2.4Q-2.5 -1.7 -2.3 -1.1Q-2.1 -0.5 -1.8 -0.2L-1.5 0.1ZM-0.4 1.5Q-1.6 2.5 -2.6 2.6Q-3.5 2.8 -4.6 2.4Q-5.6 2 -6.4 1.1Q-7.1 0.1 -7.4 -1.2Q-7.6 -2.4 -7.4 -3.9Q-7.2 -5.4 -6.5 -6.8Q-5.7 -8.3 -4.4 -9.5Q-3.1 -10.7 -1.2 -11.5Q0.6 -12.3 2.8 -12.4Q4.9 -12.6 7.2 -11.9Q9.5 -11.2 11.6 -9.7L13.7 -8.2Q9.4 -11 7.1 -11.6Q4.8 -12.1 2.7 -11.8Q0.6 -11.5 -1.1 -10.6Q-2.8 -9.8 -3.9 -8.5Q-5 -7.2 -5.5 -5.9Q-6 -4.5 -6 -3.2Q-6 -1.9 -5.5 -0.9Q-5.1 0.1 -4.4 0.7Q-3.8 1.4 -3.1 1.6Q-2.4 1.9 -1.8 1.8Q-1.2 1.8 -0.8 1.6L-0.4 1.5ZM1.3 0.8Q1.9 2.3 1.7 3.2Q1.6 4.2 0.9 5.1Q0.2 6 -0.9 6.4Q-2.1 6.8 -3.4 6.7Q-4.7 6.5 -6 5.9Q-7.3 5.2 -8.5 4.1Q-9.6 2.9 -10.4 1.3Q-11.1 -0.4 -11.3 -2.4Q-11.5 -4.4 -11 -6.5Q-10.4 -8.6 -9.1 -10.6Q-7.7 -12.5 -5.7 -14.1L-3.6 -15.6Q-7.6 -12.3 -8.8 -10.3Q-10 -8.3 -10.4 -6.2Q-10.8 -4.1 -10.5 -2.2Q-10.1 -0.4 -9.3 1.1Q-8.4 2.5 -7.3 3.4Q-6.1 4.4 -4.9 4.7Q-3.7 5.1 -2.6 5Q-1.5 4.9 -0.7 4.5Q0.1 4 0.6 3.4Q1.1 2.8 1.2 2.2Q1.4 1.7 1.3 1.2L1.3 0.8Z"></path>' +
  '<circle class="d-coeur" r="4.4"></circle><circle class="d-oeil" r="2.9"></circle>';

// L'oiseau sur sa branche (« La diversité du vivant »), dessiné pour Monde ; le bas de la branche est près du point
// (0, 0). Le contour jaune est tracé sous les formes (seul son bord de dehors se voit) ; la huppe, le ventre et les ombres
// sont découpés à la forme du corps et de la branche.
const OISEAU = (() => {
  const BRANCHE = "M-23.5 -4.2 Q-8 -9 6 -8.4 Q16 -8 23 -6 Q24.4 -4.6 22.8 -3.8 Q15 -5 6 -4.8 Q-8 -5 -22.2 -0.8 Q-24.8 -1.8 -23.5 -4.2 Z";
  const FEUILLE = "M15.5 -7 Q18.5 -15 27 -13.5 Q24 -6 15.5 -7 Z";
  const FEUILLE_BAS = "M-15 -3.5 Q-17 3.5 -24.5 4 Q-23.5 -3 -15 -3.5 Z";
  const QUEUE = "M-6 -19 L-22.5 -12.5 Q-24 -9.5 -20.5 -8.5 L-3 -12 Z";
  // le corps, la tête et la huppe d'un seul tenant : rien n'est posé par-dessus le bord
  const CORPS = "M-9 -17.8 C-6 -22.4 0.5 -22.6 0.5 -27 C0.5 -31 1.8 -34 4.4 -35.8 Q3.8 -39.4 0.6 -41.4 Q6.4 -42.4 9.6 -37.5 C15.2 -37.5 18.2 -33.8 17.8 -28.6 C17.5 -24.5 15.4 -23 14.6 -19.4 C13.4 -12.6 7.6 -9.2 1.4 -9.8 C-4.2 -10.4 -7.8 -14 -9 -17.8 Z";
  const BEC = "M14 -33.2 L25 -29 L14 -25 Z";
  const contour = [BRANCHE, FEUILLE, FEUILLE_BAS, QUEUE, CORPS, BEC].join(" ");
  const p = (c, d) => `<path class="${c}" d="${d}"></path>`;
  const dans = (id, s) => `<g clip-path="url(#${id})">${s}</g>`;
  return '<g transform="scale(1.08)">' +
    // la huppe, le ventre et les ombres sont découpés à la forme : ils ne peuvent pas dépasser
    `<clipPath id="oiseau-corps"><path d="${CORPS}"></path></clipPath><clipPath id="oiseau-branche"><path d="${BRANCHE}"></path></clipPath>` +
    p("d-bord", contour) +
    p("d-feuille", FEUILLE_BAS) + p("d-feuille-ombre", "M-15 -3.5 L-24.5 4 Q-23.5 -3 -15 -3.5 Z") +
    p("d-branche", BRANCHE) + dans("oiseau-branche", p("d-ombre", "M0 -12 H28 V2 H0 Z")) +
    p("d-feuille", FEUILLE) + p("d-feuille-ombre", "M15.5 -7 L27 -13.5 Q24 -6 15.5 -7 Z") +
    p("d-queue", QUEUE) + p("d-queue-ombre", "M-3 -12 L-20.5 -8.5 Q-24 -9.5 -22.5 -12.5 L-6 -15 Z") +
    p("d-patte", "M0.5 -11 V-7.6 M6.5 -10.8 V-7.8 M-2 -6.8 Q0.5 -8.6 3 -6.8 M4 -6.9 Q6.5 -8.7 9 -6.9") +
    p("d-bec", BEC) + p("d-bec-ombre", "M14 -29 H25 L14 -25 Z") +
    p("d-corps", CORPS) +
    dans("oiseau-corps",
      p("d-aile", "M-3 -45 H13 L10 -37.6 Q7 -35.4 3.6 -35.4 L-3 -35 Z") +
      p("d-ventre", "M22 -26.4 C15.6 -28 11.8 -26.2 10.8 -23 C9.2 -16.4 3 -12.4 -8 -14.2 V-5 H22 Z") +
      p("d-ombre", "M8 -45 H22 V-5 H8 Z")) +
    p("d-aile", "M8.6 -19 C4.6 -23.4 -4.4 -23.2 -9 -17.8 C-10.8 -15.6 -12.4 -13.8 -15 -12.4 C-10.6 -11.2 -6.6 -12.4 -3 -13.2 C2 -12.8 6 -15 8.6 -19 Z") +
    p("d-plume", "M-5 -17.4 Q0 -19.6 5 -18.2 M-6.4 -15 Q-2 -16.4 2 -15.6") +
    '<circle class="d-blanc" cx="11.4" cy="-30.6" r="2.3"></circle><circle class="d-oeil" cx="11.8" cy="-30.5" r="1.5"></circle><circle class="d-blanc" cx="12.3" cy="-31.1" r="0.5"></circle>' +
    "</g>";
})();

// L'arbre des espèces (« L'évolution »), dessiné pour Monde ; le pied, sur sa petite butte, est près du point (0, 0).
// Toutes les formes sont pleines, pour que le contour jaune, tracé sous elles, fasse le tour d'un seul tenant.
const ARBRE = (() => {
  const r1 = (v) => Math.round(v * 10) / 10;
  // une branche : une courbe de a à b (point de contrôle c) qui s'amincit de la largeur la à lb
  const branche = (a, c, b, la, lb) => {
    const g = [], d = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10, u = 1 - t;
      const x = u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], y = u * u * a[1] + 2 * u * t * c[1] + t * t * b[1];
      let tx = u * (c[0] - a[0]) + t * (b[0] - c[0]), ty = u * (c[1] - a[1]) + t * (b[1] - c[1]);
      const n = Math.hypot(tx, ty) || 1;
      let nx = -ty / n, ny = tx / n;
      const l = (la + (lb - la) * t) / 2;
      d.push(r1(x + nx * l) + " " + r1(y + ny * l)); g.push(r1(x - nx * l) + " " + r1(y - ny * l));
    }
    return { toute: "M" + d.join(" L") + " L" + g.reverse().join(" L") + " Z" };
  };
  const rond = (x, y, r) => `M${r1(x - r)} ${y} a${r} ${r} 0 1 0 ${r1(2 * r)} 0 a${r} ${r} 0 1 0 ${r1(-2 * r)} 0 Z`;
  const BUTTE = "M-13 0.6 Q-9 -4.4 0 -4.4 Q9 -4.4 13 0.6 Q0 3 -13 0.6 Z";
  // le tronc, évasé à son pied, d'un seul tenant (pas de racines posées en travers)
  const tronc = {
    toute: "M-6.8 -1.6 Q-3.4 -3.2 -3 -7.5 Q-2.6 -11.5 -2.2 -15.4 L2.2 -15.4 Q2.8 -11.5 3.2 -7.5 Q3.6 -3.2 6.8 -1.6 Q0 0 -6.8 -1.6 Z"
  };
  // les deux premières branches, puis celles qui portent les espèces
  const grosses = [
    branche([0, -14.6], [-1.5, -21.5], [-10.5, -25.5], 4.4, 3.2),
    branche([0, -14.6], [1.5, -21.5], [11, -24.5], 4.4, 3.2)
  ];
  const fines = [
    branche([-10.5, -25.5], [-17, -28.5], [-19, -37], 3.2, 2.2),
    branche([-10.5, -25.5], [-5, -30], [-6, -40], 3.2, 2.2),
    branche([11, -24.5], [5, -27], [4.5, -33], 3, 2),           // la branche qui s'arrête (grise)
    branche([11, -24.5], [18, -27.5], [20, -37], 3.2, 2.2)
  ];
  const joints = [[-10.5, -25.5, 1.6], [11, -24.5, 1.6]], fourche = [0, -15, 2.2];
  // les espèces au bout des branches : [x, y, rayon, nom de couleur]
  const bouts = [[-19, -38.5, 5, "vert"], [-6, -41.5, 5, "orange"], [4.5, -34.2, 3.6, "gris"], [20, -38.5, 5, "bleu"]];
  const p = (c, d) => `<path class="${c}" d="${d}"></path>`;
  // le bois : toutes les formes en clair, puis les mêmes, découpées à leur moitié droite, en foncé (comme les autres
  // dessins) : aucune ombre ne s'arrête au milieu d'une fourche
  const bois = [...fines, ...grosses].map((b) => b.toute).concat([...joints, fourche].map((j) => rond(...j)), tronc.toute);
  const contour = [BUTTE, ...bois, ...bouts.map((b) => rond(b[0], b[1], b[2]))].join(" ");
  const tout = (c) => bois.map((d) => p(c, d)).join("");
  return '<g transform="scale(1.08)">' +
    '<clipPath id="arbre-droite"><path d="M0 -50 H30 V6 H0 Z"></path></clipPath>' +
    p("d-bord", contour) +
    p("d-butte", BUTTE) + '<g clip-path="url(#arbre-droite)">' + p("d-butte-ombre", BUTTE) + "</g>" +
    tout("d-bois") + '<g clip-path="url(#arbre-droite)">' + tout("d-bois-ombre") + "</g>" +
    bouts.map(([x, y, r, c]) => p("d-" + c, rond(x, y, r)) + p("d-" + c + "-ombre", `M${x} ${r1(y - r)} a${r} ${r} 0 0 1 0 ${r1(2 * r)} Z`)).join("") +
    "</g>";
})();

// L'abeille sur sa fleur (« Les écosystèmes »), dessinée pour Monde ; le pied de la tige, sur sa petite butte, est près du
// point (0, 0). Toutes les formes sont pleines, pour que le contour jaune, tracé sous elles, fasse le tour d'un seul tenant.
const ABEILLE = (() => {
  const rond = (x, y, r) => `M${x - r} ${y} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0 Z`;
  const ovale = (x, y, a, b) => `M${x - a} ${y} a${a} ${b} 0 1 0 ${2 * a} 0 a${a} ${b} 0 1 0 ${-2 * a} 0 Z`;
  const BUTTE = "M-18 0.6 Q-14 -4.4 -6 -4.4 Q3 -4.4 7 0.6 Q-6 3 -18 0.6 Z";
  const TIGE = "M-7.6 -3 Q-8.6 -12 -6.4 -23 L-3.8 -22.4 Q-5.8 -12 -5 -3 Z";
  const FEUILLE = "M-6.4 -9 Q2 -9.5 6 -18 Q-3.5 -18 -6.4 -9 Z";
  const FEUILLE_GAUCHE = "M-7.4 -7 Q-15 -6 -19 -13.5 Q-10 -15 -7.4 -7 Z";
  const petales = [[-5, -33], [2, -27.9], [-0.7, -19.7], [-9.3, -19.7], [-12, -27.9]].map(([x, y]) => rond(x, y, 5.4));
  const COEUR = rond(-5, -25.6, 4.6);
  // l'abeille : tête à gauche, ailes dressées, abdomen rayé et petit dard
  const AILE_ARRIERE = "M8 -41 Q3 -53 9.4 -53.6 Q14.4 -53 11.6 -41 Z";
  const AILE_AVANT = "M10.6 -41.4 Q13 -53.6 19.4 -51 Q22.6 -46.6 14 -39.8 Z";
  const CORPS = ovale(12.4, -36.6, 8.4, 6);
  const TETE = rond(2.8, -36.6, 4.2);
  const DARD = "M20 -38 L24.6 -36.2 L20 -34.8 Z";
  const contour = [BUTTE, TIGE, FEUILLE, FEUILLE_GAUCHE, ...petales, COEUR, AILE_ARRIERE, AILE_AVANT, CORPS, TETE, DARD].join(" ");
  const p = (c, d) => `<path class="${c}" d="${d}"></path>`;
  const dans = (id, s) => `<g clip-path="url(#${id})">${s}</g>`;
  return '<g transform="scale(1.04)">' +
    `<clipPath id="abeille-droite"><path d="M-5 -60 H30 V6 H-5 Z"></path></clipPath><clipPath id="abeille-corps"><path d="${CORPS}"></path></clipPath>` +
    p("d-bord", contour) +
    p("d-butte", BUTTE) + dans("abeille-droite", p("d-butte-ombre", BUTTE)) +
    p("d-tige", TIGE) + p("d-feuille", FEUILLE_GAUCHE) + p("d-feuille-ombre", "M-7.4 -7 L-19 -13.5 Q-15 -6 -7.4 -7 Z") +
    p("d-feuille", FEUILLE) + p("d-feuille-ombre", "M-6.4 -9 L6 -18 Q2 -9.5 -6.4 -9 Z") +
    petales.map((d) => p("d-petale", d)).join("") + dans("abeille-droite", petales.map((d) => p("d-petale-ombre", d)).join("")) +
    p("d-coeur", COEUR) + dans("abeille-droite", p("d-coeur-ombre", COEUR)) +
    p("d-antenne", "M1.6 -40.2 Q0 -45 -3.4 -45.4 M4.4 -40.6 Q4.6 -45 2 -47") +
    p("d-aile-arriere", AILE_ARRIERE) + p("d-corps", CORPS) +
    dans("abeille-corps",
      p("d-raie", "M8.6 -45 h2.9 v16 h-2.9 Z M14.2 -45 h2.9 v16 h-2.9 Z") +
      p("d-ombre", "M0 -36 H25 V-28 H0 Z")) +
    p("d-raie", DARD) + p("d-tete", TETE) +
    p("d-aile", AILE_AVANT) +
    '<circle class="d-blanc" cx="1.6" cy="-37.4" r="1.4"></circle><circle class="d-oeil" cx="1.3" cy="-37.3" r="0.8"></circle>' +
    "</g>";
})();

// Le grand arbre de forêt tropicale (« Les forêts »), dessiné pour Monde ; le pied du tronc, entre les buissons du
// sous-bois, est près du point (0, 0). Toutes les formes sont pleines, pour que le contour jaune, tracé sous elles,
// fasse le tour d'un seul tenant (comme l'arbre des espèces).
const FORET = (() => {
  const rond = (x, y, r) => `M${x - r} ${y} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0 Z`;
  const ovale = (x, y, a, b) => `M${x - a} ${y} a${a} ${b} 0 1 0 ${2 * a} 0 a${a} ${b} 0 1 0 ${-2 * a} 0 Z`;
  const BUTTE = "M-18 0.6 Q-12 -3.6 0 -3.6 Q12 -3.6 18 0.6 Q0 3 -18 0.6 Z";
  // le tronc droit et haut, avec ses contreforts au pied
  const TRONC = "M-7.5 -1 Q-2.2 -4 -2 -14 L-1.7 -38 L1.7 -38 L2 -14 Q2.2 -4 7.5 -1 Q0 0.4 -7.5 -1 Z";
  const BRANCHES = ["M-1.2 -27 L-9.4 -37.4 L-7.4 -39 L0.4 -31 Z", "M1.2 -31 L7.4 -39 L9.4 -37.4 L-0.4 -27 Z"];
  // la couronne étalée au-dessus des autres, et le sous-bois
  const COURONNE = [ovale(-10, -39.5, 10, 5.6), ovale(10, -40.5, 10, 5.6), ovale(0, -45, 11.5, 6.8), ovale(0, -39.5, 7, 4.6)];
  const SOUS_BOIS = [rond(-13, -6, 6), rond(13, -5, 6), rond(-6, -3.6, 4.6), rond(6.4, -3, 4)];
  const contour = [BUTTE, TRONC, ...BRANCHES, ...COURONNE, ...SOUS_BOIS].join(" ");
  const p = (c, d) => `<path class="${c}" d="${d}"></path>`;
  const droite = (s) => `<g clip-path="url(#foret-droite)">${s}</g>`;
  const deux = (c, formes) => formes.map((d) => p(c, d)).join("") + droite(formes.map((d) => p(c + "-ombre", d)).join(""));
  return '<g transform="scale(1.02)">' +
    '<clipPath id="foret-droite"><path d="M0 -60 H30 V6 H0 Z"></path></clipPath>' +
    p("d-bord", contour) +
    deux("d-butte", [BUTTE]) + deux("d-bois", [TRONC, ...BRANCHES]) + deux("d-haut", COURONNE) + deux("d-bas", SOUS_BOIS) +
    "</g>";
})();

// Le virus (« Microbes, virus et pandémies »), dessiné pour Monde ; son centre est au point (0, 0), comme le cyclone. Les
// pointes sont des formes pleines, pour que le contour jaune, tracé sous elles, fasse le tour d'un seul tenant.
const VIRUS = (() => {
  const rond = (x, y, r) => `M${(x - r).toFixed(1)} ${y.toFixed(1)} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0 Z`;
  const pointes = [], boutons = [];
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5, x = Math.cos(a), y = Math.sin(a);
    const q = (r, e) => `${(r * x - e * y).toFixed(1)} ${(r * y + e * x).toFixed(1)}`;
    pointes.push(`M${q(10, -1.1)} L${q(17, -1.1)} L${q(17, 1.1)} L${q(10, 1.1)} Z`);
    boutons.push(rond(17.6 * x, 17.6 * y, 2.5));
  }
  const CORPS = rond(0, 0, 12.4);
  const contour = [...pointes, ...boutons, CORPS].join(" ");
  const p = (c, d) => `<path class="${c}" d="${d}"></path>`;
  return '<g transform="scale(1.06)">' +
    '<clipPath id="virus-droite"><path d="M0 -30 H30 V30 H0 Z"></path></clipPath>' +
    p("d-bord", contour) +
    pointes.map((d) => p("d-pointe", d)).join("") + boutons.map((d) => p("d-bouton", d)).join("") +
    p("d-corps", CORPS) + `<g clip-path="url(#virus-droite)">${p("d-corps-ombre", CORPS)}</g>` +
    p("d-grain", rond(-4.4, -3.4, 2) + rond(3.4, 4.4, 1.7) + rond(4.8, -4.6, 1.3) + rond(-3, 5.4, 1.1)) +
    "</g>";
})();

// Les trois personnes (« La population humaine »), debout sur leur point (0, 0 = les pieds), dessinées pour Monde d'après
// le croquis choisi : une grande devant, deux plus petites à côté ; moitié droite plus foncée.
const PERSONNES = (() => {
  const r1 = (v) => Math.round(v * 10) / 10;
  const personne = (x, s) => {
    const X = (v) => r1(x + v * s), Y = (v) => r1(v * s - 2.5), r = r1(4.6 * s);
    return {
      corps: `M${X(-6)} ${Y(0)} V${Y(-11)} Q${X(-6)} ${Y(-18)} ${X(0)} ${Y(-18)} Q${X(6)} ${Y(-18)} ${X(6)} ${Y(-11)} V${Y(0)} Z`,
      corpsD: `M${X(0)} ${Y(0)} V${Y(-18)} Q${X(6)} ${Y(-18)} ${X(6)} ${Y(-11)} V${Y(0)} Z`,
      tete: `M${r1(X(0) - r)} ${Y(-22.8)} a${r} ${r} 0 1 0 ${r1(2 * r)} 0 a${r} ${r} 0 1 0 ${r1(-2 * r)} 0 Z`,
      teteD: `M${X(0)} ${r1(Y(-22.8) - r)} a${r} ${r} 0 0 1 0 ${r1(2 * r)} Z`,
    };
  };
  const BUTTE = "M-22 0.6 Q-15 -4.4 0 -4.4 Q15 -4.4 22 0.6 Q0 3.2 -22 0.6 Z";
  const gens = [["gauche", personne(-12, 0.95)], ["droite", personne(12, 0.82)], ["milieu", personne(0, 1.28)]];
  const contour = [BUTTE, ...gens.flatMap(([, g]) => [g.corps, g.tete])].join(" ");
  const p = (c, d) => `<path class="${c}" d="${d}"></path>`;
  return '<g transform="scale(1.2)">' +
    p("d-bord", contour) + p("d-butte", BUTTE) +
    gens.map(([nom, g]) => p("d-habit-" + nom, g.corps) + p("d-habit-" + nom + "-ombre", g.corpsD) +
      p("d-peau-" + nom, g.tete) + p("d-peau-" + nom + "-ombre", g.teteD)).join("") +
    "</g>";
})();

// L'épi de blé (« Nourrir les humains »), debout sur son point (0, 0 = le pied), dessiné pour Monde d'après le croquis
// choisi : des grains par paires et leurs barbes, deux feuilles ; la rangée de droite plus foncée.
const EPI = (() => {
  const r1 = (v) => Math.round(v * 10) / 10;
  // un grain : un ovale penché de « angle » degrés, centré sur (x, y)
  const grain = (x, y, angle) => {
    const a = angle * Math.PI / 180, dx = r1(4.6 * Math.sin(a)), dy = r1(4.6 * Math.cos(a));
    return `M${r1(x + dx)} ${r1(y - dy)} A2.6 4.6 ${angle} 0 1 ${r1(x - dx)} ${r1(y + dy)} A2.6 4.6 ${angle} 0 1 ${r1(x + dx)} ${r1(y - dy)} Z`;
  };
  const BUTTE = "M-13 0.6 Q-9 -3.8 0 -3.8 Q9 -3.8 13 0.6 Q0 3 -13 0.6 Z";
  const TIGE = "M-1.3 -2 Q0.2 -15 -1 -29 L1 -29 Q2.2 -15 1.1 -2 Z";
  const FEUILLE = "M0.8 -8 Q10 -11 13.6 -23 Q3 -20 0.8 -8 Z";
  const FEUILLE_GAUCHE = "M-0.6 -5 Q-9 -6.5 -12.4 -16 Q-2.5 -14.5 -0.6 -5 Z";
  const rangs = [-28.5, -33.3, -38.1, -42.9];
  const gauche = rangs.map((y) => grain(-2.9, y, -32)), droite = rangs.map((y) => grain(2.9, y, 32));
  const SOMMET = grain(0, -48.6, 0);
  const barbes = rangs.map((y) => `M-5 ${r1(y - 3.4)} L-8.4 ${r1(y - 11)} M5 ${r1(y - 3.4)} L8.4 ${r1(y - 11)}`).join(" ") +
    " M0 -53 L0 -61 M-1.4 -52 L-3.8 -59 M1.4 -52 L3.8 -59";
  const contour = [BUTTE, TIGE, FEUILLE, FEUILLE_GAUCHE, ...gauche, ...droite, SOMMET].join(" ");
  const p = (c, d) => `<path class="${c}" d="${d}"></path>`;
  return '<g transform="scale(1.05)">' +
    p("d-bord", contour) +
    p("d-butte", BUTTE) + p("d-tige", TIGE) + p("d-feuille", FEUILLE_GAUCHE) + p("d-feuille", FEUILLE) +
    p("d-barbe", barbes) +
    gauche.map((d, i) => p("d-grain", d) + p("d-grain-ombre", droite[i])).join("") +
    p("d-grain", SOMMET) +
    "</g>";
})();

// Le robinet qui goutte (« L'eau douce »), debout sur son point (0, 0 = la flaque), dessiné pour Monde d'après le croquis
// choisi : une patte au mur, un tuyau et son bec, un robinet bleu à poignée, une goutte et sa flaque.
const ROBINET = (() => {
  const PATTE = "M-17 -41 H-13 V-28 H-17 Z";
  const TUYAU = "M-13 -37 H3 Q11 -37 11 -29 V-25 H4 V-29 Q4 -31 2 -31 H-13 Z";
  const TUYAU_OMBRE = "M-13 -33.4 H2 Q6.5 -33.4 7.5 -30 V-25 H11 V-29 Q11 -37 3 -37 L3 -36 Q8.5 -34 7.5 -33 L-13 -33 Z";
  const LEVRE = "M3 -26 H12 V-23.4 H3 Z";
  const TIGE = "M-7.6 -42 H-4.4 V-37 H-7.6 Z";
  const POIGNEE = "M-11.5 -45.4 H-0.5 A1.8 1.8 0 0 1 -0.5 -41.8 H-11.5 A1.8 1.8 0 0 1 -11.5 -45.4 Z";
  const GOUTTE = "M7.5 -20 Q11.4 -13.8 11.4 -11.4 A3.9 3.9 0 0 1 3.6 -11.4 Q3.6 -13.8 7.5 -20 Z";
  const REFLET = "M5.6 -12 Q5.4 -9.8 7.2 -9.2";
  const FLAQUE = "M-3.5 0 A11 2.8 0 0 1 18.5 0 A11 2.8 0 0 1 -3.5 0 Z";
  const ONDE = "M2 0 A5.5 1.3 0 0 1 13 0 A5.5 1.3 0 0 1 2 0";
  const contour = [PATTE, TUYAU, LEVRE, TIGE, POIGNEE, GOUTTE, FLAQUE].join(" ");
  const p = (c, d) => `<path class="${c}" d="${d}"></path>`;
  return '<g transform="scale(1.2) translate(-0.8 0)">' +
    p("d-bord", contour) +
    p("d-flaque", FLAQUE) + p("d-onde", ONDE) +
    p("d-patte", PATTE) + p("d-metal", TUYAU) + p("d-metal-ombre", TUYAU_OMBRE) + p("d-patte", LEVRE) +
    p("d-bleu", TIGE) + p("d-bleu", POIGNEE) +
    p("d-goutte", GOUTTE) + p("d-reflet", REFLET) +
    "</g>";
})();

// Le rocher et ses cristaux (« Les ressources »), debout sur son point (0, 0 = son pied), dessiné pour Monde d'après le
// croquis choisi : trois cristaux violets plantés derrière un rocher gris, avec des paillettes de métal doré.
const ROCHER = (() => {
  const CRISTAL_G = "M-11 -13 L-11.5 -29 L-8 -34 L-4.5 -30 L-3 -14 Z";
  const CRISTAL_M = "M-3 -14 L-2 -35 L2.5 -41 L7 -36 L6 -14 Z";
  const CRISTAL_D = "M5 -13 L10.5 -27 L14.5 -28.5 L15.5 -24 L11 -11 Z";
  const FACES = "M-8 -34 L-4.5 -30 L-3 -14 L-7 -14 Z M2.5 -41 L7 -36 L6 -14 L1.5 -14 Z M14.5 -28.5 L15.5 -24 L11 -11 L9 -12 Z";
  const ROC = "M-19 0 L-17 -11 L-9 -17 L2 -15 L8 -18 L15 -11 L19 0 Z";
  const ROC_OMBRE = "M2 -15 L8 -18 L15 -11 L19 0 L7 0 L9 -8 Z";
  const ARETE = "M-17 -11 L-8 -9 L-9 -17 M-8 -9 L2 -15";
  const contour = [CRISTAL_G, CRISTAL_M, CRISTAL_D, ROC].join(" ");
  const p = (c, d) => `<path class="${c}" d="${d}"></path>`;
  const r = (x, y, c) => `<circle class="d-or" cx="${x}" cy="${y}" r="${c}"></circle>`;
  return '<g transform="scale(1.1)">' +
    p("d-bord", contour) +
    p("d-cristal", CRISTAL_G) + p("d-cristal", CRISTAL_M) + p("d-cristal", CRISTAL_D) + p("d-face", FACES) +
    p("d-roc", ROC) + p("d-roc-ombre", ROC_OMBRE) + p("d-arete", ARETE) +
    r(-11, -5.5, 1.5) + r(-3.5, -8.5, 1.1) + r(3, -4, 1.7) +
    "</g>";
})();

// Le pylône électrique (« L'énergie dans le monde »), debout sur son point (0, 0 = son pied), dessiné pour Monde d'après
// le croquis choisi : deux montants en treillis, deux traverses avec leurs isolateurs, le départ des câbles.
const PYLONE = (() => {
  const CHARPENTE = "M-12 0 L-3 -42 L0 -47 L3 -42 L12 0 M-3 -42 H3 M-16 -32 H16 M-13 -22 H13";
  const TREILLIS = "M-10 -8 L8 -18 M10 -8 L-8 -18 M-7 -22 L5 -32 M7 -22 L-5 -32";
  const ISOLATEURS = "M-15 -32 V-27.5 M15 -32 V-27.5 M-12 -22 V-17.5 M12 -22 V-17.5";
  const CABLES = "M-15 -27.5 Q-20 -24.5 -25 -26 M15 -27.5 Q20 -24.5 25 -26 M-12 -17.5 Q-17 -14.5 -22 -16 M12 -17.5 Q17 -14.5 22 -16";
  const p = (c, d) => `<path class="${c}" d="${d}"></path>`;
  return '<g transform="scale(1.1)">' +
    p("d-bord", CHARPENTE + " " + TREILLIS) +
    p("d-ombre", CHARPENTE + " " + TREILLIS) + p("d-cable", CABLES) +
    p("d-fer", CHARPENTE) + p("d-treillis", TREILLIS) + p("d-isolateur", ISOLATEURS) +
    "</g>";
})();

// L'usine qui fume (« Les pollutions »), debout sur son point (0, 0 = son pied), dessinée pour Monde d'après le croquis
// choisi : un atelier au toit en dents de scie, ses fenêtres éclairées, une cheminée rayée de rouge et sa fumée grise.
const USINE = (() => {
  const ATELIER = "M-20 0 V-14 L-14 -20 V-14 L-8 -20 V-14 L-2 -20 V-14 L4 -20 V0 Z";
  const CHEMINEE = "M5 0 V-34 H12 V0 Z";
  const OMBRE = "M9 0 V-34 H12 V0 Z M-2 0 V-14 L4 -20 V0 Z";
  const RAYURES = "M5 -31 H12 V-28.6 H5 Z M5 -26 H12 V-23.6 H5 Z";
  const FENETRES = "M-17 -10 h4 v4 h-4 Z M-10 -10 h4 v4 h-4 Z M-3 -10 h4 v4 h-4 Z";
  const rond = (x, y, r) => `M${x - r} ${y} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0 Z`;
  const FUMEE = [rond(10, -38, 4), rond(14, -43, 5), rond(20, -47, 4.5), rond(26, -49, 3.5)];
  const p = (c, d) => `<path class="${c}" d="${d}"></path>`;
  return "<g>" +
    p("d-bord", [ATELIER, CHEMINEE, ...FUMEE].join(" ")) + p("d-trait", [ATELIER, CHEMINEE, ...FUMEE].join(" ")) +
    FUMEE.map((d) => p("d-fumee", d)).join("") +
    p("d-cheminee", CHEMINEE) + p("d-atelier", ATELIER) + p("d-ombre", OMBRE) + p("d-rayure", RAYURES) + p("d-fenetre", FENETRES) +
    "</g>";
})();

// Le glaçon qui fond (« Le changement climatique »), posé sur son eau (0, 0 = la surface), dessiné pour Monde d'après le
// croquis choisi : un bloc de glace aux coins arrondis, sa moitié droite plus foncée, des gouttes, une flaque d'eau.
const GLACON = (() => {
  const FLAQUE = "M-20 -1.5 a20 3 0 1 0 40 0 a20 3 0 1 0 -40 0 Z";
  const BLOC = "M-12 -4 V-22 Q-12 -24 -10 -24 H10 Q12 -24 12 -22 V-4 Q12 -2 10 -2 H-10 Q-12 -2 -12 -4 Z";
  const OMBRE = "M0 -24 H10 Q12 -24 12 -22 V-4 Q12 -2 10 -2 H0 Z";
  const goutte = (x, y, s) => `M${x} ${y} q${3 * s} ${5 * s} ${3 * s} ${7 * s} a${3 * s} ${3 * s} 0 0 1 ${-6 * s} 0 q0 ${-2 * s} ${3 * s} ${-7 * s} Z`;
  const GOUTTES = [goutte(-12, -12, 0.8), goutte(12, -16, 0.8), goutte(4, -9, 0.7)].join(" ");
  const p = (c, d) => `<path class="${c}" d="${d}"></path>`;
  return '<g transform="scale(1.4)">' +
    p("d-bord", FLAQUE + " " + BLOC) + p("d-flaque", FLAQUE) + p("d-glace", BLOC) + p("d-ombre", OMBRE) +
    p("d-reflet", "M-8 -20 V-14") + p("d-goutte", GOUTTES) +
    "</g>";
})();

// La ville (« L'empreinte des humains »), debout sur son sol (0, 0 = le pied), dessinée pour Monde d'après le croquis
// choisi : quatre immeubles de tailles différentes, leur côté droit plus foncé, des fenêtres allumées.
const CITE = (() => {
  const BATS = [[-21, 22, 10], [-10, 42, 11], [2, 30, 10], [13, 17, 9]];
  const r = (x, y, l, h) => `M${x} ${y} h${l} v${h} h${-l} Z`;
  const p = (c, d) => `<path class="${c}" d="${d}"></path>`;
  const contour = BATS.map(([x, h, l]) => r(x, -h, l, h)).join(" ");
  const facades = BATS.map(([x, h, l], i) => p("d-mur" + (i + 1), r(x, -h, l, h))).join("");
  const ombres = BATS.map(([x, h, l]) => r(x + l * 0.62, -h, Math.round(l * 38) / 100, h)).join(" ");
  const fenetres = [];
  for (const [x, h, l] of BATS) for (let y = -h + 3; y < -4; y += 5) for (let i = 0; i < 2; i++) fenetres.push(r(x + 2 + i * (l / 2 - 1), y, 2, 2.6));
  return '<g transform="scale(1.25)">' + p("d-bord", contour) + facades + p("d-ombre", ombres) + p("d-fenetre", fenetres.join(" ")) + "</g>";
})();

// la source des courants, citée près d'eux (domaine public ; site/donnees/licences.md)
const SOURCE_COURANTS = 'D\'après la carte <a href="https://www.noaa.gov/jetstream/ocean/circulations/jetstream-max-major-ocean-currents">Major Ocean Currents</a> de la NOAA (JetStream), domaine public';

// la source des bords des plaques, près d'eux quand ils sont dessinés (licence ODC-By, section 4.3 ; site/donnees/licences.md)
const SOURCE = 'Bords des plaques : modèle PB2002 de Peter Bird (2003), d\'après <a href="https://github.com/fraxen/tectonicplates">Hugo Ahlenius</a>, ' +
  'sous <a href="https://opendatacommons.org/licenses/by/1-0/">licence ODC Attribution</a>';

function projeter(lon, lat, rp) {
  const p = lat * D, q = lon * D, { c, e, n } = rp;
  const X = Math.cos(p) * Math.cos(q), Y = Math.cos(p) * Math.sin(q), Z = Math.sin(p);
  return { x: X * e[0] + Y * e[1] + Z * e[2], y: X * n[0] + Y * n[1] + Z * n[2], z: X * c[0] + Y * c[1] + Z * c[2] };
}

// Un trait ouvert [sorte, lon, lat, écarts…] en 1/u de degré → points en degrés, un tous les `pas` degrés au moins
// (pour suivre la courbure du globe).
function enPoints(r, u, pas) {
  let x = r[1], y = r[2];
  const ll = [[x / u, y / u]];
  for (let i = 3; i < r.length; i += 2) { x += r[i]; y += r[i + 1]; ll.push([x / u, y / u]); }
  const pts = [];
  for (let i = 0; i < ll.length - 1; i++) {
    const a = ll[i], b = ll[i + 1];
    pts.push(a);
    if (Math.abs(a[1]) > 89.9 && Math.abs(b[1]) > 89.9) continue;
    const n = Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])) / pas);
    for (let k = 1; k < n; k++) pts.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
  }
  pts.push(ll[ll.length - 1]);
  return pts;
}

// La pointe ouverte d'un courant, à son dernier point, dans le sens du trait ; seulement si ce bout est de face.
function pointe(pts, rp, g) {
  const n = pts.length, b = projeter(pts[n - 1][0], pts[n - 1][1], rp);
  if (b.z < 0.12) return "";
  let a = null;
  for (let i = n - 2; i >= 0; i--) {
    a = projeter(pts[i][0], pts[i][1], rp);
    if (Math.hypot(a.x - b.x, a.y - b.y) * g.r > 3) break;     // assez loin du bout pour donner une direction
  }
  const bx = g.cx + g.r * b.x, by = g.cy - g.r * b.y, ax = g.cx + g.r * a.x, ay = g.cy - g.r * a.y;
  const t = Math.atan2(by - ay, bx - ax), L = 6.5 * g.r / 221, R = (v) => Math.round(v * 10) / 10;
  const bras = (d) => R(bx - L * Math.cos(t + d)) + " " + R(by - L * Math.sin(t + d));
  return "M" + bras(0.55) + "L" + R(bx) + " " + R(by) + "L" + bras(-0.55);
}

// Un bord de plaque : seulement la partie de face ; il s'arrête net au bord du globe et reprend quand il revient devant.
function traceLigne(pts, rp, g) {
  const X = (x) => Math.round((g.cx + g.r * x) * 10) / 10, Y = (y) => Math.round((g.cy - g.r * y) * 10) / 10;
  let s = "", av = null;
  for (const p of pts) {
    const q = projeter(p[0], p[1], rp);
    if (av && (av.z >= 0) !== (q.z >= 0)) {
      const t = av.z / (av.z - q.z);
      let x = av.x + (q.x - av.x) * t, y = av.y + (q.y - av.y) * t;
      const h = Math.hypot(x, y) || 1;
      x /= h; y /= h;
      s += (av.z >= 0 ? "L" : "M") + X(x) + " " + Y(y);
    }
    if (q.z >= 0) s += (av ? "L" : "M") + X(q.x) + " " + Y(q.y);
    av = q;
  }
  return s;
}

export class DessinsTerre {
  // globe : le Globe du palier (globe.js) ; cfg : planete.dessins (paliers.json, déjà filtré) ; appli : l'accueil
  constructor(globe, cfg, appli) {
    this.globe = globe; this.cfg = cfg; this.appli = appli;
    this.g0 = globe.g;                                // le globe du palier (cx, cy, r) : l'orbite est réglée pour lui
    this.couche = globe.couche;
    this.id = globe.id + "-d";
  }

  // Dans la carte du globe : le ciel avant le globe ; l'orbite de devant, les plaques et le volcan après lui.
  construire(carte, defs, apresDefs) {
    const id = this.id, cfg = this.cfg;
    defs.insertAdjacentHTML("beforeend",
      `<radialGradient id="${id}-soleil"><stop offset="0" stop-color="#fff6d8"></stop><stop offset=".55" stop-color="#ffe7a1"></stop><stop offset="1" stop-color="#f2c75c"></stop></radialGradient>` +
      `<radialGradient id="${id}-eclat"><stop offset=".35" stop-color="#ffe9a8" stop-opacity=".35"></stop><stop offset="1" stop-color="#ffe9a8" stop-opacity="0"></stop></radialGradient>` +
      `<radialGradient id="${id}-lune" cx="32%" cy="30%" r="85%"><stop offset="0" stop-color="#e4e2dc"></stop><stop offset=".55" stop-color="#b9b7b0"></stop><stop offset="1" stop-color="#55575a"></stop></radialGradient>`);
    this.devant = [];                                 // ce qui se pose par-dessus le globe (ajouté par poserDevant)
    // la forme des terres du globe (Natural Earth), remplie par poserDevant : elle découpe les cartes en carreaux d'un
    // demi-degré (climats, calques des enjeux sur les terres), qui suivent alors les côtes au lieu de déborder en
    // escalier sur la mer (demande de l'auteur, 05/12/2026)
    this.clipTerres = defs.appendChild(svg("clipPath", { id: id + "-terres" }));

    if (cfg.ciel) {
      const c = cfg.ciel, page = this.appli.page(c.sujet) || "#";
      this.ciel = svg("a", { class: "ciel", href: page, "aria-label": c.sujet });
      // la Lune et son orbite ne sont dessinées que si paliers.json les donne (« lune », « orbite ») : retirées le
      // 06/12/2026 à la demande de l'auteur, le Soleil seul allège l'écran
      const avecLune = c.lune != null && c.orbite && c.orbite.length;
      this.orbite = avecLune ? svg("ellipse", { class: "orbite" }) : null;
      // le Soleil : son haut est calé sur le haut de la fenêtre (placerSoleil), comme dans la maquette en 1280 x 800
      const [sx, sy, sr] = c.soleil;
      this.soleil0 = { x: sx, y: sy, r: sr };
      this.gSoleil = svg("g", { class: "soleil" },
        svg("circle", { r: sr * 2.1, fill: `url(#${id}-eclat)`, class: "eclat" }),
        svg("circle", { r: sr, fill: `url(#${id}-soleil)`, class: "astre" }),
        svg("circle", { r: sr + 6, class: "contour-survol" }),
        svg("circle", { r: sr + 26, class: "prise" }));
      // la Lune, éclairée du côté du Soleil : un croissant d'ombre en face (un disque décalé vers le Soleil, retiré)
      if (avecLune) {
      this.luneClip = svg("circle");
      this.nuitTrou = svg("circle", { fill: "#000" });
      defs.append(svg("clipPath", { id: id + "-lune-clip" }, this.luneClip),
        svg("mask", { id: id + "-nuit", maskUnits: "userSpaceOnUse", x: -2000, y: -2000, width: 6000, height: 6000 },
          svg("rect", { x: -2000, y: -2000, width: 6000, height: 6000, fill: "#fff" }), this.nuitTrou));
      this.lune = [svg("circle", { fill: `url(#${id}-lune)`, class: "astre" }),
        svg("circle", { class: "nuit-lune", mask: `url(#${id}-nuit)`, "clip-path": `url(#${id}-lune-clip)` }),
        svg("circle", { class: "contour-survol" }),
        svg("circle", { class: "prise" })];
      this.gLune = svg("g", { class: "lune" }, this.lune);
      // la moitié de devant de l'orbite repasse par-dessus la Terre
      this.devantRect = svg("rect");
      defs.append(svg("clipPath", { id: id + "-devant" }, this.devantRect));
      this.orbiteDevant = svg("ellipse", { class: "orbite", "clip-path": `url(#${id}-devant)` });
      this.devant.push(this.orbiteDevant);
      }
      this.ciel.append(...[this.orbite, this.gSoleil, this.gLune].filter(Boolean));
      apresDefs.after(this.ciel);
      this.nomCiel = el("span", { class: "nom-dessin nom-ciel", "aria-hidden": "true", texte: c.sujet });
      this.couche.append(this.nomCiel);
      const enter = (quoi) => () => { this.etat("ciel", true); this.poserNomCiel(quoi); };
      this.gSoleil.addEventListener("pointerenter", enter("soleil"));
      if (this.gLune) this.gLune.addEventListener("pointerenter", enter("lune"));
      this.ciel.addEventListener("pointerleave", () => this.etat("ciel", false));
      this.ciel.addEventListener("focus", () => { this.etat("ciel", true); this.poserNomCiel("soleil"); });
      this.ciel.addEventListener("blur", () => this.etat("ciel", false));
      this.ciel.addEventListener("click", (ev) => { ev.preventDefault(); this.appli.ouvrirSujet(c.sujet); });
    }

    // la queue de baleine ; les grands courants de surface (chauds, froids) sous tout le reste, visibles seulement quand
    // elle est survolée ou que sa fiche est ouverte
    if (cfg.ocean) {
      const o = cfg.ocean;
      this.disqueMer = svg("circle");
      defs.append(svg("clipPath", { id: id + "-mer-vue" }, this.disqueMer));
      this.pCourants = [svg("path", { class: "froid" }), svg("path", { class: "chaud" })];   // dans l'ordre de courants.json : 0 froid, 1 chaud
      this.courants = svg("g", { class: "courants", "clip-path": `url(#${id}-mer-vue)`, "aria-hidden": "true" }, ...this.pCourants);
      this.devant.unshift(this.courants);
      this.baleine = svg("a", { class: "baleine", href: this.appli.page(o.sujet) || "#", "aria-label": o.sujet + " (" + o.lieu + ")" },
        svg("g", { class: "dessin", html: BALEINE }), svg("circle", { cx: 0, cy: -22, r: 30, class: "prise" }));
      this.devant.push(this.baleine);
      this.nomBaleine = el("span", { class: "nom-dessin nom-baleine", "aria-hidden": "true", texte: o.sujet });
      this.legendeCourants = el("p", { class: "legende-courants", html: "Les grands courants de surface (schéma) :" +
        '<span class="pastilles"><span class="pastille chaud"></span>chaud <span class="pastille froid"></span>froid</span><br>' + SOURCE_COURANTS });
      this.couche.append(this.nomBaleine, this.legendeCourants);
      this.baleine.addEventListener("pointerenter", () => this.etat("baleine", true));
      this.baleine.addEventListener("pointerleave", () => this.etat("baleine", false));
      this.baleine.addEventListener("focus", () => this.etat("baleine", true));
      this.baleine.addEventListener("blur", () => this.etat("baleine", false));
      // la souris passe par le globe (glisser, voir globe.js : ouvrirOcean) ; ici, Entrée au clavier seulement
      this.baleine.addEventListener("click", (ev) => { ev.preventDefault(); if (ev.detail === 0) this.ouvrirOcean(); });
      // les courants : chargés tout de suite après le premier dessin
      this.appli.charger("donnees/" + o.donnees).then((c) => {
        this.lignesCourants = c.traits.map((r) => ({ chaud: r[0], pts: enPoints(r, c.u, 2) }));
        this.cleCourants = null;
        this.globe.rendre();
      }).catch((err) => console.error(err));
      const essayerB = () => {
        if (this.globe.enVol) { this.signalDepartB = setTimeout(essayerB, 300); return; }
        if (this.zBaleine > 0.35) this.signaler("baleine");
      };
      this.signalDepartB = setTimeout(essayerB, 1800);
    }

    // le thermomètre, planté dans le sol comme le volcan ; les bandes de climat (les terres colorées par groupe) sous tout
    // le reste, visibles seulement quand le thermomètre est survolé ou que sa fiche est ouverte
    if (cfg.climat) {
      const k = cfg.climat;
      // les limites entre groupes arrondies (demande de l'auteur, 06/12/2026 : en carreaux d'un demi-degré, elles
      // faisaient des escaliers, quand les côtes, découpées par les terres, restaient lisses) : chaque groupe est flouté
      // puis recoupé un peu sous la mi-hauteur, ce qui suit le milieu des marches (une case seule, isolée, s'efface) ;
      // recoupé à 0,3 et non 0,5, deux groupes voisins se chevauchent un peu au lieu de laisser un liseré entre eux, même
      // là où trois se touchent. Aux côtes, la carte est prolongée sur la mer (etendreSurMer) pour que le bord lissé
      // tombe dans la mer, que les terres du globe coupent. Avant (06/12/2026), des carreaux sans lissage bouchaient
      // ces liserés par-dessous, mais ils clignotaient quand le globe tournait (signalé par l'auteur)
      defs.insertAdjacentHTML("beforeend",
        `<filter id="${this.id}-lisse" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="2.2"></feGaussianBlur>` +
        `<feColorMatrix values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 16 -4.3"></feColorMatrix></filter>`);
      this.pZones = ZONES.map(([couleur]) => svg("path", { class: "case", fill: couleur, filter: `url(#${this.id}-lisse)` }));
      this.climat = svg("g", { class: "climat", "aria-hidden": "true" }, ...this.pZones);   // découpé aux terres par majClimat
      this.devant.unshift(this.climat);
      this.thermo = svg("a", { class: "thermo", href: this.appli.page(k.sujet) || "#", "aria-label": k.sujet + " (" + k.lieu + ")" },
        svg("g", { class: "dessin", html: THERMO }), svg("circle", { cx: 0, cy: -22, r: 30, class: "prise" }));
      this.devant.push(this.thermo);
      this.nomThermo = el("span", { class: "nom-dessin nom-thermo", "aria-hidden": "true", texte: k.sujet });
      this.legendeClimat = el("p", { class: "legende-climat", html: "Les grands groupes de climats<br><span class=\"pastilles\">" +
        ZONES.map(([c, n]) => `<span class="pastille" style="background:${c}"></span>${n}`).join(" ") + "</span><br>" + SOURCE_CLIMATS });
      this.couche.append(this.nomThermo, this.legendeClimat);
      this.thermo.addEventListener("pointerenter", () => this.etat("thermo", true));
      this.thermo.addEventListener("pointerleave", () => this.etat("thermo", false));
      this.thermo.addEventListener("focus", () => this.etat("thermo", true));
      this.thermo.addEventListener("blur", () => this.etat("thermo", false));
      // la souris passe par le globe (glisser, voir globe.js : ouvrirClimat) ; ici, Entrée au clavier seulement
      this.thermo.addEventListener("click", (ev) => { ev.preventDefault(); if (ev.detail === 0) this.ouvrirClimat(); });
      // les terres de la carte des climats : chargées tout de suite après le premier dessin (39 Ko, une dizaine compressés)
      this.appli.charger("donnees/" + k.donnees).then((c) => {
        this.climats = etendreSurMer(c, 4);
        this.cleBandes = null;
        this.globe.rendre();
      }).catch((err) => console.error(err));
      // le thermomètre se signale une fois peu après l'arrivée, s'il est de face
      const essayerT = () => {
        if (this.globe.enVol) { this.signalDepartT = setTimeout(essayerT, 300); return; }
        if (this.zThermo > 0.35) this.signaler("thermo");
      };
      this.signalDepartT = setTimeout(essayerT, 1500);
    }

    // la goutte, la feuille et le rocher en rond (« Les grands cycles ») : posés au cœur de l'Afrique, sans calque
    if (cfg.cycles) {
      const y = cfg.cycles;
      this.cycles = svg("a", { class: "cycles", href: this.appli.page(y.sujet) || "#", "aria-label": y.sujet + " (" + y.lieu + ")" },
        svg("g", { class: "dessin", html: CYCLES }), svg("circle", { cx: 0, cy: -24, r: 30, class: "prise" }));
      this.devant.push(this.cycles);
      this.nomCycles = el("span", { class: "nom-dessin nom-cycles", "aria-hidden": "true", texte: y.sujet });
      this.couche.append(this.nomCycles);
      this.cycles.addEventListener("pointerenter", () => this.etat("cycles", true));
      this.cycles.addEventListener("pointerleave", () => this.etat("cycles", false));
      this.cycles.addEventListener("focus", () => this.etat("cycles", true));
      this.cycles.addEventListener("blur", () => this.etat("cycles", false));
      // la souris passe par le globe (glisser, voir globe.js : ouvrirCycles) ; ici, Entrée au clavier seulement
      this.cycles.addEventListener("click", (ev) => { ev.preventDefault(); if (ev.detail === 0) this.ouvrirCycles(); });
      const essayerC = () => {
        if (this.globe.enVol) { this.signalDepartC = setTimeout(essayerC, 300); return; }
        if (this.zCycles > 0.35) this.signaler("cycles");
      };
      this.signalDepartC = setTimeout(essayerC, 2100);
    }

    // la motte de terre coupée en tranche (« Les sols ») : posée dans les grandes plaines d'Amérique du Nord, sans calque
    if (cfg.sols) {
      const s = cfg.sols;
      this.motte = svg("a", { class: "motte", href: this.appli.page(s.sujet) || "#", "aria-label": s.sujet + " (" + s.lieu + ")" },
        svg("g", { class: "dessin", html: MOTTE }), svg("circle", { cx: 0, cy: -22, r: 30, class: "prise" }));
      this.devant.push(this.motte);
      this.nomMotte = el("span", { class: "nom-dessin nom-motte", "aria-hidden": "true", texte: s.sujet });
      this.couche.append(this.nomMotte);
      this.motte.addEventListener("pointerenter", () => this.etat("motte", true));
      this.motte.addEventListener("pointerleave", () => this.etat("motte", false));
      this.motte.addEventListener("focus", () => this.etat("motte", true));
      this.motte.addEventListener("blur", () => this.etat("motte", false));
      // la souris passe par le globe (glisser, voir globe.js : ouvrirSols) ; ici, Entrée au clavier seulement
      this.motte.addEventListener("click", (ev) => { ev.preventDefault(); if (ev.detail === 0) this.ouvrirSols(); });
      const essayerS = () => {
        if (this.globe.enVol) { this.signalDepartS = setTimeout(essayerS, 300); return; }
        if (this.zMotte > 0.35) this.signaler("motte");
      };
      this.signalDepartS = setTimeout(essayerS, 2400);
    }

    // le cyclone vu d'en haut (« Les risques naturels ») : posé en mer des Philippines, sans calque
    if (cfg.risques) {
      const q = cfg.risques;
      this.cyclone = svg("a", { class: "cyclone", href: this.appli.page(q.sujet) || "#", "aria-label": q.sujet + " (" + q.lieu + ")" },
        svg("g", { class: "dessin", html: CYCLONE }), svg("circle", { cx: 0, cy: 0, r: 30, class: "prise" }));
      this.devant.push(this.cyclone);
      this.nomCyclone = el("span", { class: "nom-dessin nom-cyclone", "aria-hidden": "true", texte: q.sujet });
      this.couche.append(this.nomCyclone);
      this.cyclone.addEventListener("pointerenter", () => this.etat("cyclone", true));
      this.cyclone.addEventListener("pointerleave", () => this.etat("cyclone", false));
      this.cyclone.addEventListener("focus", () => this.etat("cyclone", true));
      this.cyclone.addEventListener("blur", () => this.etat("cyclone", false));
      // la souris passe par le globe (glisser, voir globe.js : ouvrirRisques) ; ici, Entrée au clavier seulement
      this.cyclone.addEventListener("click", (ev) => { ev.preventDefault(); if (ev.detail === 0) this.ouvrirRisques(); });
      const essayerR = () => {
        if (this.globe.enVol) { this.signalDepartR = setTimeout(essayerR, 300); return; }
        if (this.zCyclone > 0.35) this.signaler("cyclone");
      };
      this.signalDepartR = setTimeout(essayerR, 2700);
    }

    // l'oiseau sur sa branche (« La diversité du vivant ») : posé dans l'est de l'Australie, sans calque
    if (cfg.vivant) {
      const w = cfg.vivant;
      this.oiseau = svg("a", { class: "oiseau", href: this.appli.page(w.sujet) || "#", "aria-label": w.sujet + " (" + w.lieu + ")" },
        svg("g", { class: "dessin", html: OISEAU }), svg("circle", { cx: 0, cy: -20, r: 30, class: "prise" }));
      this.devant.push(this.oiseau);
      this.nomOiseau = el("span", { class: "nom-dessin nom-oiseau", "aria-hidden": "true", texte: w.sujet });
      this.couche.append(this.nomOiseau);
      this.oiseau.addEventListener("pointerenter", () => this.etat("oiseau", true));
      this.oiseau.addEventListener("pointerleave", () => this.etat("oiseau", false));
      this.oiseau.addEventListener("focus", () => this.etat("oiseau", true));
      this.oiseau.addEventListener("blur", () => this.etat("oiseau", false));
      // la souris passe par le globe (glisser, voir globe.js : ouvrirVivant) ; ici, Entrée au clavier seulement
      this.oiseau.addEventListener("click", (ev) => { ev.preventDefault(); if (ev.detail === 0) this.ouvrirVivant(); });
      const essayerW = () => {
        if (this.globe.enVol) { this.signalDepartW = setTimeout(essayerW, 300); return; }
        if (this.zOiseau > 0.35) this.signaler("oiseau");
      };
      this.signalDepartW = setTimeout(essayerW, 3000);
    }

    // l'arbre des espèces (« L'évolution ») : posé en Asie centrale, sans calque
    if (cfg.evolution) {
      const t = cfg.evolution;
      this.arbre = svg("a", { class: "arbre", href: this.appli.page(t.sujet) || "#", "aria-label": t.sujet + " (" + t.lieu + ")" },
        svg("g", { class: "dessin", html: ARBRE }), svg("circle", { cx: 0, cy: -22, r: 30, class: "prise" }));
      this.devant.push(this.arbre);
      this.nomArbre = el("span", { class: "nom-dessin nom-arbre", "aria-hidden": "true", texte: t.sujet });
      this.couche.append(this.nomArbre);
      this.arbre.addEventListener("pointerenter", () => this.etat("arbre", true));
      this.arbre.addEventListener("pointerleave", () => this.etat("arbre", false));
      this.arbre.addEventListener("focus", () => this.etat("arbre", true));
      this.arbre.addEventListener("blur", () => this.etat("arbre", false));
      // la souris passe par le globe (glisser, voir globe.js : ouvrirArbre) ; ici, Entrée au clavier seulement
      this.arbre.addEventListener("click", (ev) => { ev.preventDefault(); if (ev.detail === 0) this.ouvrirArbre(); });
      const essayerE = () => {
        if (this.globe.enVol) { this.signalDepartE = setTimeout(essayerE, 300); return; }
        if (this.zArbre > 0.35) this.signaler("arbre");
      };
      this.signalDepartE = setTimeout(essayerE, 3300);
    }

    // l'abeille sur sa fleur (« Les écosystèmes ») : posée en Amérique du Sud, sans calque
    if (cfg.ecosystemes) {
      const a = cfg.ecosystemes;
      this.abeille = svg("a", { class: "abeille", href: this.appli.page(a.sujet) || "#", "aria-label": a.sujet + " (" + a.lieu + ")" },
        svg("g", { class: "dessin", html: ABEILLE }), svg("circle", { cx: 0, cy: -24, r: 30, class: "prise" }));
      this.devant.push(this.abeille);
      this.nomAbeille = el("span", { class: "nom-dessin nom-abeille", "aria-hidden": "true", texte: a.sujet });
      this.couche.append(this.nomAbeille);
      this.abeille.addEventListener("pointerenter", () => this.etat("abeille", true));
      this.abeille.addEventListener("pointerleave", () => this.etat("abeille", false));
      this.abeille.addEventListener("focus", () => this.etat("abeille", true));
      this.abeille.addEventListener("blur", () => this.etat("abeille", false));
      // la souris passe par le globe (glisser, voir globe.js : ouvrirAbeille) ; ici, Entrée au clavier seulement
      this.abeille.addEventListener("click", (ev) => { ev.preventDefault(); if (ev.detail === 0) this.ouvrirAbeille(); });
      const essayerA = () => {
        if (this.globe.enVol) { this.signalDepartA = setTimeout(essayerA, 300); return; }
        if (this.zAbeille > 0.35) this.signaler("abeille");
      };
      this.signalDepartA = setTimeout(essayerA, 3450);
    }

    // le grand arbre de forêt tropicale (« Les forêts ») : posé en Amazonie, sans calque
    if (cfg.forets) {
      const o = cfg.forets;
      this.foret = svg("a", { class: "foret", href: this.appli.page(o.sujet) || "#", "aria-label": o.sujet + " (" + o.lieu + ")" },
        svg("g", { class: "dessin", html: FORET }), svg("circle", { cx: 0, cy: -25, r: 30, class: "prise" }));
      this.devant.push(this.foret);
      this.nomForet = el("span", { class: "nom-dessin nom-foret", "aria-hidden": "true", texte: o.sujet });
      this.couche.append(this.nomForet);
      this.foret.addEventListener("pointerenter", () => this.etat("foret", true));
      this.foret.addEventListener("pointerleave", () => this.etat("foret", false));
      this.foret.addEventListener("focus", () => this.etat("foret", true));
      this.foret.addEventListener("blur", () => this.etat("foret", false));
      // la souris passe par le globe (glisser, voir globe.js : ouvrirForet) ; ici, Entrée au clavier seulement
      this.foret.addEventListener("click", (ev) => { ev.preventDefault(); if (ev.detail === 0) this.ouvrirForet(); });
      const essayerF = () => {
        if (this.globe.enVol) { this.signalDepartF = setTimeout(essayerF, 300); return; }
        if (this.zForet > 0.35) this.signaler("foret");
      };
      this.signalDepartF = setTimeout(essayerF, 3600);
    }

    // le virus (« Microbes, virus et pandémies ») : posé dans l'océan, sans calque
    if (cfg.microbes) {
      const m = cfg.microbes;
      this.virus = svg("a", { class: "virus", href: this.appli.page(m.sujet) || "#", "aria-label": m.sujet + " (" + m.lieu + ")" },
        svg("g", { class: "dessin", html: VIRUS }), svg("circle", { cx: 0, cy: 0, r: 30, class: "prise" }));
      this.devant.push(this.virus);
      this.nomVirus = el("span", { class: "nom-dessin nom-virus", "aria-hidden": "true", texte: m.sujet });
      this.couche.append(this.nomVirus);
      this.virus.addEventListener("pointerenter", () => this.etat("virus", true));
      this.virus.addEventListener("pointerleave", () => this.etat("virus", false));
      this.virus.addEventListener("focus", () => this.etat("virus", true));
      this.virus.addEventListener("blur", () => this.etat("virus", false));
      // la souris passe par le globe (glisser, voir globe.js : ouvrirVirus) ; ici, Entrée au clavier seulement
      this.virus.addEventListener("click", (ev) => { ev.preventDefault(); if (ev.detail === 0) this.ouvrirVirus(); });
      const essayerV = () => {
        if (this.globe.enVol) { this.signalDepartV = setTimeout(essayerV, 300); return; }
        if (this.zVirus > 0.35) this.signaler("virus");
      };
      this.signalDepartV = setTimeout(essayerV, 3750);
    }

    // les trois personnes (« La population humaine ») : posées en Inde, sans calque
    if (cfg.population) {
      const o = cfg.population;
      this.personnes = svg("a", { class: "personnes", href: this.appli.page(o.sujet) || "#", "aria-label": o.sujet + " (" + o.lieu + ")" },
        svg("g", { class: "dessin", html: PERSONNES }), svg("circle", { cx: 0, cy: -20, r: 30, class: "prise" }));
      this.devant.push(this.personnes);
      this.nomPersonnes = el("span", { class: "nom-dessin nom-personnes", "aria-hidden": "true", texte: o.sujet });
      this.couche.append(this.nomPersonnes);
      this.personnes.addEventListener("pointerenter", () => this.etat("personnes", true));
      this.personnes.addEventListener("pointerleave", () => this.etat("personnes", false));
      this.personnes.addEventListener("focus", () => this.etat("personnes", true));
      this.personnes.addEventListener("blur", () => this.etat("personnes", false));
      // la souris passe par le globe (glisser, voir globe.js : ouvrirPopulation) ; ici, Entrée au clavier seulement
      this.personnes.addEventListener("click", (ev) => { ev.preventDefault(); if (ev.detail === 0) this.ouvrirPopulation(); });
      const essayerP = () => {
        if (this.globe.enVol) { this.signalDepartP = setTimeout(essayerP, 300); return; }
        if (this.zPersonnes > 0.35) this.signaler("personnes");
      };
      this.signalDepartP = setTimeout(essayerP, 3900);
    }

    // l'épi de blé (« Nourrir les humains ») : posé en Europe, sans calque
    if (cfg.nourrir) {
      const o = cfg.nourrir;
      this.epi = svg("a", { class: "epi", href: this.appli.page(o.sujet) || "#", "aria-label": o.sujet + " (" + o.lieu + ")" },
        svg("g", { class: "dessin", html: EPI }), svg("circle", { cx: 0, cy: -29, r: 30, class: "prise" }));
      this.devant.push(this.epi);
      this.nomEpi = el("span", { class: "nom-dessin nom-epi", "aria-hidden": "true", texte: o.sujet });
      this.couche.append(this.nomEpi);
      this.epi.addEventListener("pointerenter", () => this.etat("epi", true));
      this.epi.addEventListener("pointerleave", () => this.etat("epi", false));
      this.epi.addEventListener("focus", () => this.etat("epi", true));
      this.epi.addEventListener("blur", () => this.etat("epi", false));
      // la souris passe par le globe (glisser, voir globe.js : ouvrirNourrir) ; ici, Entrée au clavier seulement
      this.epi.addEventListener("click", (ev) => { ev.preventDefault(); if (ev.detail === 0) this.ouvrirNourrir(); });
      const essayerN = () => {
        if (this.globe.enVol) { this.signalDepartN = setTimeout(essayerN, 300); return; }
        if (this.zEpi > 0.35) this.signaler("epi");
      };
      this.signalDepartN = setTimeout(essayerN, 4050);
    }

    // le robinet qui goutte (« L'eau douce ») : posé dans l'ouest de l'Australie, sans calque
    if (cfg.eau) {
      const o = cfg.eau;
      this.robinet = svg("a", { class: "robinet", href: this.appli.page(o.sujet) || "#", "aria-label": o.sujet + " (" + o.lieu + ")" },
        svg("g", { class: "dessin", html: ROBINET }), svg("circle", { cx: 0, cy: -27, r: 29, class: "prise" }));
      this.devant.push(this.robinet);
      this.nomRobinet = el("span", { class: "nom-dessin nom-robinet", "aria-hidden": "true", texte: o.sujet });
      this.couche.append(this.nomRobinet);
      this.robinet.addEventListener("pointerenter", () => this.etat("robinet", true));
      this.robinet.addEventListener("pointerleave", () => this.etat("robinet", false));
      this.robinet.addEventListener("focus", () => this.etat("robinet", true));
      this.robinet.addEventListener("blur", () => this.etat("robinet", false));
      // la souris passe par le globe (glisser, voir globe.js : ouvrirEau) ; ici, Entrée au clavier seulement
      this.robinet.addEventListener("click", (ev) => { ev.preventDefault(); if (ev.detail === 0) this.ouvrirEau(); });
      const essayerD = () => {
        if (this.globe.enVol) { this.signalDepartD = setTimeout(essayerD, 300); return; }
        if (this.zRobinet > 0.35) this.signaler("robinet");
      };
      this.signalDepartD = setTimeout(essayerD, 4200);
    }

    // le rocher et ses cristaux (« Les ressources ») : posé dans la péninsule Arabique, sans calque
    if (cfg.ressources) {
      const o = cfg.ressources;
      this.rocher = svg("a", { class: "rocher", href: this.appli.page(o.sujet) || "#", "aria-label": o.sujet + " (" + o.lieu + ")" },
        svg("g", { class: "dessin", html: ROCHER }), svg("circle", { cx: 0, cy: -22, r: 26, class: "prise" }));
      this.devant.push(this.rocher);
      this.nomRocher = el("span", { class: "nom-dessin nom-rocher", "aria-hidden": "true", texte: o.sujet });
      this.couche.append(this.nomRocher);
      this.rocher.addEventListener("pointerenter", () => this.etat("rocher", true));
      this.rocher.addEventListener("pointerleave", () => this.etat("rocher", false));
      this.rocher.addEventListener("focus", () => this.etat("rocher", true));
      this.rocher.addEventListener("blur", () => this.etat("rocher", false));
      // la souris passe par le globe (glisser, voir globe.js : ouvrirRessources) ; ici, Entrée au clavier seulement
      this.rocher.addEventListener("click", (ev) => { ev.preventDefault(); if (ev.detail === 0) this.ouvrirRessources(); });
      const essayerRs = () => {
        if (this.globe.enVol) { this.signalDepartRs = setTimeout(essayerRs, 300); return; }
        if (this.zRocher > 0.35) this.signaler("rocher");
      };
      this.signalDepartRs = setTimeout(essayerRs, 4350);
    }

    // le pylône (« L'énergie dans le monde ») : posé en Nouvelle-Zélande, sans calque
    if (cfg.energie) {
      const o = cfg.energie;
      this.pylone = svg("a", { class: "pylone", href: this.appli.page(o.sujet) || "#", "aria-label": o.sujet + " (" + o.lieu + ")" },
        svg("g", { class: "dessin", html: PYLONE }), svg("circle", { cx: 0, cy: -22, r: 26, class: "prise" }));
      this.devant.push(this.pylone);
      this.nomPylone = el("span", { class: "nom-dessin nom-pylone", "aria-hidden": "true", texte: o.sujet });
      this.couche.append(this.nomPylone);
      this.pylone.addEventListener("pointerenter", () => this.etat("pylone", true));
      this.pylone.addEventListener("pointerleave", () => this.etat("pylone", false));
      this.pylone.addEventListener("focus", () => this.etat("pylone", true));
      this.pylone.addEventListener("blur", () => this.etat("pylone", false));
      // la souris passe par le globe (glisser, voir globe.js : ouvrirEnergie) ; ici, Entrée au clavier seulement
      this.pylone.addEventListener("click", (ev) => { ev.preventDefault(); if (ev.detail === 0) this.ouvrirEnergie(); });
      const essayerEn = () => {
        if (this.globe.enVol) { this.signalDepartEn = setTimeout(essayerEn, 300); return; }
        if (this.zPylone > 0.35) this.signaler("pylone");
      };
      this.signalDepartEn = setTimeout(essayerEn, 4500);
    }

    // l'usine (« Les pollutions ») : posée dans l'ouest du Canada, sur une face vide du globe, sans calque
    if (cfg.pollutions) {
      const o = cfg.pollutions;
      this.usine = svg("a", { class: "usine", href: this.appli.page(o.sujet) || "#", "aria-label": o.sujet + " (" + o.lieu + ")" },
        svg("g", { class: "dessin", html: USINE }), svg("circle", { cx: 3, cy: -24, r: 27, class: "prise" }));
      this.devant.push(this.usine);
      this.nomUsine = el("span", { class: "nom-dessin nom-usine", "aria-hidden": "true", texte: o.sujet });
      this.couche.append(this.nomUsine);
      this.usine.addEventListener("pointerenter", () => this.etat("usine", true));
      this.usine.addEventListener("pointerleave", () => this.etat("usine", false));
      this.usine.addEventListener("focus", () => this.etat("usine", true));
      this.usine.addEventListener("blur", () => this.etat("usine", false));
      // la souris passe par le globe (glisser, voir globe.js : ouvrirPollutions) ; ici, Entrée au clavier seulement
      this.usine.addEventListener("click", (ev) => { ev.preventDefault(); if (ev.detail === 0) this.ouvrirPollutions(); });
      const essayerPl = () => {
        if (this.globe.enVol) { this.signalDepartPl = setTimeout(essayerPl, 300); return; }
        if (this.zUsine > 0.35) this.signaler("usine");
      };
      this.signalDepartPl = setTimeout(essayerPl, 4650);
    }

    // le glaçon (« Le changement climatique ») : posé dans l'Atlantique Nord, sur une face vide du globe, sans calque
    if (cfg.rechauffement) {
      const o = cfg.rechauffement;
      this.glacon = svg("a", { class: "glacon", href: this.appli.page(o.sujet) || "#", "aria-label": o.sujet + " (" + o.lieu + ")" },
        svg("g", { class: "dessin", html: GLACON }), svg("circle", { cx: 0, cy: -17, r: 27, class: "prise" }));
      this.devant.push(this.glacon);
      this.nomGlacon = el("span", { class: "nom-dessin nom-glacon", "aria-hidden": "true", texte: o.sujet });
      this.couche.append(this.nomGlacon);
      this.glacon.addEventListener("pointerenter", () => this.etat("glacon", true));
      this.glacon.addEventListener("pointerleave", () => this.etat("glacon", false));
      this.glacon.addEventListener("focus", () => this.etat("glacon", true));
      this.glacon.addEventListener("blur", () => this.etat("glacon", false));
      // la souris passe par le globe (glisser, voir globe.js : ouvrirRechauffement) ; ici, Entrée au clavier seulement
      this.glacon.addEventListener("click", (ev) => { ev.preventDefault(); if (ev.detail === 0) this.ouvrirRechauffement(); });
      const essayerGl = () => {
        if (this.globe.enVol) { this.signalDepartGl = setTimeout(essayerGl, 300); return; }
        if (this.zGlacon > 0.35) this.signaler("glacon");
      };
      this.signalDepartGl = setTimeout(essayerGl, 4800);
    }

    // la ville (« L'empreinte des humains ») : posée dans l'est de l'Asie, sur une face vide du globe, sans calque
    if (cfg.empreinte) {
      const o = cfg.empreinte;
      this.cite = svg("a", { class: "cite", href: this.appli.page(o.sujet) || "#", "aria-label": o.sujet + " (" + o.lieu + ")" },
        svg("g", { class: "dessin", html: CITE }), svg("circle", { cx: 0, cy: -27, r: 31, class: "prise" }));
      this.devant.push(this.cite);
      this.nomCite = el("span", { class: "nom-dessin nom-cite", "aria-hidden": "true", texte: o.sujet });
      this.couche.append(this.nomCite);
      this.cite.addEventListener("pointerenter", () => this.etat("cite", true));
      this.cite.addEventListener("pointerleave", () => this.etat("cite", false));
      this.cite.addEventListener("focus", () => this.etat("cite", true));
      this.cite.addEventListener("blur", () => this.etat("cite", false));
      // la souris passe par le globe (glisser, voir globe.js : ouvrirEmpreinte) ; ici, Entrée au clavier seulement
      this.cite.addEventListener("click", (ev) => { ev.preventDefault(); if (ev.detail === 0) this.ouvrirEmpreinte(); });
      const essayerCt = () => {
        if (this.globe.enVol) { this.signalDepartCt = setTimeout(essayerCt, 300); return; }
        if (this.zCite > 0.35) this.signaler("cite");
      };
      this.signalDepartCt = setTimeout(essayerCt, 4950);
    }

    // l'air : un anneau autour du globe, posé avant les plaques et le volcan (ils restent devant lui) ; au repos, rien de
    // plus que le halo du globe (globe.js) ; survolé, une lueur plus claire et un fin contour jaune
    if (cfg.air) {
      const a = cfg.air;
      defs.insertAdjacentHTML("beforeend",
        `<radialGradient id="${id}-air" gradientUnits="userSpaceOnUse"><stop stop-color="#cdeafc" stop-opacity="0"></stop><stop stop-color="#cdeafc" stop-opacity=".5"></stop>` +
        `<stop stop-color="#a9d8f5" stop-opacity=".3"></stop><stop offset="1" stop-color="#a9d8f5" stop-opacity="0"></stop></radialGradient>`);
      this.airDegrade = defs.lastElementChild;
      this.airEclat = svg("circle", { class: "eclat", fill: `url(#${id}-air)` });
      this.airContour = svg("circle", { class: "contour-survol" });
      this.airPrise = svg("circle", { class: "prise" });
      this.air = svg("a", { class: "air", href: this.appli.page(a.sujet) || "#", "aria-label": a.sujet + " (l'air autour de la Terre)" },
        this.airEclat, this.airContour, this.airPrise);
      this.devant.unshift(this.air);                    // sous l'orbite de devant, qui passe devant l'air
      this.nomAir = el("span", { class: "nom-dessin nom-air", "aria-hidden": "true", texte: a.sujet });
      this.couche.append(this.nomAir);
      this.air.addEventListener("pointerenter", (ev) => { this.etat("air", true); this.poserNomAir(this.appli.point(ev)); });
      this.air.addEventListener("pointermove", (ev) => { if (!this.globe.glisse) this.poserNomAir(this.appli.point(ev)); });
      this.air.addEventListener("pointerleave", () => this.etat("air", false));
      this.air.addEventListener("focus", () => { this.etat("air", true); this.poserNomAir(null); });
      this.air.addEventListener("blur", () => this.etat("air", false));
      // la souris passe par le globe (glisser, voir globe.js : ouvrirAir) ; ici, Entrée au clavier seulement
      this.air.addEventListener("click", (ev) => { ev.preventDefault(); if (ev.detail === 0) this.ouvrirAir(); });
    }

    if (cfg.volcan) {
      const v = cfg.volcan;
      this.disque = svg("circle");
      defs.append(svg("clipPath", { id: id + "-disque" }, this.disque));
      this.pPlaques = svg("path", { class: "trait" });
      this.gPlaques = svg("g", { class: "plaques", "clip-path": `url(#${id}-disque)`, "aria-hidden": "true" }, this.pPlaques);
      this.volcan = svg("a", { class: "volcan", href: this.appli.page(v.sujet) || "#", "aria-label": v.sujet + " (" + v.lieu + ")" },
        svg("g", { class: "dessin", html: VOLCAN }), svg("circle", { cx: 0, cy: -18, r: 30, class: "prise" }));
      this.devant.push(this.gPlaques, this.volcan);
      this.nomVolcan = el("span", { class: "nom-dessin nom-volcan", "aria-hidden": "true", texte: v.sujet });
      this.source = el("p", { class: "source-plaques", html: SOURCE });
      this.couche.append(this.nomVolcan, this.source);
      this.volcan.addEventListener("pointerenter", () => this.etat("volcan", true));
      this.volcan.addEventListener("pointerleave", () => this.etat("volcan", false));
      this.volcan.addEventListener("focus", () => this.etat("volcan", true));
      this.volcan.addEventListener("blur", () => this.etat("volcan", false));
      // la souris passe par le globe (glisser, voir globe.js : ouvrirVolcan) ; ici, Entrée au clavier seulement
      this.volcan.addEventListener("click", (ev) => { ev.preventDefault(); if (ev.detail === 0) this.ouvrirVolcan(); });
      // les bords des plaques : chargés tout de suite après le premier dessin (9 Ko, 4 Ko compressé)
      this.appli.charger("donnees/" + v.plaques).then((p) => {
        this.plaques = p.traits.map((r) => enPoints(r, p.u, 2));
        this.clePlaques = null;
        this.globe.rendre();
      }).catch((err) => console.error(err));
      // le volcan se signale une fois peu après l'arrivée, s'il est de face
      // (après le vol qui amène le globe, s'il y en a un : le volcan est caché pendant le vol)
      const essayer = () => {
        if (this.globe.enVol) { this.signalDepart = setTimeout(essayer, 300); return; }
        if (this.zVolcan > 0.35) this.signaler();
      };
      this.signalDepart = setTimeout(essayer, 1200);
    }

    // l'écran par enjeux (04/12/2026) : la colonne de droite décide des dessins et des calques montrés (terre-enjeux.js)
    if (this.globe.cfg.enjeuxDonnees) {
      this.enjeux = new Enjeux(this, this.globe.cfg.enjeuxDonnees);
      this.enjeux.construire(defs);
    }
  }

  // ce qui se pose par-dessus le globe, après sa lumière et son bord
  poserDevant(carte) {
    carte.append(...this.devant);
    // la découpe porte sa propre copie du contour des terres (majDecoupe) : un renvoi (<use>) vers le dessin des terres
    // obligeait le navigateur à refaire un masque à chaque image du globe qui tourne (à-coups mesurés le 05/12/2026)
    if (this.globe.pTerre) this.pDecoupe = this.clipTerres.appendChild(svg("path"));
    if (this.enjeux && this.globe.pTerre) carte.insertBefore(this.enjeux.gMer, this.globe.pTerre.parentNode);
  }

  // la découpe aux terres n'est recopiée que si une carte s'en sert : les climats montrés, ou une carte des enjeux sur
  // les seules terres (« surTerre »)
  majDecoupe(cle) {
    if (!this.pDecoupe || cle === this.cleDecoupe) return;
    const e = this.enjeux, utile = this.climatVu()
      || (e && e.actifs.some((c) => e.cfg.calques[c] && e.cfg.calques[c].surTerre));
    if (!utile) return;
    this.cleDecoupe = cle;
    this.pDecoupe.setAttribute("d", (this.globe.pTerre.getAttribute("d") || "") + (this.globe.pGlace.getAttribute("d") || ""));
  }

  ouvrirVolcan() {
    this.appli.ouvrirSujet(this.cfg.volcan.sujet);
  }

  ouvrirClimat() {
    if (this.cfg.climat) this.appli.ouvrirSujet(this.cfg.climat.sujet);
  }

  ouvrirOcean() {
    if (this.cfg.ocean) this.appli.ouvrirSujet(this.cfg.ocean.sujet);
  }

  ouvrirCycles() {
    if (this.cfg.cycles) this.appli.ouvrirSujet(this.cfg.cycles.sujet);
  }

  ouvrirSols() {
    if (this.cfg.sols) this.appli.ouvrirSujet(this.cfg.sols.sujet);
  }

  ouvrirRisques() {
    if (this.cfg.risques) this.appli.ouvrirSujet(this.cfg.risques.sujet);
  }

  ouvrirVivant() {
    if (this.cfg.vivant) this.appli.ouvrirSujet(this.cfg.vivant.sujet);
  }

  ouvrirArbre() {
    if (this.cfg.evolution) this.appli.ouvrirSujet(this.cfg.evolution.sujet);
  }

  ouvrirAbeille() {
    if (this.cfg.ecosystemes) this.appli.ouvrirSujet(this.cfg.ecosystemes.sujet);
  }

  ouvrirForet() {
    if (this.cfg.forets) this.appli.ouvrirSujet(this.cfg.forets.sujet);
  }

  ouvrirVirus() {
    if (this.cfg.microbes) this.appli.ouvrirSujet(this.cfg.microbes.sujet);
  }

  ouvrirPopulation() {
    if (this.cfg.population) this.appli.ouvrirSujet(this.cfg.population.sujet);
  }

  ouvrirNourrir() {
    if (this.cfg.nourrir) this.appli.ouvrirSujet(this.cfg.nourrir.sujet);
  }

  ouvrirEau() {
    if (this.cfg.eau) this.appli.ouvrirSujet(this.cfg.eau.sujet);
  }

  ouvrirRessources() {
    if (this.cfg.ressources) this.appli.ouvrirSujet(this.cfg.ressources.sujet);
  }

  ouvrirEnergie() {
    if (this.cfg.energie) this.appli.ouvrirSujet(this.cfg.energie.sujet);
  }

  ouvrirPollutions() {
    if (this.cfg.pollutions) this.appli.ouvrirSujet(this.cfg.pollutions.sujet);
  }

  ouvrirRechauffement() {
    if (this.cfg.rechauffement) this.appli.ouvrirSujet(this.cfg.rechauffement.sujet);
  }

  ouvrirEmpreinte() {
    if (this.cfg.empreinte) this.appli.ouvrirSujet(this.cfg.empreinte.sujet);
  }

  ouvrirAir() {
    this.appli.ouvrirSujet(this.cfg.air.sujet);
  }

  // le nom de la fiche, juste au-dehors de l'air, du côté de la souris (au clavier : en bas à gauche)
  poserNomAir(p) {
    const g = this.gAir;
    if (!g) return;
    const t = p ? Math.atan2(p.y - g.cy, p.x - g.cx) : 135 * D, R = g.r + 30, gauche = Math.cos(t) < 0;
    this.nomAir.classList.toggle("a-gauche", gauche);
    this.poserNom(this.nomAir, g.cx + R * Math.cos(t), g.cy + R * Math.sin(t));
  }

  // l'état d'un survol, sur la couche (styles.css, « Les dessins de la Terre »)
  etat(quoi, oui) {
    this.couche.classList.toggle("survol-" + quoi, oui);
    if (quoi === "volcan") this.majPlaques();
    if (quoi === "thermo") this.majClimat();
    if (quoi === "baleine") this.majCourants();
  }

  // Le panneau d'une fiche s'ouvre (page) ou se ferme (null) : les plaques restent tant que leur fiche y est.
  suivreLecteur(page) {
    if (this.courants) { this.couche.classList.toggle("courants-ouverts", !!page && page === this.appli.page(this.cfg.ocean.sujet)); this.majCourants(); }
    if (this.climat) { this.couche.classList.toggle("climat-ouvert", !!page && page === this.appli.page(this.cfg.climat.sujet)); this.majClimat(); }
    if (this.cycles) this.couche.classList.toggle("cycles-ouverts", !!page && page === this.appli.page(this.cfg.cycles.sujet));
    if (this.motte) this.couche.classList.toggle("motte-ouverte", !!page && page === this.appli.page(this.cfg.sols.sujet));
    if (this.cyclone) this.couche.classList.toggle("cyclone-ouvert", !!page && page === this.appli.page(this.cfg.risques.sujet));
    if (this.oiseau) this.couche.classList.toggle("oiseau-ouvert", !!page && page === this.appli.page(this.cfg.vivant.sujet));
    if (this.arbre) this.couche.classList.toggle("arbre-ouvert", !!page && page === this.appli.page(this.cfg.evolution.sujet));
    if (this.abeille) this.couche.classList.toggle("abeille-ouverte", !!page && page === this.appli.page(this.cfg.ecosystemes.sujet));
    if (this.foret) this.couche.classList.toggle("foret-ouverte", !!page && page === this.appli.page(this.cfg.forets.sujet));
    if (this.virus) this.couche.classList.toggle("virus-ouvert", !!page && page === this.appli.page(this.cfg.microbes.sujet));
    if (this.personnes) this.couche.classList.toggle("personnes-ouvertes", !!page && page === this.appli.page(this.cfg.population.sujet));
    if (this.epi) this.couche.classList.toggle("epi-ouvert", !!page && page === this.appli.page(this.cfg.nourrir.sujet));
    if (this.robinet) this.couche.classList.toggle("robinet-ouvert", !!page && page === this.appli.page(this.cfg.eau.sujet));
    if (this.rocher) this.couche.classList.toggle("rocher-ouvert", !!page && page === this.appli.page(this.cfg.ressources.sujet));
    if (this.pylone) this.couche.classList.toggle("pylone-ouvert", !!page && page === this.appli.page(this.cfg.energie.sujet));
    if (this.usine) this.couche.classList.toggle("usine-ouvert", !!page && page === this.appli.page(this.cfg.pollutions.sujet));
    if (this.glacon) this.couche.classList.toggle("glacon-ouvert", !!page && page === this.appli.page(this.cfg.rechauffement.sujet));
    if (this.cite) this.couche.classList.toggle("cite-ouvert", !!page && page === this.appli.page(this.cfg.empreinte.sujet));
    if (!this.cfg.volcan) return;
    this.couche.classList.toggle("plaques-ouvertes", !!page && page === this.appli.page(this.cfg.volcan.sujet));
    this.majPlaques();
  }

  plaquesVues() {
    return !!this.cfg.volcan && (this.couche.classList.contains("survol-volcan") || this.couche.classList.contains("plaques-ouvertes") || this.couche.classList.contains("calque-plaques"));
  }

  // les bandes de climat ne se dessinent que quand on les voit (thermomètre survolé ou sa fiche ouverte)
  climatVu() {
    return !!this.climat && (this.couche.classList.contains("survol-thermo") || this.couche.classList.contains("climat-ouvert") || this.couche.classList.contains("calque-climat"));
  }

  majClimat() {
    // découpée aux terres seulement quand elle se voit : invisible mais découpée, la carte était recalculée par le
    // navigateur à chaque image du globe qui tourne (à-coups sur tous les écrans, mesurés le 05/12/2026 avec
    // outils/site/mesurer-fluidite.mjs) ; la découpe part après le fondu (styles.css, .climat : 0,25 s)
    if (this.climat) {
      clearTimeout(this.minuteurDecoupe);
      if (this.climatVu()) this.climat.setAttribute("clip-path", `url(#${this.id}-terres)`);
      else this.minuteurDecoupe = setTimeout(() => { if (!this.climatVu()) this.climat.removeAttribute("clip-path"); }, 300);
    }
    this.cleBandes = null;
    this.globe.rendre();
  }

  // les courants ne se dessinent que quand on les voit (baleine survolée ou sa fiche ouverte)
  courantsVus() {
    // par enjeux, les courants vont avec « Météo et climat » (04/12/2026), plus avec la baleine
    if (this.enjeux) return !!this.courants && this.couche.classList.contains("calque-courants");
    return !!this.courants && (this.couche.classList.contains("survol-baleine") || this.couche.classList.contains("courants-ouverts"));
  }

  majCourants() {
    this.cleCourants = null;
    this.globe.rendre();
  }

  majPlaques() {
    this.clePlaques = null;
    this.globe.rendre();
  }

  // le haut du Soleil reste calé sur le haut de la fenêtre (la scène couvre toute la fenêtre, le cadre est au centre)
  // ou, quand son y est vide (« soleil » [x, null, rayon], 05/12/2026) : à gauche, à la hauteur du centre du globe (le
  // Soleil dans le plan de l'orbite de la Terre), x compté depuis le bord gauche de la fenêtre
  placerSoleil(g = this.gVu) {
    if (!this.gSoleil) return;
    const m = (this.appli.marges && this.appli.marges()) || {}, dx = m.dx || 0, dy = m.dy || 0, s = this.soleil0;
    const x = s.y == null ? s.x - dx : s.x, y = s.y == null ? (g ? g.cy : 400) : s.y - dy;
    this.soleil = { x, y, r: s.r };
    this.gSoleil.setAttribute("transform", `translate(${Math.round(x * 10) / 10} ${Math.round(y * 10) / 10})`);
    this.cleCiel = null;
  }

  poserNomCiel(quoi) {
    const so = this.soleil, lu = this.luneVue;
    if (quoi === "lune" && lu) this.poserNom(this.nomCiel, lu.x + lu.r + 16, lu.y);
    else this.poserNom(this.nomCiel, so.x + so.r * Math.cos(50 * D) + 14, so.y + so.r * Math.sin(50 * D) + 12);
  }

  poserNom(e, x, y) {
    e.style.left = Math.round(x) + "px";
    e.style.top = Math.round(y) + "px";
  }

  // À chaque dessin du globe : la vue (cx, cy, r) et l'orientation (rp).
  maj(rp, g, cle) {
    this.majDecoupe(cle);
    if (this.ciel) {
      this.gVu = g;
      if (!this.soleil || (this.soleil0.y == null && this.soleil.y !== g.cy)) this.placerSoleil(g);
      const cleCiel = [g.cx.toFixed(1), g.cy.toFixed(1), g.r.toFixed(1)].join();
      if (cleCiel !== this.cleCiel) { this.cleCiel = cleCiel; this.majCiel(g); }
    }
    if (this.air) {
      const cleAir = [g.cx.toFixed(1), g.cy.toFixed(1), g.r.toFixed(1)].join();
      if (cleAir !== this.cleAir) { this.cleAir = cleAir; this.majAir(g); }
    }
    if (this.baleine) {
      const o = this.cfg.ocean, p = projeter(o.lon, o.lat, rp);
      // sur son point ; elle s'efface en passant derrière la Terre, comme le volcan
      const op = borne((p.z - 0.3) / 0.2, 0, 1), x = Math.round((g.cx + g.r * p.x) * 10) / 10, y = Math.round((g.cy - g.r * p.y) * 10) / 10;
      this.baleine.setAttribute("transform", `translate(${x} ${y})`);
      this.baleine.style.opacity = op.toFixed(2);
      this.baleine.style.visibility = op > 0 ? "visible" : "hidden";
      this.poserNom(this.nomBaleine, x + 30, y - 22);
      if (this.zBaleine != null && this.zBaleine < 0.75 && p.z >= 0.75 && this.globe.etat.auto) this.signaler("baleine");
      this.zBaleine = p.z;
      if (this.lignesCourants && this.courantsVus() && cle !== this.cleCourants) { this.cleCourants = cle; this.majTracesCourants(rp, g); }
    }
    if (this.thermo) {
      const t = this.cfg.climat, p = projeter(t.lon, t.lat, rp);
      // planté sur son point ; il s'efface en passant derrière la Terre, comme le volcan
      const op = borne((p.z - 0.3) / 0.2, 0, 1), x = Math.round((g.cx + g.r * p.x) * 10) / 10, y = Math.round((g.cy - g.r * p.y) * 10) / 10;
      this.thermo.setAttribute("transform", `translate(${x} ${y})`);
      this.thermo.style.opacity = op.toFixed(2);
      this.thermo.style.visibility = op > 0 ? "visible" : "hidden";
      this.poserNom(this.nomThermo, x + 30, y - 22);
      if (this.zThermo != null && this.zThermo < 0.75 && p.z >= 0.75 && this.globe.etat.auto) this.signaler("thermo");
      this.zThermo = p.z;
      if (this.climats && this.climatVu() && cle !== this.cleBandes) { this.cleBandes = cle; this.majBandes(rp, g); }
    }
    if (this.cycles) {
      const y0 = this.cfg.cycles, p = projeter(y0.lon, y0.lat, rp);
      // sur son point ; il s'efface en passant derrière la Terre, comme le volcan
      const op = borne((p.z - 0.3) / 0.2, 0, 1), x = Math.round((g.cx + g.r * p.x) * 10) / 10, y = Math.round((g.cy - g.r * p.y) * 10) / 10;
      this.cycles.setAttribute("transform", `translate(${x} ${y})`);
      this.cycles.style.opacity = op.toFixed(2);
      this.cycles.style.visibility = op > 0 ? "visible" : "hidden";
      this.poserNom(this.nomCycles, x + 32, y - 24);
      if (this.zCycles != null && this.zCycles < 0.75 && p.z >= 0.75 && this.globe.etat.auto) this.signaler("cycles");
      this.zCycles = p.z;
    }
    if (this.motte) {
      const s = this.cfg.sols, p = projeter(s.lon, s.lat, rp);
      // sur son point ; elle s'efface en passant derrière la Terre, comme le volcan
      const op = borne((p.z - 0.3) / 0.2, 0, 1), x = Math.round((g.cx + g.r * p.x) * 10) / 10, y = Math.round((g.cy - g.r * p.y) * 10) / 10;
      this.motte.setAttribute("transform", `translate(${x} ${y})`);
      this.motte.style.opacity = op.toFixed(2);
      this.motte.style.visibility = op > 0 ? "visible" : "hidden";
      this.poserNom(this.nomMotte, x + 32, y - 22);
      if (this.zMotte != null && this.zMotte < 0.75 && p.z >= 0.75 && this.globe.etat.auto) this.signaler("motte");
      this.zMotte = p.z;
    }
    if (this.cyclone) {
      const q = this.cfg.risques, p = projeter(q.lon, q.lat, rp);
      // centré sur son point ; il s'efface en passant derrière la Terre, comme le volcan
      const op = borne((p.z - 0.3) / 0.2, 0, 1), x = Math.round((g.cx + g.r * p.x) * 10) / 10, y = Math.round((g.cy - g.r * p.y) * 10) / 10;
      this.cyclone.setAttribute("transform", `translate(${x} ${y})`);
      this.cyclone.style.opacity = op.toFixed(2);
      this.cyclone.style.visibility = op > 0 ? "visible" : "hidden";
      this.poserNom(this.nomCyclone, x + 34, y);
      if (this.zCyclone != null && this.zCyclone < 0.75 && p.z >= 0.75 && this.globe.etat.auto) this.signaler("cyclone");
      this.zCyclone = p.z;
    }
    if (this.oiseau) {
      const w = this.cfg.vivant, p = projeter(w.lon, w.lat, rp);
      // sur son point ; il s'efface en passant derrière la Terre, comme le volcan
      const op = borne((p.z - 0.3) / 0.2, 0, 1), x = Math.round((g.cx + g.r * p.x) * 10) / 10, y = Math.round((g.cy - g.r * p.y) * 10) / 10;
      this.oiseau.setAttribute("transform", `translate(${x} ${y})`);
      this.oiseau.style.opacity = op.toFixed(2);
      this.oiseau.style.visibility = op > 0 ? "visible" : "hidden";
      this.poserNom(this.nomOiseau, x + 34, y - 22);
      if (this.zOiseau != null && this.zOiseau < 0.75 && p.z >= 0.75 && this.globe.etat.auto) this.signaler("oiseau");
      this.zOiseau = p.z;
    }
    if (this.arbre) {
      const t = this.cfg.evolution, p = projeter(t.lon, t.lat, rp);
      // sur son point ; il s'efface en passant derrière la Terre, comme le volcan
      const op = borne((p.z - 0.3) / 0.2, 0, 1), x = Math.round((g.cx + g.r * p.x) * 10) / 10, y = Math.round((g.cy - g.r * p.y) * 10) / 10;
      this.arbre.setAttribute("transform", `translate(${x} ${y})`);
      this.arbre.style.opacity = op.toFixed(2);
      this.arbre.style.visibility = op > 0 ? "visible" : "hidden";
      this.poserNom(this.nomArbre, x + 34, y - 24);
      if (this.zArbre != null && this.zArbre < 0.75 && p.z >= 0.75 && this.globe.etat.auto) this.signaler("arbre");
      this.zArbre = p.z;
    }
    if (this.abeille) {
      const a = this.cfg.ecosystemes, p = projeter(a.lon, a.lat, rp);
      // sur son point ; elle s'efface en passant derrière la Terre, comme le volcan
      const op = borne((p.z - 0.3) / 0.2, 0, 1), x = Math.round((g.cx + g.r * p.x) * 10) / 10, y = Math.round((g.cy - g.r * p.y) * 10) / 10;
      this.abeille.setAttribute("transform", `translate(${x} ${y})`);
      this.abeille.style.opacity = op.toFixed(2);
      this.abeille.style.visibility = op > 0 ? "visible" : "hidden";
      this.poserNom(this.nomAbeille, x + 34, y - 24);
      if (this.zAbeille != null && this.zAbeille < 0.75 && p.z >= 0.75 && this.globe.etat.auto) this.signaler("abeille");
      this.zAbeille = p.z;
    }
    if (this.foret) {
      const o = this.cfg.forets, p = projeter(o.lon, o.lat, rp);
      // sur son point ; il s'efface en passant derrière la Terre, comme le volcan
      const op = borne((p.z - 0.3) / 0.2, 0, 1), x = Math.round((g.cx + g.r * p.x) * 10) / 10, y = Math.round((g.cy - g.r * p.y) * 10) / 10;
      this.foret.setAttribute("transform", `translate(${x} ${y})`);
      this.foret.style.opacity = op.toFixed(2);
      this.foret.style.visibility = op > 0 ? "visible" : "hidden";
      this.poserNom(this.nomForet, x + 34, y - 24);
      if (this.zForet != null && this.zForet < 0.75 && p.z >= 0.75 && this.globe.etat.auto) this.signaler("foret");
      this.zForet = p.z;
    }
    if (this.virus) {
      const o = this.cfg.microbes, p = projeter(o.lon, o.lat, rp);
      // sur son point ; il s'efface en passant derrière la Terre, comme le volcan
      const op = borne((p.z - 0.3) / 0.2, 0, 1), x = Math.round((g.cx + g.r * p.x) * 10) / 10, y = Math.round((g.cy - g.r * p.y) * 10) / 10;
      this.virus.setAttribute("transform", `translate(${x} ${y})`);
      this.virus.style.opacity = op.toFixed(2);
      this.virus.style.visibility = op > 0 ? "visible" : "hidden";
      this.poserNom(this.nomVirus, x + 34, y);
      if (this.zVirus != null && this.zVirus < 0.75 && p.z >= 0.75 && this.globe.etat.auto) this.signaler("virus");
      this.zVirus = p.z;
    }
    if (this.personnes) {
      const o = this.cfg.population, p = projeter(o.lon, o.lat, rp);
      // debout sur leur point ; elles s'effacent en passant derrière la Terre, comme le volcan
      const op = borne((p.z - 0.3) / 0.2, 0, 1), x = Math.round((g.cx + g.r * p.x) * 10) / 10, y = Math.round((g.cy - g.r * p.y) * 10) / 10;
      this.personnes.setAttribute("transform", `translate(${x} ${y})`);
      this.personnes.style.opacity = op.toFixed(2);
      this.personnes.style.visibility = op > 0 ? "visible" : "hidden";
      this.poserNom(this.nomPersonnes, x + 34, y - 20);
      if (this.zPersonnes != null && this.zPersonnes < 0.75 && p.z >= 0.75 && this.globe.etat.auto) this.signaler("personnes");
      this.zPersonnes = p.z;
    }
    if (this.epi) {
      const o = this.cfg.nourrir, p = projeter(o.lon, o.lat, rp);
      // debout sur son point ; il s'efface en passant derrière la Terre, comme le volcan
      const op = borne((p.z - 0.3) / 0.2, 0, 1), x = Math.round((g.cx + g.r * p.x) * 10) / 10, y = Math.round((g.cy - g.r * p.y) * 10) / 10;
      this.epi.setAttribute("transform", `translate(${x} ${y})`);
      this.epi.style.opacity = op.toFixed(2);
      this.epi.style.visibility = op > 0 ? "visible" : "hidden";
      this.poserNom(this.nomEpi, x + 22, y - 30);
      if (this.zEpi != null && this.zEpi < 0.75 && p.z >= 0.75 && this.globe.etat.auto) this.signaler("epi");
      this.zEpi = p.z;
    }
    if (this.robinet) {
      const o = this.cfg.eau, p = projeter(o.lon, o.lat, rp);
      // debout sur son point ; il s'efface en passant derrière la Terre, comme le volcan
      const op = borne((p.z - 0.3) / 0.2, 0, 1), x = Math.round((g.cx + g.r * p.x) * 10) / 10, y = Math.round((g.cy - g.r * p.y) * 10) / 10;
      this.robinet.setAttribute("transform", `translate(${x} ${y})`);
      this.robinet.style.opacity = op.toFixed(2);
      this.robinet.style.visibility = op > 0 ? "visible" : "hidden";
      this.poserNom(this.nomRobinet, x + 24, y - 28);
      if (this.zRobinet != null && this.zRobinet < 0.75 && p.z >= 0.75 && this.globe.etat.auto) this.signaler("robinet");
      this.zRobinet = p.z;
    }
    if (this.rocher) {
      const o = this.cfg.ressources, p = projeter(o.lon, o.lat, rp);
      // debout sur son point ; il s'efface en passant derrière la Terre, comme le volcan
      const op = borne((p.z - 0.3) / 0.2, 0, 1), x = Math.round((g.cx + g.r * p.x) * 10) / 10, y = Math.round((g.cy - g.r * p.y) * 10) / 10;
      this.rocher.setAttribute("transform", `translate(${x} ${y})`);
      this.rocher.style.opacity = op.toFixed(2);
      this.rocher.style.visibility = op > 0 ? "visible" : "hidden";
      this.poserNom(this.nomRocher, x + 24, y - 24);
      if (this.zRocher != null && this.zRocher < 0.75 && p.z >= 0.75 && this.globe.etat.auto) this.signaler("rocher");
      this.zRocher = p.z;
    }
    if (this.pylone) {
      const o = this.cfg.energie, p = projeter(o.lon, o.lat, rp);
      // debout sur son point ; il s'efface en passant derrière la Terre, comme le volcan
      const op = borne((p.z - 0.3) / 0.2, 0, 1), x = Math.round((g.cx + g.r * p.x) * 10) / 10, y = Math.round((g.cy - g.r * p.y) * 10) / 10;
      this.pylone.setAttribute("transform", `translate(${x} ${y})`);
      this.pylone.style.opacity = op.toFixed(2);
      this.pylone.style.visibility = op > 0 ? "visible" : "hidden";
      this.poserNom(this.nomPylone, x + 24, y - 24);
      if (this.zPylone != null && this.zPylone < 0.75 && p.z >= 0.75 && this.globe.etat.auto) this.signaler("pylone");
      this.zPylone = p.z;
    }
    if (this.usine) {
      const o = this.cfg.pollutions, p = projeter(o.lon, o.lat, rp);
      // debout sur son point ; elle s'efface en passant derrière la Terre, comme le volcan
      const op = borne((p.z - 0.3) / 0.2, 0, 1), x = Math.round((g.cx + g.r * p.x) * 10) / 10, y = Math.round((g.cy - g.r * p.y) * 10) / 10;
      this.usine.setAttribute("transform", `translate(${x} ${y})`);
      this.usine.style.opacity = op.toFixed(2);
      this.usine.style.visibility = op > 0 ? "visible" : "hidden";
      this.poserNom(this.nomUsine, x + 34, y - 24);
      if (this.zUsine != null && this.zUsine < 0.75 && p.z >= 0.75 && this.globe.etat.auto) this.signaler("usine");
      this.zUsine = p.z;
    }
    if (this.glacon) {
      const o = this.cfg.rechauffement, p = projeter(o.lon, o.lat, rp);
      // posé sur son point ; il s'efface en passant derrière la Terre, comme le volcan
      const op = borne((p.z - 0.3) / 0.2, 0, 1), x = Math.round((g.cx + g.r * p.x) * 10) / 10, y = Math.round((g.cy - g.r * p.y) * 10) / 10;
      this.glacon.setAttribute("transform", `translate(${x} ${y})`);
      this.glacon.style.opacity = op.toFixed(2);
      this.glacon.style.visibility = op > 0 ? "visible" : "hidden";
      this.poserNom(this.nomGlacon, x + 32, y - 18);
      if (this.zGlacon != null && this.zGlacon < 0.75 && p.z >= 0.75 && this.globe.etat.auto) this.signaler("glacon");
      this.zGlacon = p.z;
    }
    if (this.cite) {
      const o = this.cfg.empreinte, p = projeter(o.lon, o.lat, rp);
      // debout sur son point ; elle s'efface en passant derrière la Terre, comme le volcan
      const op = borne((p.z - 0.3) / 0.2, 0, 1), x = Math.round((g.cx + g.r * p.x) * 10) / 10, y = Math.round((g.cy - g.r * p.y) * 10) / 10;
      this.cite.setAttribute("transform", `translate(${x} ${y})`);
      this.cite.style.opacity = op.toFixed(2);
      this.cite.style.visibility = op > 0 ? "visible" : "hidden";
      this.poserNom(this.nomCite, x + 36, y - 28);
      if (this.zCite != null && this.zCite < 0.75 && p.z >= 0.75 && this.globe.etat.auto) this.signaler("cite");
      this.zCite = p.z;
    }
    if (this.volcan) {
      const v = this.cfg.volcan, p = projeter(v.lon, v.lat, rp);
      // debout sur son point ; il s'efface en passant derrière la Terre (plus tôt que les étiquettes : debout, il
      // dépasserait du globe près du bord)
      const op = borne((p.z - 0.3) / 0.2, 0, 1), x = Math.round((g.cx + g.r * p.x) * 10) / 10, y = Math.round((g.cy - g.r * p.y) * 10) / 10;
      this.volcan.setAttribute("transform", `translate(${x} ${y})`);
      this.volcan.style.opacity = op.toFixed(2);
      this.volcan.style.visibility = op > 0 ? "visible" : "hidden";
      this.poserNom(this.nomVolcan, x + 32, y - 20);
      // il revient de face pendant que la Terre tourne seule : il se signale
      if (this.zVolcan != null && this.zVolcan < 0.75 && p.z >= 0.75 && this.globe.etat.auto) this.signaler();
      this.zVolcan = p.z;
      if (this.plaques && this.plaquesVues() && cle !== this.clePlaques) {
        this.clePlaques = cle;
        this.disque.setAttribute("cx", g.cx); this.disque.setAttribute("cy", g.cy); this.disque.setAttribute("r", g.r);
        this.pPlaques.setAttribute("d", this.plaques.map((pts) => traceLigne(pts, rp, g)).join(""));
      }
    }
    if (this.enjeux) this.enjeux.maj(rp, g, cle);
    // un dessin survolé que la Terre emporte derrière elle n'est plus survolé : sans ça, le navigateur ne disait pas que
    // la souris l'avait quitté et son nom restait affiché, posé sur la face cachée, par-dessus un autre dessin
    // (vu par l'auteur le 04/12/2026 : « Les forêts » au-dessus de l'oiseau d'Australie)
    for (const quoi of DESSINS_GLOBE) {
      if (this[quoi] && this[quoi].style.visibility === "hidden" && this.couche.classList.contains("survol-" + quoi)) this.etat(quoi, false);
    }
  }

  // les courants de face : un tracé par couleur, chaque courant fini par sa pointe
  majTracesCourants(rp, g) {
    this.disqueMer.setAttribute("cx", g.cx); this.disqueMer.setAttribute("cy", g.cy); this.disqueMer.setAttribute("r", g.r);
    const d = ["", ""];
    for (const l of this.lignesCourants) d[l.chaud] += traceLigne(l.pts, rp, g) + pointe(l.pts, rp, g);
    this.pCourants.forEach((e, i) => e.setAttribute("d", d[i]));
  }

  // les bandes de climat : les terres de la carte (0,5 degré), en carreaux de face seulement, par groupe (climats.json :
  // une suite « groupe, longueur » par ligne de la carte) ; les terres du globe coupent ce qui déborde sur la mer
  majBandes(rp, g) {
    // toujours à 0,5 degré, même quand le globe tourne (terre-enjeux.js, traceCases)
    const d = traceCases(this.climats, rp, g, ZONES.length, PAS_BANDES);
    this.pZones.forEach((e, i) => e.setAttribute("d", d[i]));
  }

  // l'air suit le globe : la lueur jusqu'au bout du halo (r + 24), le contour et l'anneau qui attrape la souris au milieu
  // (styles.css : 22 de large, de r + 1 à r + 23 ; globe.js ne prend plus rien au-delà de r + 24)
  majAir(g) {
    this.gAir = { cx: g.cx, cy: g.cy, r: g.r };
    const R = g.r + 24;
    for (const [c, r] of [[this.airEclat, R], [this.airContour, g.r + 12], [this.airPrise, g.r + 12]]) {
      c.setAttribute("cx", g.cx.toFixed(1)); c.setAttribute("cy", g.cy.toFixed(1)); c.setAttribute("r", r.toFixed(1));
    }
    const d = this.airDegrade, st = d.children;
    d.setAttribute("cx", g.cx.toFixed(1)); d.setAttribute("cy", g.cy.toFixed(1)); d.setAttribute("r", R.toFixed(1));
    // rien sur le globe lui-même (la lueur est posée devant lui) : transparente jusqu'à son bord
    st[0].setAttribute("offset", ((g.r - .5) / R).toFixed(4));
    st[1].setAttribute("offset", (g.r / R).toFixed(4));
    st[2].setAttribute("offset", ((g.r + 10) / R).toFixed(4));
  }

  // l'orbite (une ellipse vue un peu de biais autour de la Terre) et la Lune, à l'échelle du globe
  majCiel(g) {
    if (!this.gLune) return;
    const [rx0, ry0, angle] = this.cfg.ciel.orbite, k = g.r / this.g0.r, rx = rx0 * k, ry = ry0 * k;
    for (const e of [this.orbite, this.orbiteDevant]) {
      e.setAttribute("cx", g.cx); e.setAttribute("cy", g.cy); e.setAttribute("rx", rx); e.setAttribute("ry", ry);
      e.setAttribute("transform", `rotate(${angle} ${g.cx} ${g.cy})`);
    }
    // (la découpe se fait dans le repère de l'ellipse, déjà tourné : la moitié du bas est celle de devant)
    const d = this.devantRect;
    d.setAttribute("x", g.cx - rx - 10); d.setAttribute("y", g.cy); d.setAttribute("width", 2 * rx + 20); d.setAttribute("height", ry + 10);
    // la Lune posée sur la moitié de derrière, en haut à droite
    const t = this.cfg.ciel.lune * D, a = angle * D, ex = rx * Math.cos(t), ey = ry * Math.sin(t);
    const lu = { x: g.cx + ex * Math.cos(a) - ey * Math.sin(a), y: g.cy + ex * Math.sin(a) + ey * Math.cos(a), r: g.r * TAILLE_LUNE };
    this.luneVue = lu;
    const [astre, nuit, contour, prise] = this.lune;
    for (const [c, r] of [[astre, lu.r], [nuit, lu.r], [contour, lu.r + 6], [prise, Math.max(lu.r + 18, 34)], [this.luneClip, lu.r]]) {
      c.setAttribute("cx", lu.x.toFixed(1)); c.setAttribute("cy", lu.y.toFixed(1)); c.setAttribute("r", r.toFixed(1));
    }
    const so = this.soleil, dx = so.x - lu.x, dy = so.y - lu.y, n = Math.hypot(dx, dy) || 1, dec = lu.r * 0.62;
    this.nuitTrou.setAttribute("cx", (lu.x + dx / n * dec).toFixed(1));
    this.nuitTrou.setAttribute("cy", (lu.y + dy / n * dec).toFixed(1));
    this.nuitTrou.setAttribute("r", (lu.r * 1.08).toFixed(1));
  }

  // le contour jaune d'un dessin posé sur la Terre (le volcan, le thermomètre, la baleine, les cycles, la motte, le cyclone, l'oiseau, l'arbre, l'abeille, la forêt, le virus, les personnes, l'épi, le robinet, le rocher, le pylône, l'usine, le glaçon, la ville) passe une fois (pas quand l'ordinateur
  // demande moins d'animations)
  signaler(quoi = "volcan") {
    const e = this[quoi];
    if (calme() || !e) return;
    const d = e.querySelector(".dessin");
    e.classList.remove("signale");
    void d.getBoundingClientRect();                   // pour que l'animation reparte du début
    e.classList.add("signale");
    this.finSignal = this.finSignal || {};
    clearTimeout(this.finSignal[quoi]);
    this.finSignal[quoi] = setTimeout(() => e.classList.remove("signale"), 1700);
  }

  detruire() {
    clearTimeout(this.signalDepart);
    clearTimeout(this.signalDepartT);
    clearTimeout(this.signalDepartB);
    clearTimeout(this.signalDepartC);
    clearTimeout(this.signalDepartS);
    clearTimeout(this.signalDepartR);
    clearTimeout(this.signalDepartW);
    clearTimeout(this.signalDepartE);
    clearTimeout(this.signalDepartA);
    clearTimeout(this.signalDepartF);
    clearTimeout(this.signalDepartV);
    clearTimeout(this.signalDepartP);
    clearTimeout(this.signalDepartN);
    clearTimeout(this.signalDepartD);
    clearTimeout(this.signalDepartRs);
    clearTimeout(this.signalDepartEn);
    clearTimeout(this.signalDepartPl);
    clearTimeout(this.signalDepartGl);
    clearTimeout(this.signalDepartCt);
    for (const t of Object.values(this.finSignal || {})) clearTimeout(t);
  }
}
