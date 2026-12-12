# Calendrier de l'Avent

Site privé : tout son contenu (pages, photos, vidéos, musiques) est chiffré (AES-256-GCM) dans `c/`.
Il ne s'ouvre qu'avec le mot de passe, et le déchiffrement se fait sur l'appareil, dans le navigateur.

- `index.html` / `404.html` : l'écran de mot de passe.
- `sw.js` : déchiffre les fichiers à la volée une fois le mot de passe donné.
- `cle.json` : la clé du site, elle-même chiffrée par le mot de passe (PBKDF2-SHA256, 600 000 tours).
- `outils/coffre.py` : chiffrer / déchiffrer le site (le mot de passe n'est écrit nulle part).
