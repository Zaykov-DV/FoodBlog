# Cloudinary image storage

FoodBlog keeps Firebase Authentication and Firestore. Images are uploaded directly from the browser using a Cloudinary unsigned upload preset. A small Cloudflare Worker handles secure deletion, so Firebase Functions and a paid Firebase plan are not required.

In Cloudinary, create an unsigned upload preset and restrict it to images, set the maximum file size to 10 MB, and configure its target folder to `foodblog/posts`. Then set these non-secret values in the local `.env.local` file:

```env
VUE_APP_CLOUDINARY_CLOUD_NAME=your_cloud_name
VUE_APP_CLOUDINARY_UPLOAD_PRESET=your_unsigned_upload_preset
```

Restart the Vue development server after changing `.env.local`. The Cloudinary cloud name and unsigned preset are public by design. An unsigned preset cannot securely enforce Firebase admin-only uploads: anyone who learns the preset can upload within its Cloudinary restrictions. Use a strict preset and monitor Cloudinary usage.

## Configure automatic deletion without changing Firebase plans

The Worker verifies the Firebase ID token, checks `users/{uid}.isAdmin`, confirms the post references the requested Cloudinary `public_id`, then deletes the Cloudinary asset and Firestore post. The Cloudinary API secret stays in Cloudflare and is never sent to the browser.

1. Copy `cloudflare/worker/.env.example` to `cloudflare/worker/.env` and fill in the Firebase project ID, Cloudinary cloud name, API key, API secret, and the exact allowed app origins. `.env` files are ignored by Git.
2. From `cloudflare/worker`, install dependencies and log in:

   ```sh
   npm install
   npx wrangler login
   ```

3. Configure the Worker’s remote secrets. Run each command and paste the corresponding value when Wrangler prompts:

   ```sh
   npx wrangler secret put FIREBASE_PROJECT_ID
   npx wrangler secret put CLOUDINARY_CLOUD_NAME
   npx wrangler secret put CLOUDINARY_API_KEY
   npx wrangler secret put CLOUDINARY_API_SECRET
   npx wrangler secret put ALLOWED_ORIGINS
   ```

4. Deploy the Worker:

   ```sh
   npm run deploy
   ```

   Wrangler prints the public Worker URL. Copy it with the `/delete-post` path into `VUE_APP_CLOUDINARY_DELETE_ENDPOINT` in the root `.env.local`, then restart the Vue development server. For production, rebuild and redeploy the frontend after changing that variable.

The local `.env` is only used for local Worker development; it is not uploaded by `wrangler deploy`. Set the remote Worker values with the `wrangler secret put` commands above. Never commit either `.env` file.

New post documents store the Cloudinary `secure_url` in `blogCoverPhoto` and the asset `public_id` in `blogCoverPhotoPublicId`. Replacing a Cloudinary cover currently leaves the old asset in Cloudinary; remove those replaced assets from the Cloudinary dashboard. Existing Firebase Storage images remain readable and continue to be deleted using their legacy Storage path.
