<template>
  <section class="panel scan-shell">
    <span class="badge neutral">NFC</span>
    <h2>Scansione tag</h2>
    <p class="status">UUID letto: <span class="mono">{{ uuid }}</span></p>
    <Separator class="rv-separator" decorative />
    <p>{{ message }}</p>
    <NuxtLink class="link-button" to="/">Torna alla dashboard</NuxtLink>
  </section>
</template>

<script setup lang="ts">
import { Separator } from 'radix-vue'

const route = useRoute()

function sanitizeUuidParam(value: unknown) {
  const raw = Array.isArray(value) ? value[0] || '' : value

  return String(raw || '')
    .replace(/\s+$/, '')
    .toLowerCase()
}

const uuid = sanitizeUuidParam(route.params.uuid)
const message = ref('Registrazione scansione in corso...')

const { playerId, tagState, ensurePlayer, resetPlayer } = usePlayer()

const uuidRegex =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

onMounted(async () => {
  if (!uuidRegex.test(uuid)) {
    message.value = 'UUID non valido.'
    return
  }

  try {
    if (!playerId.value) {
      await ensurePlayer()
    }

    if (!playerId.value) {
      message.value = 'Giocatore non inizializzato.'
      return
    }

    let result: { passed: boolean }

    try {
      result = await $fetch('/api/scan', {
        method: 'POST',
        body: {
          playerId: playerId.value,
          uuid
        }
      })
    } catch (error: any) {
      if (error?.statusCode !== 404) {
        throw error
      }

      resetPlayer()
      await ensurePlayer()

      if (!playerId.value) {
        message.value = 'Giocatore non inizializzato.'
        return
      }

      result = await $fetch('/api/scan', {
        method: 'POST',
        body: {
          playerId: playerId.value,
          uuid
        }
      })
    }

    tagState.value = {
      ...tagState.value,
      [uuid]: {
        discovered: true,
        passed: result.passed,
        updatedAt: new Date().toISOString()
      }
    }

    message.value = result.passed
      ? 'Tappa registrata e passata.'
      : 'Tappa registrata. Inserisci la risposta nella dashboard.'
  } catch {
    message.value = 'Errore durante il salvataggio della scansione.'
  }
})
</script>
