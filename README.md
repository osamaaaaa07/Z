# Z · Réseau social étudiant

Z est une application web pour ordinateur et mobile. Les étudiants peuvent publier des messages de 280 caractères avec une photo, suivre des profils, commenter, republier et enregistrer des publications. Les mentions et les interactions déclenchent des notifications en temps réel.

| Objectif | Prérequis | Résultat |
| --- | --- | --- |
| [Développer en local](#développement-local) | Node.js 24, npm et Docker Desktop | [Site local](http://127.0.0.1:5173) |
| [Partager une démo](#démo-publique-temporaire) | Docker Desktop et une connexion Internet | Lien HTTPS temporaire |
| [Lancer les tests](#tests) | Environnement local et Google Chrome | Vérification de l’API et des interactions entre deux comptes |

Les commandes PowerShell se lancent depuis la racine du dépôt. Démarrer Docker Desktop avant de commencer.

## Développement local

### 1. Installer les dépendances

```powershell
npm.cmd --prefix Z_backend/server ci
npm.cmd --prefix Z_frontend ci
```

### 2. Lancer MongoDB et l’API

Dans un premier terminal, utiliser la base locale et générer une clé de session pour le développement. Ces variables s’appliquent au terminal courant et laissent le fichier `.env` intact, même s’il pointe vers Atlas.

```powershell
docker compose -f Z_backend/compose.yaml up -d --wait
$env:MONGODB_URI = 'mongodb://127.0.0.1:27017/student_social_network'
$env:JWT_SECRET = node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
npm.cmd --prefix Z_backend/server run dev
```

Vérifier que [l’API](http://127.0.0.1:5000/health) renvoie `{"status":"ok","database":"connected"}`.

Générer une nouvelle clé invalide les sessions précédentes. Pour réutiliser la même clé, la définir dans `Z_backend/server/.env` en suivant le [guide du serveur](Z_backend/README.md) et le [modèle de configuration](Z_backend/server/.env.example). Relancer ensuite l’API dans un nouveau terminal en omettant la ligne `$env:JWT_SECRET`. Garder les secrets hors de Git.

### 3. Ouvrir le site

Dans un deuxième terminal, lancer Vite.

```powershell
npm.cmd --prefix Z_frontend run dev -- --host 127.0.0.1
```

Ouvrir [Créer un compte](http://127.0.0.1:5173/#/inscription). Pour vérifier les notifications, créer un second compte dans une fenêtre privée. Depuis le premier compte, publier un message qui mentionne le `@pseudo` du second. Une pastille apparaît dans la seconde fenêtre si le mode vacances est désactivé.

Pour arrêter le développement, utiliser `Ctrl+C` dans chaque terminal, puis `docker compose -f Z_backend/compose.yaml down`.

## Déployer sur Vercel

Importer le dépôt dans Vercel en gardant la racine du projet sur `.`. Le fichier [vercel.json](vercel.json) sélectionne le runtime Container et le port `8080`. Vercel construit le [Dockerfile](Dockerfile) qui sert React, Express, les photos et Socket.IO sur le même domaine. Le [runtime Container de Vercel](https://vercel.com/docs/functions/runtimes/container) est en bêta.

Avant le premier déploiement, configurer ces variables dans les paramètres du projet pour chaque environnement utilisé.

| Variable | Valeur |
| --- | --- |
| `MONGODB_URI` | URI MongoDB Atlas avec le nom de la base. Autoriser les connexions du déploiement dans Atlas et donner au compte le rôle `readWrite` sur cette base. Les notifications utilisent les change streams MongoDB pour atteindre les clients connectés à chaque instance. |
| `JWT_SECRET` | Secret stable et privé. Générer sa valeur avec `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. |
| `CLIENT_URL` | Facultatif si les variables système Vercel sont activées. Pour un domaine personnalisé, définir la liste des origines HTTPS autorisées, séparées par des virgules et sans barre finale. |

Pour Spotify, ajouter les variables du [modèle du serveur](Z_backend/server/.env.example) et enregistrer `https://<domaine>/spotify/callback` dans Spotify. Utiliser une base et un secret distincts pour les déploiements de prévisualisation.

Après le déploiement, exécuter la commande suivante avec le domaine public du projet. Elle vérifie la connexion à MongoDB, les fichiers compilés, le retour Spotify et le refus des requêtes anonymes sur une route protégée.

```powershell
node scripts/check-deployment.mjs https://<domaine>
```

Ouvrir ensuite `/#/inscription` et vérifier une mention entre deux comptes. Pour les photos, viser 4 Mo au maximum afin de laisser de la place aux champs du formulaire sous la [limite de requête Vercel](https://vercel.com/docs/functions/limitations).

## Démo publique temporaire

Le fichier [compose.demo.yaml](compose.demo.yaml) lance le site, une base MongoDB isolée et un [tunnel Cloudflare](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/). Docker compile l’application sans utiliser le fichier `.env` local. Les comptes et les photos de développement ou d’Atlas restent séparés de la démo. Spotify y est désactivé.

**Toute personne disposant du lien peut s’inscrire.** Utiliser des données fictives. Garder le PC allumé, Docker en marche et la connexion Internet active pendant la démo.

```powershell
docker compose -f compose.demo.yaml up -d --build --wait
```

### Retrouver et vérifier le lien

Si la démo tourne déjà, exécuter uniquement ce bloc. Il affiche la dernière adresse attribuée au tunnel et vérifie la connexion à MongoDB.

```powershell
$url = docker compose -f compose.demo.yaml logs --no-color tunnel |
  Select-String 'https://[a-z0-9-]+\.trycloudflare\.com' |
  Select-Object -Last 1 |
  ForEach-Object { $_.Matches[0].Value }
if ($url) {
  Write-Output $url
  Invoke-RestMethod "$url/health"
}
```

Partager l’adresse affichée lorsque `status` vaut `ok` et `database` vaut `connected`. Si le lien manque ou si le nom de domaine reste introuvable, vérifier les conteneurs avec `docker compose -f compose.demo.yaml ps`. La publication DNS peut prendre plusieurs minutes. Réessayer le bloc ci-dessus en laissant le tunnel actif, car son redémarrage change l’adresse.

### Fermer la démo

```powershell
docker compose -f compose.demo.yaml down
```

Cette commande ferme le lien et conserve les comptes, publications et photos dans le volume Docker `demo_data`. Au prochain démarrage, le serveur génère une nouvelle clé JWT et les utilisateurs doivent se reconnecter.

## Tests

Les tests nécessitent Google Chrome et les [dépendances des deux dossiers](#développement-local). Le test de l’API couvre les permissions, les publications, les images et les suppressions. Spotify est simulé. Le test du navigateur utilise la version compilée de React servie par Express.

```powershell
docker compose -f Z_backend/compose.yaml up -d --wait
npm.cmd --prefix Z_frontend run build
$previousNodeEnv = $env:NODE_ENV
try {
  $env:NODE_ENV = 'production'
  npm.cmd --prefix Z_backend/server test
  npm.cmd --prefix Z_frontend test
} finally {
  $env:NODE_ENV = $previousNodeEnv
}
```

Chaque suite démarre sa propre API et utilise une base temporaire `z_test_…` sur `127.0.0.1:27017`. La démo Cloudflare utilise une autre instance de MongoDB.

## Architecture et hébergement

- **[Interface](Z_frontend/README.md)** — React, Vite et Tailwind CSS. En développement, Vite relaie `/api`, `/uploads` et `/socket.io` vers Express.
- **[Serveur](Z_backend/README.md)** — Node.js, Express, MongoDB et Socket.IO. Le guide détaille les routes, la création du premier administrateur et la configuration facultative de Spotify.
- **[Image Docker](Dockerfile)** — En production, Express sert l’interface compilée et l’API sur un même port, par défaut `8080`. Les nouvelles photos sont converties en WebP et stockées dans MongoDB.

Le tunnel sert aux démonstrations. Pour un hébergement indépendant du PC, vérifier les quotas du compte avant de déployer, puis contrôler `/health`. Lors des essais, Railway a refusé la création de ressources supplémentaires et Render a demandé un moyen de paiement malgré le choix du plan gratuit.

| Plateforme | Configuration |
| --- | --- |
| [Railway](https://docs.railway.com/pricing/free-plan) | Déployer le Dockerfile, relier `MONGODB_URI` à la variable privée `MONGO_URL` du service MongoDB, définir `MONGODB_DB_NAME=student_social_network` et générer un `JWT_SECRET` dédié. Seul le service web doit avoir un domaine public. |
| [Render](render.yaml) | Le fichier cible la branche `deploy-free` et génère `JWT_SECRET`. Fournir `MONGODB_URI` comme secret et autoriser les [plages IP sortantes](https://render.com/docs/outbound-ip-addresses) du service dans Atlas. Les déploiements automatiques sont désactivés. |


-------------

PORT=5000   
MONGODB_URI=mongodb+srv://<UTILISATEUR>:<MOT_DE_PASSE>@<CLUSTER>.mongodb.net/z_campus?retryWrites=true&w=majority
JWT_SECRET=<CHAINE_ALEATOIRE_LONGUE>


  
