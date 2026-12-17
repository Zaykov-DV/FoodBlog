# Cloudinary image storage

FoodBlog uses Firebase Authentication and Firestore, with the Nuxt/Nitro server running on Cloudflare Workers. Nitro verifies the Firebase ID token and administrator profile before uploading or deleting Cloudinary images. Cloudinary credentials stay on the server; no unsigned upload preset or separate deletion Worker is required.

## Local configuration

Copy `.env.example` to `.env` and set the Firebase web API key, Cloudinary cloud name, API key, and API secret. `.env` is ignored by Git. The `NUXT_CLOUDINARY_API_KEY` and `NUXT_CLOUDINARY_API_SECRET` values are server-only runtime config and are never exposed to the browser.

Run the app locally:

```sh
npm install
npm run dev
```

The app's upload and post-deletion endpoints are `/api/cloudinary/upload` and `/api/cloudinary/delete-post`. Uploads are restricted to administrator accounts, JPG/PNG/WebP formats, and 10 MB. Existing Firebase Storage images remain readable and are still deleted from Storage when their posts are removed.

## Deploy to Cloudflare Workers

1. Add the public Firebase and Cloudinary values from `.env.example` as Worker variables in Cloudflare. Add the Cloudinary API key and secret as secrets:

   ```sh
   npx wrangler secret put NUXT_CLOUDINARY_API_KEY
   npx wrangler secret put NUXT_CLOUDINARY_API_SECRET
   ```

2. Deploy the Nuxt application, including its Nitro API routes:

   ```sh
   npm run deploy
   ```

For local development, Nuxt reads `.env`. For a production-style Cloudflare preview, run `npm run build`, copy the needed variables to Wrangler's ignored `.dev.vars` file, then run `npm run preview`. Firebase Hosting is no longer used for deployment because it cannot run Nitro server routes on the free static hosting plan.

New post documents store Cloudinary's secure URL in `blogCoverPhoto` and asset `public_id` in `blogCoverPhotoPublicId`. Replacing a Cloudinary cover leaves the previous asset in Cloudinary; remove those replaced assets from the Cloudinary dashboard.
