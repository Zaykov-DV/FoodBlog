# Cloudinary image storage

FoodBlog uses Firebase Authentication and Firestore, with the Nuxt/Nitro server routes running as Cloudflare Pages Functions. Nitro verifies the Firebase ID token and administrator profile before uploading or deleting Cloudinary images. Cloudinary credentials stay on the server; no unsigned upload preset or separate deletion Worker is required.

## Local configuration

Copy `.env.example` to `.env` and fill in the Firebase and Cloudinary values. Nuxt maps the `NUXT_*` variables to the corresponding runtime config keys. `.env` is ignored by Git. `NUXT_CLOUDINARY_API_KEY` and `NUXT_CLOUDINARY_API_SECRET` are server-only and are never exposed to the browser.

Run the app locally:

```sh
npm install
npm run dev
```

The app's upload and post-deletion endpoints are `/api/cloudinary/upload` and `/api/cloudinary/delete-post`. Uploads are restricted to administrator accounts, JPG/PNG/WebP formats, and 10 MB. Existing Firebase Storage images remain readable and are still deleted from Storage when their posts are removed.

## Deploy with Cloudflare Pages

Create a Pages project in the Cloudflare dashboard and connect this GitHub repository. Select Nuxt as the framework preset and configure:

- Build command: `npm run build`
- Build output directory: `dist`

Choose the production branch. Cloudflare Pages Git integration deploys that branch and creates preview deployments for other branches. Under **Settings → Functions → Compatibility Flags**, enable `nodejs_compat` and set the compatibility date to `2025-03-01` for production and preview. Add the public Firebase and Cloudinary values from `.env.example` as environment variables in the Pages project; add the Cloudinary API key and secret as encrypted secrets for both production and preview environments.

For local development, Nuxt reads `.env` and runs with `npm run dev`. Nitro's `cloudflare_pages` preset bundles server routes as Pages Functions, so no Wrangler CLI or configuration file is needed. Firebase Hosting is not used because it cannot run Nitro server routes on the free static hosting plan.

New post documents store Cloudinary's secure URL in `blogCoverPhoto` and asset `public_id` in `blogCoverPhotoPublicId`. Replacing a Cloudinary cover leaves the previous asset in Cloudinary; remove those replaced assets from the Cloudinary dashboard.
