# Z · Déploiement web

## Démonstration temporaire avec Docker

Le fichier `compose.demo.yaml` lance un MongoDB isolé, le serveur web et un [tunnel Cloudflare temporaire](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/). Seul le site est public. Toute personne qui connaît le lien peut créer un compte. Utiliser des données de démonstration.

Depuis la racine, avec Docker Desktop actif, lancer

```powershell
docker compose -f compose.demo.yaml up -d --build --wait
docker compose -f compose.demo.yaml logs tunnel | Select-String 'https://[a-z0-9-]+\.trycloudflare\.com'
```

Le lien apparaît après quelques secondes et change à chaque redémarrage du tunnel. Les données restent dans le volume Docker local. Les sessions expirent au redémarrage du serveur web. Spotify est désactivé.

Pour fermer le lien et arrêter la démo en conservant les données, lancer `docker compose -f compose.demo.yaml down`.

## Railway Free

Le Dockerfile à la racine compile React et démarre Express sur le port 8080. Les fichiers .env et les données locales sont exclus de l’image. Le conteneur fonctionne avec un utilisateur sans droits administrateur.

Dans le service web, définir `MONGODB_URI` comme référence à la variable privée `MONGO_URL` du service MongoDB. Définir `MONGODB_DB_NAME=student_social_network` et générer un `JWT_SECRET` propre à ce déploiement, de 32 octets aléatoires au minimum. Ne pas exposer la base sur Internet. Associer le domaine public au seul service web et vérifier `/health`.

L’[offre Free](https://docs.railway.com/pricing/free-plan) partage son quota entre les services. Surveiller leur consommation, notamment les connexions Socket.IO et MongoDB qui peuvent maintenir les services actifs. La base Railway est indépendante d’Atlas.

## Option Render

Le [plan de déploiement Render](render.yaml) lance un service Node.js gratuit à Francfort. Express sert l’interface React, l’API, les images et Socket.IO sur une même adresse HTTPS. Les photos et les comptes utilisent la base MongoDB Atlas configurée pour le projet.

### Première publication sur Render

1. Autoriser l’application GitHub de Render pour le dépôt privé `osamaaaaa07/Z` et ouvrir [Déployer la branche deploy-free](https://render.com/deploy?repo=https://github.com/osamaaaaa07/Z/tree/deploy-free).
2. Vérifier que le service utilise le plan **Free**. Renseigner `MONGODB_URI` uniquement dans le champ secret Render avec une URI Atlas valide pour `student_social_network`. Utiliser un compte limité à cette base. Render génère une clé JWT propre au service. Aucun fichier .env ne doit être publié.
3. Dans le tableau de bord du service, relever les [plages IP sortantes](https://render.com/docs/outbound-ip-addresses). Les autoriser dans **Network Access** du projet Atlas concerné, puis relancer le déploiement si la première connexion a échoué.
4. Vérifier que `/health` renvoie HTTP 200 avec `database` égal à `connected`. Ouvrir ensuite le site et vérifier la connexion, une publication et sa notification dans un autre compte.

Les déploiements suivants sont manuels depuis Render. Le [plan gratuit](https://render.com/docs/free) met le service en veille après 15 minutes sans trafic. Surveiller les quotas de Render et la taille de la base Atlas, photos comprises. Spotify reste facultatif.

## Vérification locale

Suivre le [guide du serveur](Z_backend/README.md) pour les dépendances et MongoDB local. Les tests utilisent des bases temporaires distinctes. Depuis la racine dans PowerShell, lancer

```powershell
npm.cmd --prefix Z_frontend run build
$env:NODE_ENV = 'production'
try {
  npm.cmd --prefix Z_backend/server test
  npm.cmd --prefix Z_frontend test
} finally {
  Remove-Item Env:NODE_ENV
}
```
