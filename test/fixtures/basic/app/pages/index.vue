<script setup lang="ts">
const { user, loggedIn } = useSSOJet()
</script>

<template>
  <main>
    <p id="status">{{ loggedIn ? `in:${user?.email}` : 'out' }}</p>
    <SignOutButton v-if="loggedIn" return-to="/bye" class="sign-out">Leave</SignOutButton>
    <SignInButton v-else return-to="/protected" login-hint="ada@example.com" class="sign-in" />
  </main>
</template>
