<script setup>
import EditPost from '~/views/EditPost.vue'

definePageMeta({ name: 'EditPost', title: 'Edit Post', requiresAuth: true, requiresAdmin: true })
</script>

<template>
  <EditPost />
</template>
