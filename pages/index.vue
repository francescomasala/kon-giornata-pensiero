<template>
  <section class="panel hero-panel">
    <div>
      <p class="status">Giocatore anonimo</p>
      <h2>Progressi missione</h2>
      <p class="status">
        {{ passedCount }} passate su {{ tags.length }} tappe, {{ discoveredCount }} trovate.
      </p>
    </div>
    <div class="hero-badge">{{ playerAlias || 'Nuovo giocatore' }}</div>

    <ProgressRoot class="rv-progress" :max="100" :model-value="completion">
      <ProgressIndicator
        class="rv-progress-indicator"
        :style="{ transform: `translateX(-${100 - completion}%)` }"
      />
    </ProgressRoot>
  </section>

  <TabsRoot class="rv-tabs" default-value="missione">
    <TabsList class="rv-tabs-list" aria-label="Sezioni giocatore">
      <TabsTrigger class="rv-tab-trigger" value="missione">Missione</TabsTrigger>
      <TabsTrigger class="rv-tab-trigger" value="tappe">Tappe</TabsTrigger>
      <TabsTrigger class="rv-tab-trigger" value="classifica">Classifica</TabsTrigger>
    </TabsList>

    <TabsContent class="rv-tab-content" value="missione">
      <section class="panel">
        <h3>Profilo giocatore</h3>
        <p class="status">Alias anonimo salvato su cookie e DB.</p>

        <div class="inline">
          <div>
            <label for="alias">Alias anonimo</label>
            <input id="alias" v-model="aliasInput" maxlength="24" class="input-field" />
          </div>
          <button class="btn" @click="saveAlias">Aggiorna alias</button>
        </div>
      </section>
      
      /*
      <section class="panel">
        <h3>Scansione NFC</h3>
        <p class="status">Usa un link NFC `.../scan/UUID` oppure scanner Web NFC.</p>
        <Separator class="rv-separator" decorative />

        <div class="inline">
          <div>
            <label for="manual-uuid">UUID tag (manuale)</label>
            <input
              id="manual-uuid"
              v-model="manualUuid"
              class="input-field mono"
              placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
            />
          </div>
          <button class="btn" @click="markTagFromManual">Segna tag</button>
        </div>

        <div class="inline" style="margin-top: 0.6rem">
          <button class="btn" :disabled="!nfcSupported" @click="startNfcScan">
            Avvia scansione Web NFC
          </button>
          <span class="status">{{ scanMessage }}</span>
        </div>
      </section>
      */
      
    </TabsContent>

    <TabsContent class="rv-tab-content" value="tappe">
      <section class="panel">
        <h3>Le tue tappe</h3>

        <AccordionRoot
          v-if="tags.length"
          class="rv-accordion"
          type="multiple"
          :default-value="tags.slice(0, 1).map((tag) => tag.id)"
        >
          <AccordionItem
            v-for="tag in tags"
            :key="tag.id"
            class="rv-accordion-item"
            :value="tag.id"
          >
            <AccordionHeader class="rv-accordion-header">
              <AccordionTrigger class="rv-accordion-trigger">
                <span>{{ tag.title }}</span>
                <span v-if="tag.passed" class="badge ok">Passato</span>
                <span v-else-if="tag.discovered" class="badge warn">Non passato</span>
                <span v-else class="badge neutral">Non trovato</span>
              </AccordionTrigger>
            </AccordionHeader>

            <AccordionContent class="rv-accordion-content">
              <p class="mono status">UUID: {{ tag.id }}</p>

              <div v-if="tag.discovered && tag.requiresAnswer && !tag.passed">
                <p v-if="tag.question"><strong>Domanda:</strong> {{ tag.question }}</p>
                <div class="inline">
                  <div>
                    <label :for="`answer-${tag.id}`">Risposta</label>
                    <input :id="`answer-${tag.id}`" v-model="answers[tag.id]" class="input-field" />
                  </div>
                  <button class="btn" @click="submitAnswer(tag.id)">Invia</button>
                </div>
              </div>

              <p
                v-else-if="tag.discovered && tag.requiresAnswer && tag.passed"
                class="status"
              >
                Risposta corretta registrata.
              </p>

              <p v-else-if="tag.discovered && !tag.requiresAnswer" class="status">
                Questa tappa viene segnata come passata direttamente alla scansione.
              </p>
            </AccordionContent>
          </AccordionItem>
        </AccordionRoot>

        <p v-else class="status">Nessun tag configurato. L'admin deve crearli.</p>
      </section>
    </TabsContent>

    <TabsContent class="rv-tab-content" value="classifica">
      <section class="panel">
        <h3>Classifica anonima</h3>
        <table class="table">
          <thead>
            <tr>
              <th>Alias</th>
              <th>Passati</th>
              <th>Totale tappe</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(row, idx) in leaderboard" :key="`${row.alias}-${idx}`">
              <td>{{ row.alias }}</td>
              <td>{{ row.passed }}</td>
              <td>{{ row.total }}</td>
            </tr>
          </tbody>
        </table>
      </section>
    </TabsContent>
  </TabsRoot>
</template>

<script setup lang="ts">
import {
  AccordionContent,
  AccordionHeader,
  AccordionItem,
  AccordionRoot,
  AccordionTrigger,
  ProgressIndicator,
  ProgressRoot,
  Separator,
  TabsContent,
  TabsList,
  TabsRoot,
  TabsTrigger
} from 'radix-vue'

type TagState = {
  id: string
  title: string
  question: string | null
  requiresAnswer: boolean
  discovered: boolean
  passed: boolean
}

type LeaderboardRow = {
  alias: string
  passed: number
  total: number
}

const { playerId, playerAlias, tagState, ensurePlayer, resetPlayer } = usePlayer()

const tags = ref<TagState[]>([])
const leaderboard = ref<LeaderboardRow[]>([])
const answers = reactive<Record<string, string>>({})
const aliasInput = ref('')
const manualUuid = ref('')
const scanMessage = ref('')
const nfcSupported = ref(false)

const passedCount = computed(() => tags.value.filter((tag) => tag.passed).length)
const discoveredCount = computed(() => tags.value.filter((tag) => tag.discovered).length)
const completion = computed(() => {
  if (!tags.value.length) {
    return 0
  }

  return Math.round((passedCount.value / tags.value.length) * 100)
})

const uuidRegex =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

function extractUuid(input: string) {
  const found = input.match(
    /[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/i
  )

  return found?.[0]?.toLowerCase() || ''
}

function syncTagCookie() {
  const next: Record<string, { discovered: boolean; passed: boolean; updatedAt: string }> = {}

  for (const tag of tags.value) {
    if (!tag.discovered && !tag.passed) {
      continue
    }

    next[tag.id] = {
      discovered: tag.discovered,
      passed: tag.passed,
      updatedAt: new Date().toISOString()
    }
  }

  tagState.value = next
}

async function refreshState() {
  let player = await ensurePlayer()
  let data: {
    player: { id: string; alias: string }
    tags: TagState[]
    leaderboard: LeaderboardRow[]
  }

  try {
    data = await $fetch('/api/state', {
      query: {
        playerId: player.id
      }
    })
  } catch (error: any) {
    if (error?.statusCode !== 404) {
      throw error
    }

    resetPlayer()
    player = await ensurePlayer()

    data = await $fetch('/api/state', {
      query: {
        playerId: player.id
      }
    })
  }

  tags.value = data.tags
  leaderboard.value = data.leaderboard
  aliasInput.value = data.player.alias
  playerAlias.value = data.player.alias

  syncTagCookie()
}

async function saveAlias() {
  if (!playerId.value) {
    return
  }

  const updated = await $fetch<{ id: string; alias: string }>(`/api/player/${playerId.value}`, {
    method: 'PATCH',
    body: {
      alias: aliasInput.value
    }
  })

  playerAlias.value = updated.alias
  aliasInput.value = updated.alias
  await refreshState()
}

async function markTag(uuid: string) {
  if (!playerId.value) {
    await ensurePlayer()
  }

  if (!playerId.value) {
    return
  }

  try {
    await $fetch('/api/scan', {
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
      return
    }

    await $fetch('/api/scan', {
      method: 'POST',
      body: {
        playerId: playerId.value,
        uuid
      }
    })
  }

  await refreshState()
}

async function markTagFromManual() {
  const uuid = manualUuid.value.trim().toLowerCase()
  if (!uuidRegex.test(uuid)) {
    scanMessage.value = 'UUID non valido.'
    return
  }

  await markTag(uuid)
  scanMessage.value = `Tag ${uuid} segnato.`
  manualUuid.value = ''
}

async function submitAnswer(uuid: string) {
  if (!playerId.value) {
    return
  }

  const payload = answers[uuid] || ''
  const result = await $fetch<{ correct: boolean }>('/api/answer', {
    method: 'POST',
    body: {
      playerId: playerId.value,
      uuid,
      answer: payload
    }
  })

  scanMessage.value = result.correct ? 'Risposta corretta.' : 'Risposta errata.'
  await refreshState()
}

async function startNfcScan() {
  if (!process.client || !('NDEFReader' in window)) {
    scanMessage.value = 'Web NFC non supportato su questo dispositivo/browser.'
    return
  }

  if (!playerId.value) {
    await ensurePlayer()
  }

  try {
    scanMessage.value = 'Avvicina il telefono al tag NFC...'

    const reader = new (window as any).NDEFReader()
    await reader.scan()

    reader.onreading = async (event: any) => {
      let candidate = ''

      for (const record of event.message.records) {
        try {
          const text = new TextDecoder().decode(record.data)
          candidate = extractUuid(text)

          if (candidate) {
            break
          }
        } catch {
          // Ignora record non testuali.
        }
      }

      if (!candidate) {
        scanMessage.value = 'Tag letto ma UUID non trovato nel contenuto.'
        return
      }

      await markTag(candidate)
      scanMessage.value = `Tag ${candidate} letto e salvato.`
    }

    reader.onreadingerror = () => {
      scanMessage.value = 'Errore durante la lettura NFC.'
    }
  } catch {
    scanMessage.value = 'Impossibile avviare la scansione NFC (permessi o browser).'
  }
}

onMounted(async () => {
  nfcSupported.value = process.client && 'NDEFReader' in window
  await refreshState()
})
</script>
