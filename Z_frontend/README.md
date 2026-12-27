# Z

<img src="public/z.svg" width="80" alt="Logo Z">

Interface en français du réseau étudiant décrit dans le dossier du 24 décembre 2026. React 19, Vite 6, Tailwind CSS 4 et React Icons. Aucun serveur métier ni base de données.

## Essayer

Ouvrir **demo.html** dans un navigateur moderne pour utiliser la version compilée hors ligne. Pour modifier le code, utiliser Node 22 ou 24 et lancer depuis ce dossier dans PowerShell

```powershell
npm.cmd install
npm.cmd run dev
```

Ouvrir l’adresse donnée par Vite. Pour vérifier la production, lancer `npm.cmd run build` puis `npm.cmd run preview`. Le dossier dist contient le site à déployer à la racine. demo.html est un instantané indépendant, à exclure du déploiement.

La démo démarre avec **nora**. Cliquer sur Déconnexion puis choisir **mehdi** pour tester l’administration. Les comptes créés ont le rôle étudiant. Les mots de passe fictifs ne sont ni enregistrés ni vérifiés. Ne pas utiliser de vraies données. Les modifications restent dans ce navigateur. Pour repartir de zéro, retirer les clés z-campus-v2 et echo-campus-v2 du stockage local et recharger. Le fichier autonome et le serveur Vite ont des stockages distincts.

Interface inspir?e de X, projet ?tudiant ind?pendant. Monogramme Z monochrome dans public/z.svg. La navigation passe en bas à 650 px ou moins, les tendances apparaissent au-delà de 1050 px et les libellés du menu au-delà de 1190 px. Th?me clair ou sombre selon les pr?f?rences du syst?me.

## Navigation

Le routeur de src/App.jsx observe hashchange. Les liens directs fonctionnent sans réécriture serveur.

| Route | Écran |
| --- | --- |
| #/ | Fil récent et abonnements, éditeur, image et musique |
| #/connexion et #/inscription | Accès simulé |
| #/explorer et #/explorer/Campus | Recherche et filtre par hashtag |
| #/profil/lina | Publications et republications de Lina |
| #/profil/lina/abonnes et #/profil/lina/abonnements | Relations |
| #/tweet/1 et #/tweet/1/modifier | Discussion et édition réservée à l’auteur |
| #/signets | Posts enregistr?s par le compte actif |
| #/notifications | Lecture individuelle ou globale |
| #/parametres | Photo, bio, vacances et Spotify simulé |
| #/admin | Gestion des rôles et suppression des comptes |

Pour tester, publier un message avec @lina et #Campus. Se déconnecter et saisir lina avec six caractères fictifs. Vérifier la mention, aimer et commenter, puis revenir sur le premier compte. En mode vacances la liste reste accessible sans badge. L’administrateur peut supprimer les contenus d’autrui depuis leur discussion, sans les modifier.

## Lire le code

- src/main.jsx démarre React et charge style.css.
- src/App.jsx lit la route et choisit une page. Les paramètres sont passés via les propriétés React.
- src/pages contient un fichier par écran. Commencer par Home.jsx.
- src/components regroupe les cartes, le formulaire de publication et les éléments communs.
- src/actions.js gère les interactions et src/data.js les exemples, les photos et les requêtes HTTP.
- src/utils.js regroupe trois petits utilitaires.

Exemple de parcours pour un like : le bouton dans Cards.jsx appelle toggle dans actions.js. La fonction update dans App.jsx enregistre la nouvelle liste et React actualise le compteur.

## Raccorder le serveur

1. Dans vite.config.js, adapter les proxys /api et /uploads au port Express. En production configurer le même routage sur l’hébergement. Garder MongoDB et tous les secrets côté serveur.
2. Dans src/data.js, request est un utilitaire HTTP prêt à appeler, encore inutilisé. Remplacer load et update dans App par des lectures et mutations asynchrones. Exemple après authentification, `await request('/tweets/1/likes','POST',undefined,token)`. Gérer attente, erreurs et rechargement. Mapper les _id MongoDB vers les identifiants utilisés à l’écran.
3. Dans Auth, brancher POST /auth/register et /auth/login puis GET /auth/me. Ne jamais accepter role depuis le formulaire. Renouveler la connexion après expiration du JWT ou une erreur 401. Vérifier côté serveur rôle, propriété et session à chaque requête.
4. Dans Settings et person, brancher GET /users/:username, PUT /users/me et /users/me/vacation-mode, GET /users/:username/{tweets,followers,following}, POST et DELETE /users/:username/follow.
5. Pour le fil, GET /tweets, /tweets/feed, /tweets?hashtag=Campus et /tweets/:id. Dans Editor, POST /tweets et PUT /tweets/:id avec FormData pour les images. Vérifier côté serveur le contenu de 1 à 280 caractères, la bio de 160 caractères et les images JPEG, PNG ou WebP de 5 Mo maximum.
6. Dans src/actions.js, dans toggle, POST et DELETE /tweets/:id/likes ou /retweets. La démo utilise des couples utilisateur et publication. Sur le serveur, résoudre retweetOf vers l’original et retourner les compteurs agrégés. Pour les commentaires, GET et POST /tweets/:id/comments puis PUT et DELETE /comments/:id.
7. Pour la modération, DELETE /tweets/:id et /comments/:id. Pour les comptes, GET /admin/users, PUT /admin/users/:id/role et DELETE /admin/users/:id. Assurer les suppressions en cascade côté serveur.
8. Remplacer les notifications locales par GET /notifications, PUT /notifications/:id/read et /notifications/read-all. Installer socket.io-client lors du raccordement et écouter notification:new. En vacances, conserver la notification sans alerte.
9. Remplacer le bouton Spotify simulé par GET /spotify/auth-url puis POST /spotify/callback après validation de state. Alimenter le sélecteur via GET /spotify/tracks, transmettre spotifyTrackId à la création et déconnecter via DELETE /spotify/connection. Prévoir une publication sans musique en cas de SPOTIFY_UNAVAILABLE.

Les photos de démonstration sont compressées dans le navigateur. Le stockage local est limité. La recherche porte sur les données chargées. Aucun échange entre appareils, OAuth, diffusion temps réel ou contrôle de sécurité effectif avant intégration du serveur.

## Avant la remise

- [ ] Tester les rôles avec deux comptes, y compris les refus 401 et 403 et la suppression en cascade.
- [ ] Vérifier les doublons, la pagination, les formulaires invalides et les erreurs réseau.
- [ ] Tester la navigation sur mobile, les notifications entre deux navigateurs et le mode vacances.
- [ ] Retirer les comptes de démo, configurer les variables serveur, compiler et déployer.
