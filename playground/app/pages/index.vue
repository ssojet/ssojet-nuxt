<script setup lang="ts">
const { user, loggedIn } = useSSOJet()
</script>

<template>
  <main>
    <h1>SSOJet + Nuxt</h1>
    <template v-if="loggedIn">
      <p>Signed in as {{ user?.email ?? user?.sub }}</p>
      <NuxtLink to="/dashboard">Dashboard</NuxtLink>
      <SignOutButton />
    </template>
    <SignInButton v-else return-to="/dashboard" />
  </main>
</template>
