# Student Social Network — MongoDB starter

This starter implements the six collections in the architecture document:
`users`, `tweets`, `comments`, `likes`, `follows`, `notifications`.
`SpotifyAccount` and `SpotifyTrack` are embedded subdocuments, not collections.

## Local development

1. Start Docker and run from this folder:

   ```bash
   docker compose up -d
   docker compose ps
   ```

2. Install the backend dependencies:

   ```bash
   cd server
   npm install
   cp .env.example .env
   ```

3. Create collections and indexes:

   ```bash
   npm run db:indexes
   npm run db:verify
   ```

4. Start the Express + Socket.IO server:

   ```bash
   npm run dev
   ```

5. Test it:

   ```bash
   curl http://127.0.0.1:5000/health
   ```

## Create the first administrator

In the `server` directory, set these environment variables in your shell (do not commit them):

```bash
read -r -p "Admin username: " ADMIN_USERNAME
read -r -p "Admin email: " ADMIN_EMAIL
read -r -s -p "Admin password: " ADMIN_PASSWORD; echo
export ADMIN_USERNAME ADMIN_EMAIL ADMIN_PASSWORD
npm run admin:create
unset ADMIN_USERNAME ADMIN_EMAIL ADMIN_PASSWORD
```

This script refuses to overwrite an existing account. Public registration must always assign `role: "USER"` on the server and must ignore/reject any client-supplied `role`.

## Local database shell

```bash
docker exec -it student-social-mongo mongosh student_social_network
```

Then:

```javascript
show collections
db.users.getIndexes()
db.tweets.getIndexes()
```

## Switch from local MongoDB to Atlas

Set `MONGODB_URI` in the hosting provider's environment variables to the Atlas `mongodb+srv://...` URI. Do not change the Mongoose schemas or the database name. Run `npm run db:indexes` once after deployment (or run it from your local machine against the Atlas URI).

## Notes

- `passwordHash` and `spotify` are excluded from ordinary User queries (`select: false`). Use `.select("+passwordHash")` only during login and `.select("+spotify")` only in protected server-side Spotify code.
- Spotify access and refresh tokens must be AES-256-GCM encrypted before saving. The model does not encrypt them automatically.
- `retweetOf` should be omitted on an original tweet. For a retweet, it references the original tweet and `content` must be omitted. The Tweet Service must resolve a retweet target to its original tweet before creating likes, comments or retweets.
- This starter creates the persistence layer and a health endpoint; it does not implement all REST controllers, JWT middleware, upload validation, cascade deletion, Spotify OAuth or Socket.IO authentication.
- Render's free filesystem is ephemeral. Keep local uploads for local development only; use object storage such as Cloudinary for deployed images and store the resulting URL in `avatarUrl` / `imageUrl`.
