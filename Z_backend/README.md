# Z · API Express et MongoDB

## Démarrage sous PowerShell

Installer Node 24 et démarrer Docker Desktop. Dans un premier terminal depuis la racine du projet, lancer

```powershell
Set-Location Z_backend
docker compose up -d
Set-Location server
npm.cmd ci
if (!(Test-Path .env)) {
  node -e "const fs=require('fs'); const key=require('crypto').randomBytes(32).toString('hex'); fs.writeFileSync('.env', fs.readFileSync('.env.example','utf8').replace('JWT_SECRET=', 'JWT_SECRET='+key), {flag:'wx'})"
}
npm.cmd run dev
```

La commande crée un fichier .env avec une clé aléatoire au premier démarrage. Si le fichier existe déjà, vérifier que JWT_SECRET est renseigné. Ne jamais publier ce fichier. Le serveur crée les index MongoDB au démarrage. Vérifier http://127.0.0.1:5000/health.

Dans un deuxième terminal depuis la racine du projet, lancer

```powershell
Set-Location Z_frontend
npm.cmd ci
npm.cmd run dev -- --host 127.0.0.1
```

Ouvrir http://127.0.0.1:5173 et choisir **Créer un compte**. Après la première installation, on peut omettre les deux commandes npm ci.

## Premier administrateur

Dans Z_backend/server, utiliser un nouveau pseudo et une adresse disponible. Choisir un mot de passe d’au moins 12 caractères.

```powershell
$env:ADMIN_USERNAME = Read-Host "Pseudo"
$env:ADMIN_EMAIL = Read-Host "Adresse e-mail"
$env:ADMIN_PASSWORD = [Net.NetworkCredential]::new('', (Read-Host "Mot de passe" -AsSecureString)).Password
try { npm.cmd run admin:create }
finally { Remove-Item Env:ADMIN_PASSWORD, Env:ADMIN_USERNAME, Env:ADMIN_EMAIL }
```

L’inscription publique crée toujours un compte USER. Un administrateur peut supprimer les contenus d’autrui. Seul l’auteur peut les modifier.

## Parcours du code

Commencer par `server/src/server.js`. Express associe chaque chemin à un routeur. Le middleware requireUser vérifie le JWT et charge le compte. La route lit ou modifie les données avec les modèles de `models/index.js`. Les erreurs passent par `http.js`.

Toutes les routes ci-dessous commencent par /api. Envoyer le jeton reçu à la connexion dans `Authorization: Bearer <token>`. Il expire au bout de 24 heures. Les listes acceptent `?page=1&limit=25` avec un maximum de 100 éléments par page.

| Fichier | Routes principales |
| --- | --- |
| auth.js | POST /auth/register avec username, email, password et name facultatif. POST /auth/login avec username et password. GET /auth/me |
| users.js | GET /users, GET /users/:username, PUT /users/me, PUT /users/me/vacation-mode avec vacationMode booléen |
| users.js | GET /users/:username/followers ou /following, POST et DELETE /users/:username/follow |
| tweets.js | GET /tweets, /tweets/feed, /tweets?hashtag=Campus, /users/:username/tweets. POST /tweets. GET, PUT et DELETE /tweets/:id |
| tweets.js | POST et DELETE /tweets/:id/likes, /retweets ou /bookmarks |
| tweets.js | GET /comments, GET et POST /tweets/:id/comments, PUT et DELETE /comments/:id |
| notifications.js | GET /notifications, PUT /notifications/:id/read et /notifications/read-all |
| users.js | GET /admin/users, PUT /admin/users/:id/role et DELETE /admin/users/:id |
| spotify.js | GET /spotify/auth-url, POST /spotify/callback, GET /spotify/tracks et DELETE /spotify/connection |

Les tweets et commentaires utilisent le champ content (1 à 280 caractères). Le profil accepte bio (160 caractères maximum). Pour joindre une image, utiliser multipart/form-data avec le champ image (JPEG, PNG ou WebP, 5 Mo maximum). Le serveur réencode les images en WebP et les enregistre dans la collection MongoDB photos. Elles restent accessibles publiquement par leur URL. Les anciens fichiers de server/uploads sont encore servis en local.

Socket.IO utilise le JWT dans auth.token. Seul le destinataire reçoit notification:new. En mode vacances, la notification reste en base sans signal ni badge.

## Spotify facultatif

Créer une application Spotify et configurer dans .env SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET et SPOTIFY_REDIRECT_URI. Déclarer la même adresse de retour dans Spotify, par exemple http://127.0.0.1:5173/spotify/callback. Pour SPOTIFY_KEY, générer une seconde clé avec `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` et la conserver. Elle sert au chiffrement AES-256-GCM des jetons Spotify. Redémarrer Express puis connecter le compte depuis Paramètres. Le sélecteur affiche les titres enregistrés. Sans configuration, les publications sans musique restent disponibles.

## Tests et configuration

Depuis Z_backend/server, lancer `npm.cmd test` avec MongoDB local démarré. Le test utilise une base temporaire z_test_… puis la supprime. Le [guide React](../Z_frontend/README.md) décrit le test Chrome.

Par défaut, Express écoute sur 127.0.0.1. Configurer HOST, PORT, CLIENT_URL et MONGODB_URI selon l’hébergement. Pour Atlas, conserver le nom de base student_social_network dans l’URI. Les suppressions en cascade de deletion.js se font en plusieurs opérations sur le MongoDB local, sans transaction.
