<script setup>
import Profile from '~/views/Profile.vue'

definePageMeta({ name: 'Profile', title: 'Profile', requiresAuth: true })
</script>

<template>
  <Profile />
</template>
