# Calendrier de l'Avent de Léa

Un calendrier de l'Avent en 3D (Three.js + GSAP) : une maison enneigée avec 24 petites portes.
Le site entier tient dans `index.html` ; les photos vont dans `photos/`.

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

- En local : ouvre le dossier dans VS Code, installe l'extension **Live Server**, clic droit sur `index.html` → *Open with Live Server*.
  (Ouvrir le fichier en double-clic ne marche pas : les modules et photos exigent un petit serveur.)
- Ajoute `#preview` à la fin de l'adresse pour pouvoir ouvrir toutes les cases sans attendre la date.
- Chaque case s'ouvre à minuit le jour J (heure de l'appareil). Les cases ouvertes sont mémorisées dans le navigateur.

## Mettre en ligne

Chaque `git push` sur `main` met à jour le site GitHub Pages en une minute environ.

## Refermer les cases après un test

- Les cases ouvertes en mode `#preview` ne sont jamais mémorisées.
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
