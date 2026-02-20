<template>
  <section v-if="!logged" class="panel auth-panel">
    <p class="status">Area riservata</p>
    <h2>Accesso admin</h2>
    <label for="password">Password</label>
    <input id="password" v-model="password" class="input-field" type="password" @keyup.enter="login" />
    <button class="btn" style="margin-top: 0.7rem" @click="login">Entra</button>
    <p class="status">{{ loginMessage }}</p>
  </section>

  <template v-else>
    <section class="panel">
      <div class="inline">
        <div>
          <p class="status">Pannello controllo</p>
          <h2 style="margin: 0">Gestione tappe</h2>
        </div>
        <button class="btn" @click="logout">Logout</button>
      </div>

      <div class="admin-metrics">
        <div class="metric-card">
          <span class="status">Tag</span>
          <strong>{{ tags.length }}</strong>
        </div>
        <div class="metric-card">
          <span class="status">Giocatori</span>
          <strong>{{ players.length }}</strong>
        </div>
      </div>
    </section>

    <TabsRoot class="rv-tabs" default-value="tags">
      <TabsList class="rv-tabs-list" aria-label="Sezioni admin">
        <TabsTrigger class="rv-tab-trigger" value="tags">Tag</TabsTrigger>
        <TabsTrigger class="rv-tab-trigger" value="players">Giocatori</TabsTrigger>
      </TabsList>

      <TabsContent class="rv-tab-content" value="tags">
        <section class="panel">
          <h3>Nuova tappa</h3>

          <div class="grid" style="margin-top: 0.6rem">
            <div>
              <label for="tag-uuid">UUID</label>
              <div class="inline">
                <input
                  id="tag-uuid"
                  v-model="createForm.id"
                  class="input-field mono"
                  placeholder="lascia vuoto per generare"
                />
                <button class="btn" @click="generateUuid">Genera UUID</button>
              </div>
            </div>

            <div>
              <label for="tag-title">Titolo tappa</label>
              <input id="tag-title" v-model="createForm.title" class="input-field" />
            </div>
          </div>

          <div style="margin-top: 1rem">
            <label for="tag-question">Domanda</label>
            <textarea id="tag-question" v-model="createForm.question" class="text-area" />
          </div>

          <div style="margin-top: 1rem">
            <label for="tag-answer">Risposta corretta (opzionale)</label>
            <input id="tag-answer" v-model="createForm.expectedAnswer" class="input-field" />
          </div>

          <button class="btn" style="margin-top: 1rem" @click="createTag">Crea tappa</button>
          <p class="status">{{ adminMessage }}</p>
        </section>

        <section class="panel">
          <h3>Tag configurati</h3>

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
                  <span class="badge neutral">Scansioni: {{ tag.scans }}</span>
                </AccordionTrigger>
              </AccordionHeader>

              <AccordionContent class="rv-accordion-content">
                <p class="mono status">{{ baseUrl }}/scan/{{ tag.id }}</p>
                <Separator class="rv-separator" decorative />

                <div class="grid">
                  <div>
                    <label>Titolo</label>
                    <input v-model="tag.title" class="input-field" />
                  </div>
                  <div>
                    <label>Risposta corretta</label>
                    <input v-model="tag.expectedAnswer" class="input-field" />
                  </div>
                </div>

                <div style="margin-top: 0.6rem">
                  <label>Domanda</label>
                  <textarea v-model="tag.question" class="text-area" />
                </div>

                <button class="btn" style="margin-top: 0.6rem" @click="updateTag(tag)">
                  Salva modifiche
                </button>
              </AccordionContent>
            </AccordionItem>
          </AccordionRoot>

          <p v-else class="status">Nessun tag disponibile.</p>
        </section>
      </TabsContent>

      <TabsContent class="rv-tab-content" value="players">
        <section class="panel">
          <h3>Giocatori</h3>
          <table class="table">
            <thead>
              <tr>
                <th>Alias</th>
                <th>Trovate</th>
                <th>Passate</th>
                <th>Totale</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="player in players" :key="player.id">
                <td>{{ player.alias }}</td>
                <td>{{ player.discovered }}</td>
                <td>{{ player.passed }}</td>
                <td>{{ player.totalTags }}</td>
              </tr>
            </tbody>
          </table>
        </section>
      </TabsContent>
    </TabsRoot>
  </template>
</template>

<script setup lang="ts">
import {
  AccordionContent,
  AccordionHeader,
  AccordionItem,
  AccordionRoot,
  AccordionTrigger,
  Separator,
  TabsContent,
  TabsList,
  TabsRoot,
  TabsTrigger
} from 'radix-vue'

type AdminTag = {
  id: string
  title: string
  question: string | null
  expectedAnswer: string | null
  scans: number
}

type AdminPlayer = {
  id: string
  alias: string
  discovered: number
  passed: number
  totalTags: number
}

const password = ref('')
const logged = ref(false)
const loginMessage = ref('')
const adminMessage = ref('')
const tags = ref<AdminTag[]>([])
const players = ref<AdminPlayer[]>([])

const createForm = reactive({
  id: '',
  title: '',
  question: '',
  expectedAnswer: ''
})

const baseUrl = ref('')

function generateUuid() {
  if (!process.client) {
    return
  }

  createForm.id = crypto.randomUUID()
}

async function fetchData() {
  const [tagsData, playersData] = await Promise.all([
    $fetch<AdminTag[]>('/api/admin/tags'),
    $fetch<AdminPlayer[]>('/api/admin/players')
  ])

  tags.value = tagsData
  players.value = playersData
}

async function checkSession() {
  try {
    const data = await $fetch<{ logged: boolean }>('/api/admin/session')
    logged.value = data.logged

    if (logged.value) {
      await fetchData()
    }
  } catch {
    logged.value = false
  }
}

async function login() {
  try {
    await $fetch('/api/admin/login', {
      method: 'POST',
      body: { password: password.value }
    })

    password.value = ''
    loginMessage.value = ''
    logged.value = true
    await fetchData()
  } catch {
    loginMessage.value = 'Password non valida.'
  }
}

async function logout() {
  await $fetch('/api/admin/logout', { method: 'POST' })
  logged.value = false
  loginMessage.value = ''
}

async function createTag() {
  try {
    await $fetch('/api/admin/tags', {
      method: 'POST',
      body: {
        id: createForm.id || undefined,
        title: createForm.title,
        question: createForm.question || null,
        expectedAnswer: createForm.expectedAnswer || null
      }
    })

    createForm.id = ''
    createForm.title = ''
    createForm.question = ''
    createForm.expectedAnswer = ''
    adminMessage.value = 'Tappa creata.'

    await fetchData()
  } catch {
    adminMessage.value = 'Errore creazione tappa.'
  }
}

async function updateTag(tag: AdminTag) {
  try {
    await $fetch(`/api/admin/tags/${tag.id}`, {
      method: 'PATCH',
      body: {
        title: tag.title,
        question: tag.question,
        expectedAnswer: tag.expectedAnswer
      }
    })

    adminMessage.value = `Tag ${tag.id} aggiornato.`
    await fetchData()
  } catch {
    adminMessage.value = `Errore aggiornamento tag ${tag.id}.`
  }
}

onMounted(async () => {
  if (process.client) {
    baseUrl.value = window.location.origin
  }

  await checkSession()
})
</script>
