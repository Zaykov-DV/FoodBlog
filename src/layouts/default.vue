<template>
  <div class="app">
    <Navigation />
    <main v-if="blogsStore.postLoaded">
      <slot />
    </main>
    <main v-else>
      <Loading />
    </main>
    <Footer />
  </div>
</template>

<script setup>
import { onMounted } from 'vue'
import Footer from '~/components/Footer.vue'
import Loading from '~/components/UI/Loading.vue'
import Navigation from '~/components/Navigation.vue'
import { useAuthUserStore } from '~/stores/auth-user'
import { useBlogsStore } from '~/stores/blogs-store'

const authUserStore = useAuthUserStore()
const blogsStore = useBlogsStore()
const route = useRoute()

useHead(() => ({
  title: `${route.meta.title || 'FoodBlog'} | FoodBlog`
}))

onMounted(async () => {
  const { $firebase } = useNuxtApp()
  $firebase.auth().onAuthStateChanged(async (user) => {
    authUserStore.updateUser(user)
    if (user) {
      try {
        await authUserStore.getCurrentUser()
      } catch (error) {
        console.error('Failed to load the user profile.', error)
      }
    }
  })

  try {
    await blogsStore.getPosts()
  } catch (error) {
    console.error('Failed to load blog posts.', error)
    blogsStore.postLoaded = true
  }
})
</script>

<style>
.app {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  max-width: 1440px;
  margin: 0 auto;
}

main {
  display: flex;
  flex-direction: column;
  flex: 1;
}
</style>
