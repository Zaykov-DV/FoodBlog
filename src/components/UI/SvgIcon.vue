<template>
  <span
    class="svg-icon"
    :class="`svg-icon--${name}`"
    :aria-label="title || undefined"
    :aria-hidden="title ? undefined : 'true'"
    :role="title ? 'img' : undefined"
    v-html="iconMarkup"
  />
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  name: {
    type: String,
    required: true
  },
  title: {
    type: String,
    default: null
  }
})

const iconFiles = import.meta.glob('../../assets/icons/*.svg', {
  eager: true,
  import: 'default',
  query: '?raw'
})

const iconMarkup = computed(() => {
  const iconPath = `../../assets/icons/${props.name}.svg`
  const markup = iconFiles[iconPath]

  if (!markup) {
    throw new Error(`Unknown SVG icon: ${props.name}`)
  }

  return markup
})
</script>

<style>
  .svg-icon {
    display: inline-flex;
    fill: currentColor;
    height: 24px;
    width: 24px;
    flex-shrink: 0;
  }

  .svg-icon svg {
    height: 100%;
    width: 100%;
  }
</style>
