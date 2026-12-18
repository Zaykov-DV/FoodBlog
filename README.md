# FoodBlog

Nuxt 4 recipe blog using Firebase Authentication and Firestore, Cloudinary image storage, and Nitro API routes deployed to Cloudflare Workers.

## Local development

Requires Node.js `^22.22.3`, `^24.15.0`, or `>=26.0.0`.

1. Copy `.env.example` to `.env` and fill in the Firebase web API key and Cloudinary values.
2. Install dependencies and start Nuxt:

   ```sh
   npm install
   npm run dev
   ```

## Build and deploy

```sh
npm run lint
npm run build
npm run preview
```

Set the public Firebase/Cloudinary variables and the Cloudinary API key and secret in Cloudflare Worker settings, then run `npm run deploy`. See [CLOUDINARY.md](CLOUDINARY.md) for variable names and deployment details. Do not commit `.env` or Cloudflare secrets.
