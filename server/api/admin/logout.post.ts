export default defineEventHandler(async (event) => {
  deleteCookie(event, 'kt_admin', {
    path: '/'
  })

  return { ok: true }
})
