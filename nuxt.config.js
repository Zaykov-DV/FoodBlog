export default defineNuxtConfig({
  srcDir: 'src/',
  ssr: false,
  compatibilityDate: '2025-03-01',
  modules: ['@pinia/nuxt'],
  css: ['~/assets/styles/main.scss'],
  vite: {
    css: {
      preprocessorOptions: {
        scss: {
          additionalData: '@use "~/assets/styles/mixins/mixins.scss" as *;'
        }
      }
    }
  },
  nitro: {
    preset: 'cloudflare_module'
  },
  runtimeConfig: {
    firebaseProjectId: 'foodblog-c62fc',
    cloudinaryApiKey: '',
    cloudinaryApiSecret: '',
    public: {
      firebaseApiKey: '',
      firebaseAuthDomain: 'foodblog-c62fc.firebaseapp.com',
      firebaseProjectId: 'foodblog-c62fc',
      firebaseStorageBucket: 'foodblog-c62fc.appspot.com',
      firebaseMessagingSenderId: '534908125520',
      firebaseAppId: '1:534908125520:web:5f456de6455683d83b6c55',
      cloudinaryCloudName: ''
    }
  },
  app: {
    head: {
      htmlAttrs: { lang: 'ru' },
      title: 'FoodBlog',
      link: [
        { rel: 'icon', href: '/favicon.ico' },
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' }
      ]
    }
  }
})
