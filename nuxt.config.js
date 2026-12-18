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
    preset: 'cloudflare_pages'
  },
  runtimeConfig: {
    firebaseProjectId: '',
    cloudinaryApiKey: '',
    cloudinaryApiSecret: '',
    public: {
      firebaseApiKey: '',
      firebaseAuthDomain: '',
      firebaseProjectId: '',
      firebaseStorageBucket: '',
      firebaseMessagingSenderId: '',
      firebaseAppId: '',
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
