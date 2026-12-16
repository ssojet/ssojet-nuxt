<script setup lang="ts">
definePageMeta({ middleware: 'ssojet-auth' })
const user = useUser()
const { data } = await useFetch('/api/me')
</script>

<template>
  <main>
    <h1>Dashboard</h1>
    <p>{{ user?.name }}</p>
    <pre>{{ data }}</pre>
    <SignOutButton>Log out</SignOutButton>
  </main>
</template>
