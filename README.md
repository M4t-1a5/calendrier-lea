# Calendrier de l'Avent de Léa

Un calendrier de l'Avent en 3D (Three.js + GSAP) : une maison enneigée avec 24 petites portes.
Le site entier tient dans `index.html` ; les photos vont dans `photos/`, les musiques dans `musique/`.

## Les différents sites

| Site | Adresse | À quoi il sert | Qui le voit |
|---|---|---|---|
| **Vraie page de Léa** | https://m4t-1a5.github.io/calendrier-lea/ | Le lien envoyé à Léa. Chaque case ne s'ouvre qu'à sa date, sans exception. | Léa (et toute personne qui a le lien) |
| **Page de test** | https://claude.ai/artifact/9XFGFNYBuWQ2P1Kx3mvNXS | Même code, en mode test : barre rose pour tout débloquer, simuler une date, refermer les cases. N'envoie rien au suivi. | Moi seul (privé sur claude.ai) |
| **Tableau de suivi** | https://m4t-1a5.github.io/calendrier-lea/suivi.html | Les cases ouvertes par Léa, quand, et l'historique. Mot de passe requis (pas dans le code). | Moi, avec le mot de passe |
| **Test en local** | `python3 -m http.server 5500` puis http://localhost:5500 | Mode test, comme la page Claude. | Moi |
| **Notifications** | App **ntfy**, sujet indiqué dans `suivi.html` | Alerte quand Léa arrive, ouvre une case, finit une surprise. | Moi |
| **Base de données** | Supabase, projet « calendrier-lea » (organisation Inkarelle) | Stocke l'historique des ouvertures. | Moi |

### Adresses spéciales (à ajouter à la fin du lien de la vraie page)

| Ajout | Effet (sur l'appareil où on l'ouvre) |
|---|---|
| `#reset` | Referme toutes les cases. |
| `#moi` | Marque l'appareil comme le mien : rien n'est envoyé au suivi. (Ouvrir `suivi.html` fait pareil.) |
| `#pasmoi` | Retire cette marque, pour tester le suivi de bout en bout. |

## La maison et son décor

- Le Père Noël passe dans le ciel derrière la maison sur son traîneau, avec ses rennes (Rudolph devant, nez rouge),
  puis repart au loin et revient (un tour ≈ 1 minute). Si on le touche : « Ho ho ho ! », clochettes et looping.
- Décor : guirlandes de sapin à nœuds rouges, gros nœud sur le toit, sucres d'orge le long de l'allée,
  cadeaux devant la porte, boîte aux lettres du Père Noël (à toucher aussi), bonhomme de neige et grand sapin (à toucher).
- Musique d'ambiance : « Vive le vent » jouée par le site lui-même (pas de fichier mp3), avec clochettes de traîneau,
  basse et petits accords. Le bouton 🔊 la coupe.

## Ajouter une surprise

Dans `index.html`, tout en haut du script, l'objet `CALENDRIER.cases` :

```js
cases: {
  1: { titre: 'Jour <em>un</em>', photo: 'photos/jour1.jpg', legende: 'Nous deux ♥',
       message: "Je t'aime fort Léa,\nle calendrier de l'Avent commence aujourd'hui." },
  2: { titre: 'Jour deux', message: 'Ton message…', photo: 'photos/jour2.jpg', legende: '…' },
}
```

- `\n` fait un retour à la ligne dans le message.
- `photo` et `legende` sont facultatifs (sans photo, la lettre s'affiche seule).
- Mets la photo dans `photos/` avec le même nom (jpg conseillé, < 1 Mo).

## Tester

- En local : dans le Terminal, dans le dossier du projet, lance `python3 -m http.server 5500`, puis ouvre http://localhost:5500.
  (Ouvrir le fichier en double-clic ne marche pas : les modules et photos exigent un petit serveur.)
- Partout sauf sur le site github.io (en local, page Claude privée), le site est en **mode test** : une barre rose permet de tout débloquer, de simuler une date et de refermer toutes les cases.
- Sur le site github.io (la vraie page de Léa), aucune case ne s'ouvre avant sa date, sans exception.
- Chaque case s'ouvre à minuit le jour J (heure de l'appareil). Les cases ouvertes sont mémorisées dans le navigateur.

## Mettre en ligne

Chaque `git push` sur `main` met à jour le site GitHub Pages en une minute environ.

## Refermer les cases après un test

- Le mode test a sa propre mémoire, séparée de celle de la vraie page.
- Ajoute `#reset` à la fin de l'adresse pour refermer toutes les cases sur cet appareil.

## Case « vitre embuée + show » (exemple : jour 2)

```js
2: {
  type: 'buee',
  photo: 'photos/jour2-surprise.jpg',      // photo cachée sous la buée
  ecritDansLaBuee: 'Léa ♥',                 // texte tracé au doigt dans la buée
  consigne: "Essuie la vitre du bout du doigt 👆",
  apres: { titre: 'Oups… 😳', message: '…', bouton: 'Mets le son 🔊 et appuie ici' },
  fete: {                                    // facultatif : le show musical
    photo: 'photos/jour2-lea.jpg', musique: 'musique/jour2.mp3',
    bpm: 113.35, premierTemps: 0.082,        // tempo et position du 1er temps (pour la synchro)
    affiche: 'LÉA', sousTitre: 'World Tour 2026',
    mots: ['Gimme more', 'Queen 👑']          // mots qui surgissent tous les 4 temps
  }
}
```

## Case « téléphone + liste au Père Noël » (jour 7)

```js
7: { type: 'liste', titre: 'Ta liste pour le Père Noël' }
```

- Un téléphone apparaît avec « Ma liste au Père Noël ». Léa colle le lien de chaque chose qui lui fait envie
  (n'importe quel site, même un message copié avec le lien dedans), avec un petit mot facultatif (taille, couleur…).
- L'aperçu (nom, photo, prix) est lu automatiquement par la fonction Edge `navigateur`
  (`supabase/functions/navigateur/index.ts`). Si un site refuse d'être lu, le cadeau garde le nom du site,
  et Léa peut le renommer avec ✎. Le lien est toujours enregistré.
- Elle classe sa liste (glisser ⋮⋮ ou flèches ▲▼), puis « Envoyer au Père Noël 🎅 » → notification,
  et un **montage** s'affiche : toutes ses envies en collage, la n°1 en grand avec 👑. Le bouton ✨ montre le montage à tout moment.
- Chaque modification est enregistrée (table `listes_cadeaux`). Dans `suivi.html`, section « Sa liste de cadeaux » :
  le même montage classé, avec photos, prix, petits mots et liens cliquables pour choisir.
- Sur la page de test (Claude ou en local), rien n'est envoyé. Les aperçus utilisent de vrais liens en local,
  des exemples sur la page Claude (qui bloque Internet).

## Case « album photo ancien » (jour 8)

```js
8: { type: 'album', titre: 'Il était une fois…', sousTitre: 'un album pour Léa',
     dedicace: "…", fin: { titre: 'À suivre…', message: '…' },
     photos: [ { src: 'photos/jour8-01.jpg', w: 320, h: 240, date: '2018-11-02', lieu: 'Houilles' }, … ],
     video: { src: 'videos/jour8.mp4', w: 640, h: 480, date: '', lieu: '', apres: 1 } }   // facultatif
```

- Un vieux livre en cuir arrive, la couverture s'ouvre toute seule, puis on tourne les pages
  (flèches, clic sur la page, glisser du doigt ou touches ← →). Sur téléphone, une page à la fois.
- Sous chaque photo : la date seulement. En touchant une photo : grande photo, date + lieu, bouton « Télécharger »
  (sur iPhone, il ouvre le menu de partage → « Enregistrer l'image »).
- `date` : `'AAAA-MM-JJ'`, `'AAAA-MM'`, `'AAAA'` ou un texte libre ; `lieu` vide = rien d'affiché.
- Les photos sont enregistrées sans leurs métadonnées (pas de coordonnées GPS dans les fichiers publiés).
- Notifications : quand elle garde une photo, et quand elle arrive à la dernière page.

## Case « duel de Sudoku » (jour 9)

Léa fait un sudoku très facile (2 à 3 minutes) contre la montre, et doit battre **ton** temps, qu'elle ne découvre qu'à la fin.

1. **Avant le 9 décembre**, ouvre `suivi.html`, connecte-toi, puis bloc « 🧩 Duel de Sudoku » → **Lancer mon chrono**. C'est exactement la même grille et le même écran que Léa. À la fin, ton temps est enregistré automatiquement dans la base de suivi (protégé par le mot de passe du suivi).
2. Fais-le **une seule fois** et ne regarde pas la case 9 sur le vrai site avant : tu découvrirais la grille. « Refaire mon chrono » remplace l'ancien temps.
3. Le 9, Léa lit la règle, lance le chrono (3, 2, 1…), remplit la grille, puis découvre les deux temps avec un petit suspense. Le chrono continue de tourner si elle ferme la case. Tu reçois une notification au départ et à l'arrivée.

Réglages dans `CALENDRIER.cases[9]` : textes (`regles`, `victoire`, `defaite`…) et `tempsSecours` (ton temps en millisecondes, utilisé seulement si la base est injoignable).
La grille est dans `sudoku.js` (`GRILLES.duel`) : ne la change plus une fois ton temps enregistré.
Sur la page de test, la case 9 utilise une **grille d'entraînement** différente, pour que tu puisses essayer sans te dévoiler la vraie.

## Case « mot mystère » (jour 10)

Un pendu de Noël : Léa devine le mot lettre par lettre (clavier à l'écran ou clavier de l'ordinateur), avec un indice. À chaque erreur, le bonhomme de neige fond un peu (chapeau, écharpe, bras, nez, tête…). Gagné ou perdu, le mot se révèle puis ton message s'écrit sur une carte.
Réglages dans `CALENDRIER.cases[10]` : `mot` (les accents se devinent avec la lettre simple : E pour É), `indice`, `erreurs` (6 par défaut), `gagne`, `perdu`, `message`. Tu reçois une notification avec le résultat et le nombre d'erreurs.

## Case « notre constellation » (jour 11)

Un vrai ciel de nuit plein écran : Voie lactée, milliers d'étoiles qui scintillent, sapins et petit chalet éclairé à l'horizon, étoiles filantes. Léa relie au doigt 12 étoiles (celle qui scintille avec un cercle est la suivante) : elles dessinent un cœur, qui s'illumine et prend le nom « Cor Leae — le cœur de Léa », puis ton message apparaît. À la fin, une étoile filante passe : si elle la touche, elle fait un vœu (tu es notifié, sans savoir lequel).
Réglages dans `CALENDRIER.cases[11]` : `titre`, `indice`, `nom`, `sousNom`, `message`, `voeu`, `voeuFait`. Pendant la case, la maison 3D se met en pause et la musique se coupe (les petites notes restent).

## Case « Moche Match » (jour 12)

Une fausse appli de rencontre avec vos pires photos, chacune présentée comme un profil (nom inventé, distance, « Moche à … % », petite bio, centres d'intérêt). Léa glisse à droite pour garder, à gauche pour supprimer, vers le haut pour un coup de cœur (3 maximum), ou utilise les boutons ; ↺ annule le dernier choix. À la fin : écran « C'est un Match ! », ton message, puis le récapitulatif de ses choix.
Réglages dans `CALENDRIER.cases[12]` : `intro`, `coeurs`, `duo` (les deux photos dans les ronds, par numéro de profil), `matchTexte`, `message`, `profils`. Pour ajouter des photos, nomme-les `photos/jour12-21.jpg`, `jour12-22.jpg`… à la suite et ajoute une ligne par photo : `nom`, `bio` et `tags` sont facultatifs (sinon des textes par défaut sont utilisés). Tu reçois une notification, et la page de suivi affiche ses choix en vignettes.

## Suivi des ouvertures

- Sur la vraie page uniquement, chaque visite / ouverture de case / buée essuyée / show est enregistré
  dans le projet Supabase « calendrier-lea » (jour, type d'événement, heure, type d'appareil — rien d'autre)
  et une notification est envoyée via ntfy (sujet indiqué dans `suivi.html`).
- Tableau de bord : `suivi.html` (mot de passe requis, il n'est pas dans le code).
- Ouvrir `suivi.html` (ou la vraie page avec `#moi`) sur un appareil le marque comme le tien : tes visites ne comptent pas.
- Pour tout supprimer à la fin : Supabase → projet « calendrier-lea » → Project Settings → General → Delete project.
  Le calendrier continue de fonctionner sans (les envois échouent en silence).
