import api from '@/api'

/* global __APP_VERSION__, __APP_COMMIT__, __APP_BUILD_DATE__ */
export const appVersion = {
  version: __APP_VERSION__,
  commit: __APP_COMMIT__,
  buildDate: __APP_BUILD_DATE__
}

export function formatVersion({ version, commit, buildDate, build_date } = {}) {
  if (!version) return '—'
  const date = buildDate || build_date
  const base = `${version} (${commit || 'unknown'})`
  return date && date !== 'unknown' ? `${base} · ${date}` : base
}

export async function fetchApiVersion() {
  try {
    const response = await api.public.getVersion()
    return response.data
  } catch (e) {
    console.error('Error fetching API version:', e)
    return null
  }
}
