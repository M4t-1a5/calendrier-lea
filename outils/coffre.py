#!/usr/bin/env python3
"""Coffre du calendrier : chiffre le site pour que seule la personne qui a le mot de passe puisse le voir.

Le dossier « clair » (non publié) contient le vrai site : index.html, suivi.html, photos/, videos/, musique/, belle-ile/…
Le dépôt publié ne contient que :
  - l'écran de mot de passe (index.html et 404.html), le service worker (sw.js) et cle.json ;
  - les fichiers chiffrés dans c/ (AES-256-GCM), avec un sommaire chiffré c/m.bin ;
  - quelques fichiers sans rien de personnel, laissés en clair (sudoku.js, supabase/, belle-ile/data/, outils/).

Le mot de passe n'est écrit nulle part : on le donne par la variable d'environnement COFFRE_MDP ou on le tape.
La clé du site (32 octets aléatoires) est rangée dans cle.json, chiffrée par une clé tirée du mot de passe
(PBKDF2-SHA256, 600 000 tours). Changer de mot de passe ne demande donc pas de tout rechiffrer.

  python3 outils/coffre.py creer   CLAIR DEPOT   # première fois : nouvelle clé + cle.json, puis chiffre
  python3 outils/coffre.py fermer  CLAIR DEPOT   # rechiffre CLAIR dans DEPOT (après une modification)
  python3 outils/coffre.py ouvrir  DEPOT CLAIR   # retrouve le site en clair à partir du dépôt
"""
import sys, os, json, base64, hashlib, hmac, secrets, shutil, getpass, mimetypes
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
from cryptography.hazmat.primitives import hashes

ITER = 600_000
# chemins chiffrés (le reste du dossier clair est publié tel quel)
CHIFFRE = ('index.html', 'suivi.html', 'README.md', 'sudoku.js', 'photos/', 'videos/', 'musique/', 'belle-ile/index.html', 'belle-ile/media/')
IGNORE = ('.git/', '.gitignore')
PUBLIC_GENERE = ('index.html', '404.html', 'sw.js', 'cle.json', 'README.md', '.nojekyll', 'c/')
TYPES = {'.html': 'text/html; charset=utf-8', '.md': 'text/markdown; charset=utf-8', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
         '.png': 'image/png', '.webp': 'image/webp', '.mp4': 'video/mp4', '.mov': 'video/quicktime', '.mp3': 'audio/mpeg',
         '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml'}
OUTILS = os.path.dirname(os.path.abspath(__file__))

b64 = lambda b: base64.b64encode(b).decode()
unb64 = base64.b64decode

def mdp():
    m = os.environ.get('COFFRE_MDP')
    return m if m else getpass.getpass('Mot de passe du calendrier : ')

def kek(m, sel):
    return PBKDF2HMAC(hashes.SHA256(), 32, sel, ITER).derive(m.encode('utf-8'))

def cle_du_site(depot, m):
    c = json.load(open(os.path.join(depot, 'cle.json')))
    k = kek(m, unb64(c['sel']))
    for w in c['cles']:
        try: return AESGCM(k).decrypt(unb64(w['iv']), unb64(w['ct']), None)
        except Exception: pass
    sys.exit('Mauvais mot de passe.')

def chiffre(K, chemin, data):
    # IV déterministe (dépend du chemin et du contenu) : un fichier inchangé donne exactement le même fichier chiffré
    iv = hmac.new(K, b'iv|' + chemin.encode() + b'|' + hashlib.sha256(data).digest(), hashlib.sha256).digest()[:12]
    return iv + AESGCM(K).encrypt(iv, data, None)

def dechiffre(K, blob):
    return AESGCM(K).decrypt(blob[:12], blob[12:], None)

def ident(K, chemin):
    return hmac.new(K, b'id|' + chemin.encode(), hashlib.sha256).hexdigest()[:24]

def fichiers(racine):
    for d, _, fs in os.walk(racine):
        for f in fs:
            p = os.path.relpath(os.path.join(d, f), racine).replace(os.sep, '/')
            if not p.startswith(IGNORE): yield p

def fermer(clair, depot, K):
    # on vide le dépôt (sauf .git et cle.json) puis on le reconstruit
    for p in list(fichiers(depot)):
        if p != 'cle.json': os.remove(os.path.join(depot, p))
    for d, ds, _ in sorted(os.walk(depot), key=lambda x: -len(x[0])):
        if '.git' not in d.split(os.sep) and d != depot and not os.listdir(d): os.rmdir(d)
    os.makedirs(os.path.join(depot, 'c'), exist_ok=True)
    som = {}
    for p in sorted(fichiers(clair)):
        src = os.path.join(clair, p)
        if p.startswith(CHIFFRE):
            data = open(src, 'rb').read(); i = ident(K, p)
            open(os.path.join(depot, 'c', i + '.bin'), 'wb').write(chiffre(K, p, data))
            som[p] = {'id': i, 't': TYPES.get(os.path.splitext(p)[1].lower(), 'application/octet-stream')}
        else:
            if p in PUBLIC_GENERE: sys.exit(f'{p} : ce nom est réservé au coffre')
            os.makedirs(os.path.dirname(os.path.join(depot, p)) or depot, exist_ok=True); shutil.copy2(src, os.path.join(depot, p))
    som_b = json.dumps(som, ensure_ascii=False, separators=(',', ':')).encode()
    open(os.path.join(depot, 'c', 'm.bin'), 'wb').write(chiffre(K, '#sommaire', som_b))
    # parties publiques : écran de mot de passe, service worker, petit README sans rien de personnel
    porte = open(os.path.join(OUTILS, 'porte.html'), encoding='utf-8').read()
    for n in ('index.html', '404.html'): open(os.path.join(depot, n), 'w', encoding='utf-8').write(porte)
    shutil.copy2(os.path.join(OUTILS, 'sw.js'), os.path.join(depot, 'sw.js'))
    shutil.copy2(os.path.join(OUTILS, 'README-public.md'), os.path.join(depot, 'README.md'))
    open(os.path.join(depot, '.nojekyll'), 'w').close()
    print(f'{len(som)} fichiers chiffrés dans c/, {sum(1 for _ in fichiers(depot))} fichiers publiés au total')

def ouvrir(depot, clair, K):
    som = json.loads(dechiffre(K, open(os.path.join(depot, 'c', 'm.bin'), 'rb').read()))
    for p, it in som.items():
        dst = os.path.join(clair, p); os.makedirs(os.path.dirname(dst) or clair, exist_ok=True)
        open(dst, 'wb').write(dechiffre(K, open(os.path.join(depot, 'c', it['id'] + '.bin'), 'rb').read()))
    for p in fichiers(depot):
        if p.startswith('c/') or p in PUBLIC_GENERE: continue
        dst = os.path.join(clair, p); os.makedirs(os.path.dirname(dst) or clair, exist_ok=True); shutil.copy2(os.path.join(depot, p), dst)
    print(f'{len(som)} fichiers déchiffrés dans {clair}')

if __name__ == '__main__':
    if len(sys.argv) != 4 or sys.argv[1] not in ('creer', 'fermer', 'ouvrir'): sys.exit(__doc__)
    cmd, a, b = sys.argv[1:]
    if cmd == 'creer':
        m = mdp()
        if len(m) < 6: sys.exit('Mot de passe trop court (6 caractères minimum).')
        K = secrets.token_bytes(32); sel = secrets.token_bytes(16); iv = secrets.token_bytes(12)
        c = {'v': 1, 'iter': ITER, 'sel': b64(sel), 'cles': [{'iv': b64(iv), 'ct': b64(AESGCM(kek(m, sel)).encrypt(iv, K, None))}]}
        json.dump(c, open(os.path.join(b, 'cle.json'), 'w'), indent=1)
        fermer(a, b, K)
    elif cmd == 'fermer': fermer(a, b, cle_du_site(b, mdp()))
    else: ouvrir(a, b, cle_du_site(a, mdp()))
