# DECATHLON SMART TWIN — Nuit de l'Info 2026

Une boutique Decathlon qui s'adapte à **votre corps** (jumeau numérique 3D), à **votre niveau**
(débutant / expert) et à **vos besoins d'accès** (lecture épurée, contraste, synthèse vocale…).

- **Site en ligne :** _à compléter après déploiement_ (ex. `https://<projet>.vercel.app`)
- **Code source :** https://github.com/Ahmed-Akremi/nuit-Decathlon

---

## Lancer le projet

Prérequis : Node.js 20 ou plus.

```bash
npm install
npm run dev        # http://localhost:4173
npm run build      # version de production dans dist/
npm run preview    # sert dist/ en local
```

Le site est 100 % statique (Vite + React) : `dist/` peut être hébergé tel quel
(Vercel, Netlify, GitHub Pages…). Les routes utilisent le hash (`/#/product?id=…`),
donc aucune règle de réécriture n'est nécessaire.

### Pages à tester en priorité

| Page | URL | Ce qu'elle montre |
| --- | --- | --- |
| Chaussettes (produit simple) | `/#/product?id=run-socks-ankle` | Niveau 1, 2, 3, 4 |
| Vélo gravel (produit technique) | `/#/product?id=gravel-gr520` | Niveau 1, 2, 3, 4 |
| Essayage virtuel | `/#/try-on` | Jumeau 3D réaliste habillé, vues, tailles |
| Accueil → FIT PREVIEW | `/` | Homme / femme, tenue et couleurs en direct |
| Bike Fit | `/#/bike-fit` | Vélo 3D qui s'ajuste à la morphologie |

Le bouton rond **♿ en bas à gauche** ouvre les options d'accessibilité sur toutes les pages.

---

## Niveaux de réalisation

### Niveau 1 — Interface à géométrie variable
La page produit (`src/pages/ProductDetail.jsx`) choisit sa mise en page selon la
complexité du produit (`complexity: 'simple' | 'technical'` dans `src/productDetails.js`) :

- **Chaussettes (simple)** : page courte orientée décision — choix du **lot** (1, 3 ou 5 paires,
  prix par paire, économie affichée), taille déduite de la pointure, **résistance** (300 lavages,
  jauge d'abrasion), un seul bouton d'achat.
- **Vélo gravel (technique)** : vélo en **3D**, **géométrie** complète par taille, **composants**,
  stock en ligne / magasin et **réservation d'un créneau atelier** (montage, tubeless, révision)
  dans les magasins proches.

### Niveau 2 — Créativité UX & écosystème sportif
- **Guide des tailles intelligent** : pointure → taille de chaussettes (avec alerte « haut de la
  plage ») ; taille + entrejambe du jumeau → taille de cadre, avec vérification de l'enjambement
  et un indice de confiance.
- **Accessoires contextuels** avec la raison de chaque suggestion.
- **Seconde Vie / réparabilité** : indice de réparabilité, pièces détachées, reprise, et lien
  vers la version reconditionnée du vélo.
- **Mise en situation terrain** : gravier, route, boue, bikepacking — texte, pression des pneus
  et ambiance de la scène 3D changent.
- **Jumeau numérique 3D réaliste** (homme et femme) qui porte les vêtements du catalogue.

### Niveau 3 — Accessibilité augmentée & inclusivité
- Panneau d'accessibilité global (`src/components/AccessibilityPanel.jsx`), mémorisé entre les visites :
  - **Lecture épurée / anti-surcharge cognitive** : une colonne, sans décorations, badges ni suggestions ;
  - **Contraste élevé** ;
  - **Texte facile à lire** (espacements adaptés à la dyslexie) ;
  - **Taille du texte** de 90 % à 140 % ;
  - **Arrêt des animations**, y compris la rotation des scènes 3D (respecte aussi `prefers-reduced-motion`) ;
  - **Synthèse vocale** de la page et du produit (Web Speech API).
- Fondamentaux : lien d'évitement « Aller au contenu », navigation clavier complète, focus
  visible, `role="radiogroup"` / `aria-pressed` / `aria-live`, tableau de géométrie avec
  `caption` et en-têtes `scope`, textes alternatifs.

### Niveau 4 — Personnalisation & IA contextuelle
- **Contenu adapté au niveau** : bouton *Simple / Expert*. En mode simple, bénéfices vulgarisés
  (« un seul levier de vitesses ») ; en mode expert, fiche technique (« 40T narrow-wide,
  cassette 11-42 »), tableau de géométrie complet.
- **Tri intelligent des avis** (`rankReviews`, `summariseReviews`) : chaque avis est analysé
  (thèmes : confort, durabilité, taille, performance, atelier, prix ; tonalité positive ou
  négative), puis classé pour le visiteur (même niveau, même pratique, utilité, fraîcheur).
  Chaque avis indique **pourquoi** il est affiché, et un résumé « Les clients aiment / À surveiller »
  est généré.
- Ce moteur tourne **dans le navigateur**, sans clé d'API : aucune donnée personnelle ne sort de
  l'appareil, et la démo fonctionne même hors ligne. Il peut être remplacé par un appel à un LLM
  (même entrée : avis + profil, même sortie : thèmes, tonalité, résumé).

---

## Choix techniques

- **Vite 8 + React 19**, pages chargées à la demande, état global dans `src/store.jsx`
  (persisté dans `localStorage` : jumeau, panier, préférences d'accessibilité).
- **three.js** pour les scènes 3D (jumeau, vélo, orbe du styliste).
- **Jumeaux 3D réalistes** : générés à partir du maillage de base **MakeHuman (licence CC0)** par
  `scripts/build-twins.cjs`, sans Blender. Le script applique les morphologies homme / femme
  athlétiques, puis découpe dans la surface du corps chaque vêtement ajusté (t-shirt, veste, short,
  legging, chaussures avec semelle, robe), les cheveux, les yeux et les cils. Chaque vêtement est
  un maillage séparé : on peut l'afficher, le masquer ou le recolorer en temps réel.
  Sources dans `scripts/makehuman-data/`, régénération avec `node scripts/build-twins.cjs`.
- Identité visuelle : logo officiel Decathlon et bleu de marque `#3643BA`.

## Usage de l'IA

- Développement assisté par **Claude Code** (Anthropic) : intégration, génération des modèles
  3D par script, page produit adaptative, accessibilité, fusion du travail de l'équipe.
- Dans le produit : moteur local d'analyse et de classement des avis et adaptation du contenu au
  niveau de l'utilisateur (voir Niveau 4).

## Difficultés rencontrées

- **Un humain 3D réaliste sans modèle payant** : les modèles d'exemple ne convenaient pas (armure,
  costume, style cartoon) et les meilleurs scans exigent un compte. Nous avons donc généré nos
  propres corps à partir de MakeHuman (CC0), avec des vêtements découpés dans la surface du corps
  pour qu'ils restent changeables.
- **Ajustement des vêtements** : chaque zone du corps (torse, bras, cuisses…) est classée par des
  capsules autour des articulations, puis le tissu est décalé le long des normales. Les bords
  restent un peu crénelés, car ils suivent la grille du maillage.
- **Travail en équipe** : fusion de deux branches qui modifiaient les mêmes scènes 3D ;
  `node_modules` n'est plus versionné.

## Crédits

- Maillage humain : MakeHuman community, CC0 — https://github.com/makehumancommunity/makehuman
- Icônes : Lucide (ISC). Polices : Manrope, Space Grotesk (OFL).
- Décathlon est une marque de Decathlon SE ; projet réalisé dans le cadre du défi Nuit de l'Info.
