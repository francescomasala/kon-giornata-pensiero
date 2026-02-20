export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  css: ['~/assets/main.css'],
  runtimeConfig: {
    adminPassword: process.env.ADMIN_PASSWORD || 'cambiare-subito',
    adminTokenSalt: process.env.ADMIN_TOKEN_SALT || 'dev-salt',
    public: {
      appName: process.env.NUXT_PUBLIC_APP_NAME || 'Caccia al Tesoro'
    }
  },
  typescript: {
    strict: true
  }
})
