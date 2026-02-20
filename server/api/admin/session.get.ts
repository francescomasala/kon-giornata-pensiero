import { isAdmin } from '../../utils/admin'

export default defineEventHandler((event) => {
  return {
    logged: isAdmin(event)
  }
})
