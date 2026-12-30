# Z · Interface React

Le site Vite utilise le serveur Express et MongoDB. Les étapes de démarrage et les variables d’environnement figurent dans [le guide du backend](../Z_backend/README.md).

Depuis ce dossier, avec Node 24 et le backend lancé sur le port 5000, exécuter dans PowerShell

```powershell
npm.cmd ci
npm.cmd run dev -- --host 127.0.0.1
```

Ouvrir http://127.0.0.1:5173 et créer un compte. Pour tester les mentions, ouvrir un second navigateur ou une fenêtre privée et créer un autre compte. Publier un message avec son @pseudo et #Campus, puis commenter depuis le deuxième compte.

## Lire le code

- `src/App.jsx` gère les pages, la session et la connexion Socket.IO.
- `src/data.js` appelle l’API et convertit les identifiants MongoDB en pseudos pour les liens de profil.
- `src/actions.js` regroupe les actions communes aux boutons. Par exemple, un clic sur le cœur envoie POST ou DELETE sur `/api/tweets/:id/likes`, puis recharge les données.
- `src/pages` contient les écrans. Les cartes et l’éditeur sont dans `src/components`.

La session JWT reste dans sessionStorage pour cet onglet. Le frontend charge toutes les pages de résultats pour permettre la recherche locale. Cette approche convient à un petit réseau étudiant. Pour un grand volume de données, il faudra limiter les chargements à l’écran ouvert.

## Vérifications

- `npm.cmd test` utilise Chrome installé localement, MongoDB sur le port 27017 et les dépendances des deux dossiers. Le test lance une API temporaire et vérifie deux sessions indépendantes.
- `npm.cmd run build` produit le dossier dist. En mode production, Express sert directement ce dossier, l’API et Socket.IO sur le même port. Voir le [guide de déploiement](../README.md).

Le fichier demo.html reste une ancienne démo autonome sans serveur. Les comptes et publications de cette démo restent séparés de la base MongoDB.
