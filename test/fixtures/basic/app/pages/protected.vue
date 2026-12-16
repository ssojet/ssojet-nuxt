<script setup lang="ts">
definePageMeta({ middleware: 'ssojet-auth' })
const user = useUser()
</script>

<template>
  <p id="email">{{ user?.email }}</p>
</template>
