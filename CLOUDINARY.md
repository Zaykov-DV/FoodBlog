# Cloudinary image uploads

The app keeps Firebase Authentication and Firestore. Cloudinary is used only for blog cover images.

## Configure credentials

Add these values to the local `.env.local` file. The `npm run dev` script loads this file:

```env
NUXT_CLOUDINARY_CLOUD_NAME=
NUXT_CLOUDINARY_API_KEY=
NUXT_CLOUDINARY_API_SECRET=
NUXT_FIREBASE_SERVICE_ACCOUNT_PATH=
```

The API secret is server-only. Never prefix it with `NUXT_PUBLIC_` or expose it in browser code.

The Nuxt server also needs Firebase Admin credentials so it can verify Firebase ID tokens and check the Firestore user's `isAdmin` field before signing uploads. Locally, set `NUXT_FIREBASE_SERVICE_ACCOUNT_PATH` to the service-account JSON file path. In production, set `NUXT_FIREBASE_SERVICE_ACCOUNT_JSON` to the JSON contents using the hosting provider's secret manager.

## Upload behavior

The browser requests a signed upload from the Nuxt API. The server requires a valid Firebase session and an admin profile, then signs an upload into `foodblog/covers`. The browser uploads directly to Cloudinary and stores the returned secure URL and public ID in the Firestore blog post. Replacing and deleting posts removes Cloudinary images through an authenticated server endpoint. Existing Firebase Storage covers continue to work until replaced.
