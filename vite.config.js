import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { VitePWA } from 'vite-plugin-pwa'
import { fileURLToPath, URL } from 'node:url'
import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf-8'))

function getGitCommit() {
  try {
    const sha = execSync('git rev-parse --short HEAD').toString().trim()
    // Marca builds hechos con cambios sin commit
    const dirty = execSync('git status --porcelain').toString().trim() !== ''
    return dirty ? `${sha}-dirty` : sha
  } catch {
    return 'dev'
  }
}

function getBuildDate() {
  const d = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export default defineConfig(({ command }) => {
  const base = command === 'build' ? '/temple_donation_app_private/' : '/'

  return {
    base,
    define: {
      __APP_VERSION__: JSON.stringify(pkg.version),
      __APP_COMMIT__: JSON.stringify(getGitCommit()),
      __APP_BUILD_DATE__: JSON.stringify(getBuildDate())
    },
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url))
      }
    },
    plugins: [
      vue(),
      VitePWA({
        registerType: 'autoUpdate',
        manifestFilename: 'manifest.webmanifest',
        manifest: {
          name: 'Admin - Aportaciones Templo',
          short_name: 'Admin Templo',
          description: 'Panel de administración de aportaciones',
          lang: 'es',
          theme_color: '#0A3D1F',
          background_color: '#FFFFFF',
          display: 'standalone',
          orientation: 'portrait',
          start_url: base,
          scope: base,
          icons: [
            { src: `${base}icons/icon-192.png`, sizes: '192x192', type: 'image/png' },
            { src: `${base}icons/icon-512.png`, sizes: '512x512', type: 'image/png' },
            { src: `${base}icons/icon-192.png`, sizes: '192x192', type: 'image/png', purpose: 'any' },
            { src: `${base}icons/icon-512.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
            { src: `${base}icons/icon-512.png`, sizes: '512x512', type: 'image/png', purpose: 'any maskable' }
          ],
          categories: ['business', 'productivity'],
          prefer_related_applications: false
        }
      })
    ]
  }
})