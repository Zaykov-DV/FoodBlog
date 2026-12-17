<script setup>
import Admin from '~/views/Admin.vue'

definePageMeta({ name: 'Admin', title: 'Admin', requiresAuth: true, requiresAdmin: true })
</script>

<template>
  <Admin />
</template>
