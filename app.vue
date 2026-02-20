<template>
  <div class="app-shell">
    <header class="topbar">
      <h1>{{ appName }}</h1>
      <nav>
        <NuxtLink to="/">Giocatore</NuxtLink>
        <NuxtLink to="/admin">Admin</NuxtLink>
      </nav>
    </header>

    <main>
      <NuxtPage />
    </main>
  </div>
</template>

<script setup lang="ts">
const config = useRuntimeConfig()
const appName = config.public.appName
</script>
