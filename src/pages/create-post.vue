<script setup>
import CreatePost from '~/views/CreatePost.vue'

definePageMeta({ name: 'CreatePost', title: 'Create Post', requiresAuth: true, requiresAdmin: true })
</script>

<template>
  <CreatePost />
</template>
