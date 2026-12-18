# FoodBlog

Nuxt 4 recipe blog using Firebase Authentication and Firestore, Cloudinary image storage, and Nitro API routes deployed to Cloudflare Pages Functions.

## Local development

Requires Node.js `^22.22.3`, `^24.15.0`, or `>=26.0.0`.

1. Copy `.env.example` to `.env` and fill in the Firebase and Cloudinary values.
2. Install dependencies and start Nuxt:

   ```sh
   npm install
   npm run dev
   ```

## Build and deploy

```sh
npm run lint
npm run build
```

Create a Cloudflare Pages project and connect this GitHub repository. Select Nuxt as the framework preset, set the build command to `npm run build`, and the output directory to `dist`. Nitro targets Cloudflare Pages and emits the Functions bundle. Under **Settings → Functions → Compatibility Flags**, enable `nodejs_compat` for production and preview. Set runtime variables and secrets in the Pages project’s **Settings → Environment variables** for both environments. See [CLOUDINARY.md](CLOUDINARY.md) for variable names and deployment details. Do not commit `.env` or Cloudflare secrets.

Cloudflare Pages Git integration builds and deploys the app on pushes to the configured branch and creates previews for other branches. No Wrangler package, CLI, or configuration file is needed. Nuxt uses its default Vite builder to compile the client and Nitro to build the Pages Functions for server routes.
