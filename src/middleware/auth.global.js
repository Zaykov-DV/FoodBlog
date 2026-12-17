import { useAuthUserStore } from '~/stores/auth-user.js'

export default defineNuxtRouteMiddleware(async (to) => {
  if (import.meta.server || (!to.meta.requiresAuth && !to.meta.requiresAdmin)) {
    return
  }

  const { $firebase } = useNuxtApp()
  const auth = $firebase.auth()
  const user = auth.currentUser || await new Promise((resolve, reject) => {
    const unsubscribe = auth.onAuthStateChanged(
      (currentUser) => {
        unsubscribe()
        resolve(currentUser)
      },
      reject
    )
  })

  if (!user) {
    return navigateTo('/login')
  }

  if (to.meta.requiresAdmin) {
    const authUserStore = useAuthUserStore()
    await authUserStore.getCurrentUser()
    if (!authUserStore.isAdmin) {
      return navigateTo('/')
    }
  }
})
