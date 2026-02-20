type CookieTagState = Record<
  string,
  {
    discovered: boolean
    passed: boolean
    updatedAt: string
  }
>

function randomAlias() {
  const prefix = ['Lince', 'Falco', 'Volpe', 'Orso', 'Istrice']
  const suffix = ['Blu', 'Rosso', 'Veloce', 'Luna', 'Stella']

  const p = prefix[Math.floor(Math.random() * prefix.length)]
  const s = suffix[Math.floor(Math.random() * suffix.length)]
  const n = Math.floor(100 + Math.random() * 900)

  return `${p}-${s}-${n}`
}

export function usePlayer() {
  const playerId = useCookie<string | null>('kt_player_id', {
    default: () => null,
    maxAge: 60 * 60 * 24 * 3,
    sameSite: 'lax'
  })

  const playerAlias = useCookie<string>('kt_player_alias', {
    default: () => '',
    maxAge: 60 * 60 * 24 * 3,
    sameSite: 'lax'
  })

  const tagState = useCookie<CookieTagState>('kt_tag_state', {
    default: () => ({}),
    maxAge: 60 * 60 * 24 * 3,
    sameSite: 'lax'
  })

  async function ensurePlayer() {
    if (playerId.value) {
      return {
        id: playerId.value,
        alias: playerAlias.value || randomAlias()
      }
    }

    const alias = playerAlias.value || randomAlias()

    const player = await $fetch<{ id: string; alias: string }>('/api/player', {
      method: 'POST',
      body: { alias }
    })

    playerId.value = player.id
    playerAlias.value = player.alias

    return player
  }

  function resetPlayer() {
    playerId.value = null
    playerAlias.value = ''
    tagState.value = {}
  }

  return {
    playerId,
    playerAlias,
    tagState,
    ensurePlayer,
    resetPlayer
  }
}
