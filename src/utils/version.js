import api from '@/api'

/* global __APP_VERSION__ */
export const appVersion = __APP_VERSION__

export async function fetchApiVersion() {
  try {
    const response = await api.public.getVersion()
    return response.data?.version || null
  } catch (e) {
    console.error('Error fetching API version:', e)
    return null
  }
}
